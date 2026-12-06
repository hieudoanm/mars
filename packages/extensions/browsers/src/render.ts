import { marked } from 'marked';
import {
  cellSource,
  cellType,
  type MarsCell,
  type MarsNotebook,
  type MarsOutput,
} from './mars';

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Strip executable content from HTML produced by marked or stored outputs. */
export const sanitizeHtml = (html: string): string => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc
    .querySelectorAll('script,iframe,object,embed,form,link,meta,base')
    .forEach((node) => node.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (
        name.startsWith('on') ||
        ((name === 'href' || name === 'src' || name === 'xlink:href') &&
          (value.startsWith('javascript:') ||
            value.startsWith('data:text/html')))
      ) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
};

const renderMarkdown = (source: string): string => {
  const html = marked.parse(source, { async: false });
  const rendered = typeof html === 'string' ? html : '';
  return sanitizeHtml(rendered);
};

const imageDataUri = (mime: string, value: unknown): string | null => {
  if (typeof value !== 'string' || value.length === 0) return null;
  if (value.startsWith('data:')) return value;
  // Notebook image payloads are stored base64-encoded.
  return `data:${mime};base64,${value}`;
};

const IMAGE_MIMES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];
const HTML_MIMES = ['text/html', 'application/xhtml+xml'];

const renderOutput = (output: MarsOutput): string => {
  const type = output.type ?? '';
  const data = output.data ?? {};

  if (type === 'error' || output.name === 'error') {
    const lines = [
      ...(output.name ? [`${output.name}:`] : []),
      ...(output.text ? output.text.split('\n') : []),
      ...(output.traceback ?? []),
    ];
    return `<div class="mars-output mars-error"><pre>${escapeHtml(lines.join('\n'))}</pre></div>`;
  }

  // Prefer structured MIME bundles (Jupyter-style output).
  if (type === 'mime_bundle' || Object.keys(data).length > 0) {
    for (const mime of IMAGE_MIMES) {
      const uri = imageDataUri(mime, data[mime]);
      if (uri)
        return `<div class="mars-output mars-image"><img src="${escapeHtml(uri)}" alt="output" /></div>`;
    }
    for (const mime of HTML_MIMES) {
      const html = data[mime];
      if (typeof html === 'string' && html.length > 0) {
        return `<div class="mars-output mars-html">${sanitizeHtml(html)}</div>`;
      }
    }
    for (const mime of ['text/plain', 'text/markdown']) {
      const text = data[mime];
      if (typeof text === 'string' && text.length > 0) {
        return `<div class="mars-output mars-plain"><pre>${escapeHtml(text)}</pre></div>`;
      }
    }
    return '';
  }

  if (
    type === 'stream' ||
    type === 'execute_result' ||
    type === 'display_data' ||
    type === 'text'
  ) {
    const text =
      output.text ??
      (typeof data['text/plain'] === 'string'
        ? (data['text/plain'] as string)
        : '');
    return text.length > 0
      ? `<div class="mars-output mars-plain"><pre>${escapeHtml(text)}</pre></div>`
      : '';
  }

  return '';
};

const renderCell = (cell: MarsCell): string => {
  const source = cellSource(cell);
  if (cellType(cell) === 'markdown') {
    return `<section class="mars-cell mars-cell-md">${renderMarkdown(source)}</section>`;
  }
  const lang = cell.metadata?.language;
  const langLabel = typeof lang === 'string' && lang.length > 0 ? lang : 'code';
  const outputs = (cell.outputs ?? [])
    .map(renderOutput)
    .filter(Boolean)
    .join('');
  const count =
    typeof cell.execution_count === 'number' ? cell.execution_count : null;
  const badge =
    count !== null ? `<span class="mars-count">[${count}]</span>` : '';
  return `<section class="mars-cell mars-cell-code">
    <div class="mars-cell-head"><span class="mars-lang">${escapeHtml(langLabel)}</span>${badge}
      <button class="mars-copy" type="button">Copy</button></div>
    <pre class="mars-source"><code>${escapeHtml(source)}</code></pre>
    ${outputs}
  </section>`;
};

const notebookTitle = (notebook: MarsNotebook): string => {
  const meta = notebook.metadata ?? {};
  const title = meta.title ?? meta.name;
  return typeof title === 'string' && title.length > 0
    ? title
    : 'Mars notebook';
};

/** Render a parsed notebook to an HTML string for injection. */
export const renderNotebookHtml = (notebook: MarsNotebook): string => {
  const cells = notebook.cells.map((cell) => renderCell(cell)).join('\n');
  return `<article class="mars-notebook" data-mars-notebook>
    <header class="mars-header"><span class="mars-badge">Project Mars</span>
      <span class="mars-title">${escapeHtml(notebookTitle(notebook))}</span></header>
    ${cells}
  </article>`;
};
