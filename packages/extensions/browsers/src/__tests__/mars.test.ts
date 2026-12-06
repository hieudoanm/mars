import { describe, expect, it } from 'vitest';
import { cellSource, cellType, parseNotebook } from '../mars';

describe('parseNotebook', () => {
  it('parses a minimal notebook', () => {
    const nb = parseNotebook(
      JSON.stringify({
        cells: [{ cell_type: 'markdown', source: '# Title' }],
        metadata: { title: 'Demo' },
      })
    );
    expect(nb).not.toBeNull();
    expect(nb?.cells).toHaveLength(1);
    expect(nb?.metadata?.title).toBe('Demo');
  });

  it('returns null for invalid JSON', () => {
    expect(parseNotebook('not json')).toBeNull();
  });

  it('returns null when cells is missing', () => {
    expect(parseNotebook('{"foo": 1}')).toBeNull();
  });

  it('joins array-form sources and strips trailing newline', () => {
    const nb = parseNotebook(
      JSON.stringify({ cells: [{ source: ['line1\n', 'line2\n'] }] })
    );
    expect(cellSource(nb!.cells[0]!)).toBe('line1\nline2');
  });

  it('parses outputs including mime bundles and errors', () => {
    const nb = parseNotebook(
      JSON.stringify({
        cells: [
          {
            cell_type: 'code',
            source: '1 + 1',
            execution_count: 1,
            outputs: [
              { type: 'stream', name: 'stdout', text: '2\n' },
              {
                type: 'mime_bundle',
                data: { 'image/png': 'aGk=', 'text/plain': 'plot' },
              },
              {
                type: 'error',
                name: 'Error',
                text: 'boom',
                traceback: ['trace'],
              },
              'garbage',
            ],
          },
        ],
      })
    );
    const outputs = nb!.cells[0]!.outputs!;
    expect(outputs).toHaveLength(3);
    expect(outputs[0]).toMatchObject({ type: 'stream', text: '2\n' });
    expect(outputs[1]!.data?.['image/png']).toBe('aGk=');
    expect(outputs[2]).toMatchObject({ traceback: ['trace'] });
  });

  it('handles camelCase cellType and missing fields', () => {
    const nb = parseNotebook(
      JSON.stringify({ cells: [{ cellType: 'markdown' }] })
    );
    expect(cellType(nb!.cells[0]!)).toBe('markdown');
    expect(cellSource(nb!.cells[0]!)).toBe('');
    expect(cellType({})).toBe('code');
  });
});
