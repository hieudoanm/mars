import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { Notebook, NotebookCell, Output } from '../types/types';
import {
  hasInterruptedOutput,
  executeSource,
  cancelKernelExecution,
  configureKernel,
  isKernelConfigured,
  kernelStatus,
  listenKernelStream,
  resetKernel,
  sendKernelInput,
} from '../lib/kernelService';
import { parseExecutionTimeout } from '../lib/diagnostics';
import { parseCellDirectives } from '../lib/cellDirectives';
import { cellLanguage, isRunnableCodeCell } from '../lib/cellLanguage';

type ExecutionOptions = {
  sessionId: string;
  setNotebook: Dispatch<SetStateAction<Notebook>>;
  timeout: string;
  setStatus: (status: string) => void;
  notebookLanguage?: string;
  onExecutionHalted?: (cell: NotebookCell) => void;
  onCellDirectives?: (cell: NotebookCell, dependencies: [string, string][]) => void;
  /// Serialized notebook used to lazily configure the kernel on first
  /// execution when the session was never configured (e.g. unsaved notebooks).
  getNotebookContent?: () => string;
};

const firstErrorOutput = (outputs: Output[]): Extract<Output, { type: 'error' }> | undefined =>
  outputs.find((output): output is Extract<Output, { type: 'error' }> => output.type === 'error');

const summarizeError = (output: Extract<Output, { type: 'error' }>): string => {
  const firstLine = output.message.split('\n', 1)[0] ?? '';
  const detail = `${output.name}: ${firstLine}`.trim();
  return detail.length > 140 ? `${detail.slice(0, 137)}…` : detail;
};

export type KernelStream = {
  cellId: string;
  stdout: string;
  stderr: string;
};

export type KernelInfo = {
  status: string;
  executionCount: number;
};

export type CellRunInfo = {
  status: 'success' | 'error' | 'interrupted';
  durationMs: number;
};

export type RunSummaryEntry = {
  cellId: string;
  status: CellRunInfo['status'];
  durationMs: number;
};

/// Aggregate of the most recent batch execution (`executeCells`).
export type RunSummary = {
  entries: RunSummaryEntry[];
  /// Sum of per-cell kernel durations.
  executionMs: number;
  /// Wall-clock time for the whole batch.
  wallMs: number;
  finishedAt: number;
};

