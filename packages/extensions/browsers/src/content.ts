import { isMarsUrl, isRawHost, rawContentUrl } from './github';
import { parseNotebook } from './mars';
import { escapeHtml, renderNotebookHtml } from './render';
import { NOTEBOOK_CSS } from './styles';

const MARKER = 'data-mars-preview';
const INJECTED = 'data-mars-preview-injected';

const injectStyles = (): void => {
  if (document.getElementById('mars-preview-styles')) return;
  const style = document.createElement('style');
  style.id = 'mars-preview-styles';
  style.textContent = NOTEBOOK_CSS;
  document.head.appendChild(style);
};

const buildShell = (html: string, rawUrl: string): HTMLElement => {
  const wrap = document.createElement('div');
  wrap.setAttribute(MARKER, '');
  const toolbar = document.createElement('div');
  toolbar.className = 'mars-toolbar';
  toolbar.innerHTML =
    '<span>Rendered from <code>.mars</code> by Project Mars Browser Preview</span>' +
    `<a href="${escapeHtml(rawUrl)}" target="_blank" rel="noopener">View raw</a>`;
  wrap.appendChild(toolbar);
  wrap.insertAdjacentHTML('beforeend', html);
  return wrap;
};

/** github.com blob view: hide the file viewer and mount the rendered notebook. */
const injectOnBlobPage = (wrap: HTMLElement): boolean => {
  const viewer =
    document.querySelector('.react-file-viewer') ??
    document.querySelector('[data-testid="blob-viewer"]') ??
    document.querySelector('.blob-wrapper');
  const container = viewer ?? document.querySelector('main') ?? document.body;
  if (!container) return false;
  if (viewer instanceof HTMLElement) viewer.style.display = 'none';
  container.prepend(wrap);
  return true;
};

/** raw.githubusercontent.com: replace the JSON body with the rendered view. */
const injectOnRawPage = (wrap: HTMLElement): boolean => {
  const pre = document.querySelector('pre');
  if (pre?.parentElement) {
    pre.parentElement.replaceChildren(wrap);
    document.body.style.margin = '16px';
    return true;
  }
  document.body.replaceChildren(wrap);
  return true;
};

const wireCopyButtons = (root: ParentNode): void => {
  root.querySelectorAll<HTMLButtonElement>('.mars-copy').forEach((button) => {
    button.addEventListener('click', () => {
      const cell = button.closest('.mars-cell-code');
      const code = cell?.querySelector('.mars-source code')?.textContent ?? '';
      void navigator.clipboard?.writeText(code);
      button.textContent = 'Copied';
      setTimeout(() => {
        button.textContent = 'Copy';
      }, 1200);
    });
  });
};

const showError = (message: string): void => {
  const note = document.createElement('div');
  note.setAttribute(MARKER, '');
  note.style.cssText =
    'margin:16px;padding:12px;border:1px solid #d1d9e0;border-radius:6px;font:13px sans-serif;color:#82071e;background:#ffebe9';
  note.textContent = `Project Mars preview: ${message}`;
  (document.querySelector('main') ?? document.body).prepend(note);
};

export const renderPage = async (
  url: string = location.href
): Promise<void> => {
  if (!isMarsUrl(url)) return;
  if (document.querySelector(`[${INJECTED}]`)) return;

  const rawUrl = rawContentUrl(url);
  if (!rawUrl) return;

  let notebook;
  try {
    const response = await fetch(rawUrl, { credentials: 'omit' });
    if (!response.ok) {
      showError(`could not fetch notebook (${response.status}).`);
      return;
    }
    notebook = parseNotebook(await response.text());
  } catch {
    showError('could not fetch notebook.');
    return;
  }
  if (!notebook) {
    showError('file is not a valid .mars notebook.');
    return;
  }

  injectStyles();
  const wrap = buildShell(renderNotebookHtml(notebook), rawUrl);
  const injected = isRawHost(url)
    ? injectOnRawPage(wrap)
    : injectOnBlobPage(wrap);
  if (!injected) return;
  wrap.setAttribute(INJECTED, '');
  wireCopyButtons(wrap);
};

export const boot = (): Promise<void> => {
  const done = renderPage();
  // GitHub uses Turbo navigation; re-check on page transitions.
  document.addEventListener('turbo:load', () => void renderPage());
  return done;
};

boot();
