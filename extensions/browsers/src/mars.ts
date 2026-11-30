export type MarsOutput = {
  type?: string;
  text?: string;
  name?: string;
  data?: Record<string, unknown>;
  traceback?: string[];
};

export type MarsCell = {
  id?: string;
  cell_type?: string;
  cellType?: string;
  source?: unknown;
  outputs?: MarsOutput[];
  execution_count?: number | null;
  metadata?: Record<string, unknown>;
};

export type MarsNotebook = {
  cells: MarsCell[];
  metadata?: Record<string, unknown>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const sourceToString = (source: unknown): string => {
  if (typeof source === 'string') return source;
  if (Array.isArray(source)) {
    return source
      .map((part) => (typeof part === 'string' ? part : ''))
      .join('')
      .replace(/\n$/, '');
  }
  return '';
};

const parseOutput = (value: unknown): MarsOutput | null => {
  if (!isRecord(value)) return null;
  const output: MarsOutput = {};
  if (typeof value.type === 'string') output.type = value.type;
  if (typeof value.text === 'string') output.text = value.text;
  if (typeof value.name === 'string') output.name = value.name;
  if (Array.isArray(value.traceback)) {
    output.traceback = value.traceback.filter(
      (line): line is string => typeof line === 'string'
    );
  }
  if (isRecord(value.data)) output.data = value.data;
  return output;
};

const parseCell = (value: unknown): MarsCell | null => {
  if (!isRecord(value)) return null;
  const cell: MarsCell = {};
  if (typeof value.id === 'string') cell.id = value.id;
  if (typeof value.cell_type === 'string') cell.cell_type = value.cell_type;
  if (typeof value.cellType === 'string') cell.cellType = value.cellType;
  if (value.source !== undefined) cell.source = value.source;
  if (
    typeof value.execution_count === 'number' ||
    value.execution_count === null
  ) {
    cell.execution_count = value.execution_count;
  }
  if (isRecord(value.metadata)) cell.metadata = value.metadata;
  if (Array.isArray(value.outputs)) {
    cell.outputs = value.outputs
      .map(parseOutput)
      .filter((output): output is MarsOutput => output !== null);
  }
  return cell;
};

export const cellType = (cell: MarsCell): string =>
  cell.cell_type ?? cell.cellType ?? 'code';

export const cellSource = (cell: MarsCell): string =>
  sourceToString(cell.source);

/** Parse a `.mars` JSON document. Returns null for non-notebook payloads. */
export const parseNotebook = (json: string): MarsNotebook | null => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.cells)) return null;
  return {
    cells: parsed.cells
      .map(parseCell)
      .filter((cell): cell is MarsCell => cell !== null),
    metadata: isRecord(parsed.metadata) ? parsed.metadata : undefined,
  };
};
