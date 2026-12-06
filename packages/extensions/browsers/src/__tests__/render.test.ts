import { describe, expect, it } from 'vitest';
import { parseNotebook } from '../mars';
import { escapeHtml, renderNotebookHtml, sanitizeHtml } from '../render';

const notebook = (cells: unknown[], metadata: Record<string, unknown> = {}) =>
  parseNotebook(JSON.stringify({ cells, metadata }))!;

describe('escapeHtml', () => {
  it('escapes markup', () => {
    expect(escapeHtml('<a href="x">&\'</a>')).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;'
    );
  });
});

describe('sanitizeHtml', () => {
  it('strips scripts, event handlers and javascript: URLs', () => {
    const dirty =
      '<p onclick="x()">hi</p><script>alert(1)</script>' +
      '<a href="javascript:alert(1)">l</a><img src="x" onerror="y()">';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('hi');
  });

  it('keeps safe markup', () => {
    expect(
      sanitizeHtml('<strong>ok</strong> <a href="https://x.dev">x</a>')
    ).toContain('<strong>ok</strong>');
  });
});

describe('renderNotebookHtml', () => {
  it('renders markdown and code cells with outputs', () => {
    const nb = notebook(
      [
        { cell_type: 'markdown', source: '# Hello\n\nworld' },
        {
          cell_type: 'code',
          source: 'let x = 1;',
          execution_count: 2,
          metadata: { language: 'rust' },
          outputs: [
            { type: 'stream', text: 'done\n' },
            { type: 'error', name: 'Error', text: 'bad', traceback: ['t1'] },
          ],
        },
        {
          cell_type: 'code',
          source: 'plot()',
          outputs: [{ type: 'mime_bundle', data: { 'image/png': 'aGk=' } }],
        },
        {
          cell_type: 'code',
          source: 'html()',
          outputs: [
            {
              type: 'mime_bundle',
              data: { 'text/html': '<b>bold</b><script>x</script>' },
            },
          ],
        },
      ],
      { title: 'My <Notebook>' }
    );
    const html = renderNotebookHtml(nb);
    expect(html).toContain('data-mars-notebook');
    expect(html).toContain('My &lt;Notebook&gt;');
    expect(html).toContain('<h1>Hello</h1>');
    expect(html).toContain('mars-cell-md');
    expect(html).toContain('mars-lang">rust');
    expect(html).toContain('[2]');
    expect(html).toContain('let x = 1;');
    expect(html).toContain('done');
    expect(html).toContain('mars-error');
    expect(html).toContain('data:image/png;base64,aGk=');
    expect(html).toContain('<b>bold</b>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('mars-copy');
  });

  it('falls back to plain-text mime bundles and stream data', () => {
    const nb = notebook([
      {
        cell_type: 'code',
        source: 'x',
        outputs: [
          { type: 'mime_bundle', data: { 'text/plain': 'plain out' } },
          { type: 'execute_result', data: { 'text/plain': 'result' } },
          { type: 'unrecognized' },
        ],
      },
    ]);
    const html = renderNotebookHtml(nb);
    expect(html).toContain('plain out');
    expect(html).toContain('result');
  });

  it('uses a default title when metadata is absent', () => {
    expect(renderNotebookHtml(notebook([]))).toContain('Mars notebook');
  });
});