export const useKernelExecution = ({
  sessionId,
  setNotebook,
  timeout,
  setStatus,
  notebookLanguage = 'rust',
  onExecutionHalted,
  onCellDirectives,
  getNotebookContent,
}: ExecutionOptions) => {
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeCellId, setActiveCellId] = useState<string | null>(null);
  const [stream, setStream] = useState<KernelStream | null>(null);
  const [kernelInfo, setKernelInfo] = useState<KernelInfo | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [queueLength, setQueueLength] = useState(0);
  const [queuedCellIds, setQueuedCellIds] = useState<ReadonlySet<string>>(new Set());
  const syncQueuedCellIds = () =>
    setQueuedCellIds(new Set(queueRef.current.map((item) => item.cell.id)));
  const [runInfo, setRunInfo] = useState<Record<string, CellRunInfo>>({});
  const [lastRun, setLastRun] = useState<RunSummary | null>(null);
  const runInfoRef = useRef<Record<string, CellRunInfo>>({});
  const runBatchRef = useRef<RunSummaryEntry[]>([]);
  const [lastLanguage, setLastLanguage] = useState(notebookLanguage);
  const languagesRef = useRef<Set<string>>(new Set([notebookLanguage]));
  const activeLanguageRef = useRef(notebookLanguage);
  const executionInFlight = useRef(false);

  useEffect(() => {
    languagesRef.current.add(notebookLanguage);
  }, [notebookLanguage]);
  const queueRef = useRef<{ cell: NotebookCell; label?: string; resolve: (ok: boolean) => void }[]>(
    [],
  );
  const drainingRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    const poll = () => {
      for (const language of languagesRef.current) {
        void kernelStatus(sessionId, language)
          .then((response) => {
            if (!disposed) {
              setKernelInfo({
                status: response.status,
                executionCount: response.execution_count,
              });
            }
          })
          .catch(() => {});
      }
    };
    poll();
    const timer = window.setInterval(poll, 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [sessionId]);

  const executeCell = async (
    cell: NotebookCell,
    manageExecutionState = true,
    label?: string,
  ): Promise<boolean> => {
    if (cell.cell_type !== 'code') return true;
    if (manageExecutionState && executionInFlight.current) {
      setStatus('Queued');
      setQueueLength(queueRef.current.length + 1);
      return new Promise<boolean>((resolve) => {
        queueRef.current.push({ cell, label, resolve });
        syncQueuedCellIds();
      });
    }
    if (manageExecutionState) executionInFlight.current = true;
    setStatus(label ? `Running ${label}` : 'Running');
    setActiveCellId(cell.id);
    if (manageExecutionState) setIsExecuting(true);
    try {
      const language = cellLanguage(cell, notebookLanguage);
      languagesRef.current.add(language);
      activeLanguageRef.current = language;
      setLastLanguage(language);
      const directives = parseCellDirectives(cell.source);
      if (language === 'rust' && directives.dependencies.length > 0) {
        onCellDirectives?.(cell, directives.dependencies);
      }
      const parsed = parseExecutionTimeout(timeout);
      if (parsed.error) {
        setStatus(parsed.error);
        return false;
      }
      const effectiveTimeout = directives.timeoutMillis ?? parsed.value;
      let stdout = '';
      let stderr = '';
      const unlisten = await listenKernelStream((message) => {
        if (message.session !== sessionId) return;
        if (message.type === 'phase') {
          const phase = message.phase === 'compiling' ? 'Compiling' : 'Running';
          setStatus(label ? `${phase} ${label}…` : `${phase}…`);
          return;
        }
        if (message.type === 'prompt') {
          setPendingPrompt(message.message);
          setStatus('Waiting for input');
          return;
        }
        if (message.type === 'comm') return;
        if (message.stream === 'stdout') stdout += message.data;
        else stderr += message.data;
        setStream({ cellId: cell.id, stdout, stderr });
      });
      if (!isKernelConfigured(sessionId) && getNotebookContent) {
        await configureKernel(sessionId, getNotebookContent());
      }
      let response: Awaited<ReturnType<typeof executeSource>>;
      try {
        response = await executeSource(sessionId, cell.source, effectiveTimeout, language);
      } finally {
        unlisten();
        setStream(null);
        setPendingPrompt(null);
      }
      const interrupted = hasInterruptedOutput(response.outputs);
      const errorOutput = firstErrorOutput(response.outputs);
      const info: CellRunInfo = {
        status: interrupted ? 'interrupted' : errorOutput ? 'error' : 'success',
        durationMs: response.duration_millis,
      };
      runInfoRef.current[cell.id] = info;
      setRunInfo((current) => ({ ...current, [cell.id]: info }));
      setNotebook((current) => ({
        ...current,
        cells: current.cells.map((item) =>
          item.id === cell.id
            ? { ...item, outputs: response.outputs, execution_count: response.execution_count }
            : item,
        ),
      }));
      setStatus(
        interrupted
          ? `Interrupted after ${response.duration_millis} ms`
          : errorOutput
            ? `Failed in ${response.duration_millis} ms — ${summarizeError(errorOutput)}`
            : `Succeeded in ${response.duration_millis} ms`,
      );
      void kernelStatus(sessionId, language)
        .then((info) =>
          setKernelInfo({ status: info.status, executionCount: info.execution_count }),
        )
        .catch(() => {});
      return !interrupted && errorOutput === undefined;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Execution failed');
      return false;
    } finally {
      if (manageExecutionState) {
        executionInFlight.current = false;
        setActiveCellId(null);
        setIsExecuting(false);
        drainQueue();
      }
    }
  };

  const drainQueue = () => {
    if (drainingRef.current || queueRef.current.length === 0) return;
    const next = queueRef.current.shift();
    setQueueLength(queueRef.current.length);
    syncQueuedCellIds();
    if (!next) return;
    drainingRef.current = true;
    void executeCell(next.cell, true, next.label)
      .then(next.resolve)
      .finally(() => {
        drainingRef.current = false;
        drainQueue();
      });
  };

  const executeCells = async (cells: NotebookCell[]) => {
    if (executionInFlight.current) {
      setStatus('Execution already in progress');
      return;
    }
    executionInFlight.current = true;
    setIsExecuting(true);
    const startedAt = Date.now();
    runBatchRef.current = [];
    try {
      const runnable = cells.filter((cell) => isRunnableCodeCell(cell, notebookLanguage));
      for (const [index, cell] of runnable.entries()) {
        const label = `cell ${index + 1} of ${runnable.length}`;
        await executeCell(cell, false, label);
        const info = runInfoRef.current[cell.id];
        if (info) runBatchRef.current.push({ cellId: cell.id, ...info });
        if (info?.status !== 'success') {
          onExecutionHalted?.(cell);
          break;
        }
      }
      const entries = runBatchRef.current;
      setLastRun({
        entries,
        executionMs: entries.reduce((sum, entry) => sum + entry.durationMs, 0),
        wallMs: Date.now() - startedAt,
        finishedAt: Date.now(),
      });
      setStatus(
        entries.length > 0 && entries.every((entry) => entry.status === 'success')
          ? `Executed ${entries.length} code cells`
          : `Run finished: ${entries.filter((entry) => entry.status === 'success').length}/${entries.length} cells succeeded`,
      );
    } finally {
      executionInFlight.current = false;
      setActiveCellId(null);
      setIsExecuting(false);
      drainQueue();
    }
  };

  const restart = async () => {
    if (executionInFlight.current) {
      setStatus('Stop execution before restarting the runtime');
      return;
    }
    for (const language of languagesRef.current) {
      await resetKernel(sessionId, language);
    }
    setNotebook((current) => ({
      ...current,
      cells: current.cells.map((cell) => ({ ...cell, execution_count: null, outputs: [] })),
    }));
    setRunInfo({});
    runInfoRef.current = {};
    setLastRun(null);
    setStatus('Idle');
    for (const language of languagesRef.current) {
      void kernelStatus(sessionId, language)
        .then((info) =>
          setKernelInfo({ status: info.status, executionCount: info.execution_count }),
        )
        .catch(() => {});
    }
  };

  const respondToPrompt = async (text: string) => {
    setPendingPrompt(null);
    try {
      await sendKernelInput(sessionId, text, activeLanguageRef.current);
      setStatus('Running');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Failed to send input');
    }
  };

  const cancelExecution = async () => {
    try {
      await cancelKernelExecution(sessionId);
      const queued = queueRef.current.splice(0);
      setQueueLength(0);
      syncQueuedCellIds();
      for (const item of queued) item.resolve(false);
      setStatus('Cancelling');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Cancellation failed');
    }
  };

  return {
    isExecuting,
    queueLength,
    queuedCellIds,
    activeCellId,
    stream,
    kernelInfo,
    runInfo,
    lastRun,
    executeCell,
    executeCells,
    restart,
    cancelExecution,
    pendingPrompt,
    respondToPrompt,
    lastLanguage,
  };
};
