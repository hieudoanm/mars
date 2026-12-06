import { beforeEach, describe, expect, it, vi } from 'vitest';

const NOTEBOOK = JSON.stringify({
  cells: [
    { cell_type: 'markdown', source: '# Hi' },
    { cell_type: 'code', source: '1 + 1', execution_count: 1, outputs: [] },
  ],
  metadata: { title: 'Test' },
});

const resetDom = (): void => {
  document.head.querySelector('#mars-preview-styles')?.remove();
  document.body.innerHTML = '';
};

const stubFetch = (body: string, ok = true): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok, status: ok ? 200 : 404, text: async () => body }))
  );
};

describe('renderPage', () => {
  beforeEach(() => {
    resetDom();
    vi.unstubAllGlobals();
  });

  it('renders a .mars blob page and hides the file viewer', async () => {
    document.body.innerHTML =
      '<main><div class="react-file-viewer"><pre>raw json</pre></div></main>';
    stubFetch(NOTEBOOK);

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/dir/note.mars');

    expect(document.querySelector('.mars-notebook')).not.toBeNull();
    expect(document.querySelector('.mars-cell-md')).not.toBeNull();
    const viewer = document.querySelector<HTMLElement>('.react-file-viewer');
    expect(viewer?.style.display).toBe('none');
    expect(document.querySelector('a')?.getAttribute('href')).toContain(
      'raw.githubusercontent.com'
    );
  });

  it('replaces the body on raw.githubusercontent.com pages', async () => {
    document.body.innerHTML = '<pre>{"cells":[]}</pre>';
    stubFetch(NOTEBOOK);

    const { renderPage } = await import('../content');
    await renderPage('https://raw.githubusercontent.com/o/r/main/note.mars');

    expect(document.querySelector('.mars-notebook')).not.toBeNull();
    expect(document.body.textContent).not.toContain('{"cells"');
  });

  it('shows an error for invalid notebook JSON', async () => {
    document.body.innerHTML = '<main></main>';
    stubFetch('{oops');

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/bad.mars');

    expect(document.querySelector('.mars-notebook')).toBeNull();
    expect(document.body.textContent).toContain('not a valid .mars notebook');
  });

  it('shows an error when fetch fails', async () => {
    document.body.innerHTML = '<main></main>';
    stubFetch('', false);

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/missing.mars');

    expect(document.body.textContent).toContain('could not fetch notebook');
  });

  it('copies cell source when the copy button is clicked', async () => {
    document.body.innerHTML = '<main></main>';
    stubFetch(NOTEBOOK);
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/copy.mars');

    const button = document.querySelector<HTMLButtonElement>('.mars-copy');
    expect(button).not.toBeNull();
    button!.click();
    expect(writeText).toHaveBeenCalledWith('1 + 1');
    expect(button!.textContent).toBe('Copied');
  });

  it('handles raw pages without a pre element and repeated renders', async () => {
    document.body.innerHTML = '<div>plain</div>';
    stubFetch(NOTEBOOK);

    const { renderPage } = await import('../content');
    await renderPage('https://raw.githubusercontent.com/o/r/main/plain.mars');
    expect(document.querySelector('.mars-notebook')).not.toBeNull();

    const calls = vi.mocked(fetch).mock.calls.length;
    await renderPage('https://raw.githubusercontent.com/o/r/main/plain.mars');
    expect(vi.mocked(fetch).mock.calls.length).toBe(calls);
  });

  it('shows an error when fetch rejects', async () => {
    document.body.innerHTML = '<main></main>';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('net')))
    );

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/net.mars');

    expect(document.body.textContent).toContain('could not fetch notebook.');
  });

  it('falls back to main when no viewer element exists', async () => {
    document.body.innerHTML = '<main><article>content</article></main>';
    stubFetch(NOTEBOOK);

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/fallback.mars');

    expect(document.querySelector('.mars-notebook')).not.toBeNull();
    expect(
      document
        .querySelector('main')
        ?.firstElementChild?.hasAttribute('data-mars-preview')
    ).toBe(true);
  });

  it('does nothing on non-.mars pages', async () => {
    document.body.innerHTML = '<main></main>';
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const { renderPage } = await import('../content');
    await renderPage('https://github.com/o/r/blob/main/readme.md');

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.querySelector('.mars-notebook')).toBeNull();
  });
});
