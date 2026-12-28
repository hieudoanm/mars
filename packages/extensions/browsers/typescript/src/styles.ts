export const NOTEBOOK_CSS = `
.mars-notebook {
  --mars-fg: var(--color-fg-default, #1f2328);
  --mars-muted: var(--color-fg-muted, #59636e);
  --mars-border: var(--color-border-default, #d1d9e0);
  --mars-bg: var(--color-canvas-default, #ffffff);
  --mars-code-bg: var(--color-neutral-muted, #f6f8fa);
  --mars-accent: var(--color-accent-fg, #0969da);
  --mars-error-bg: #ffebe9;
  --mars-error-fg: #82071e;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
  color: var(--mars-fg);
  background: var(--mars-bg);
  border: 1px solid var(--mars-border);
  border-radius: 6px;
  padding: 16px 20px;
  margin: 16px 0;
  max-width: 980px;
}
.mars-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--mars-border);
  margin-bottom: 12px;
}
.mars-badge {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--mars-accent);
  border: 1px solid var(--mars-accent);
  border-radius: 999px;
  padding: 2px 8px;
}
.mars-title { font-size: 15px; font-weight: 600; }
.mars-cell { margin: 14px 0; }
.mars-cell-md { line-height: 1.55; }
.mars-cell-md > :first-child { margin-top: 0; }
.mars-cell-md > :last-child { margin-bottom: 0; }
.mars-cell-code {
  border: 1px solid var(--mars-border);
  border-radius: 6px;
  overflow: hidden;
}
.mars-cell-head {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--mars-code-bg);
  border-bottom: 1px solid var(--mars-border);
  padding: 4px 10px;
  font-size: 12px;
}
.mars-lang {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  color: var(--mars-muted);
  text-transform: lowercase;
}
.mars-count { color: var(--mars-muted); }
.mars-copy {
  margin-left: auto;
  font-size: 11px;
  padding: 2px 8px;
  border: 1px solid var(--mars-border);
  border-radius: 4px;
  background: var(--mars-bg);
  color: var(--mars-fg);
  cursor: pointer;
}
.mars-copy:hover { border-color: var(--mars-accent); color: var(--mars-accent); }
.mars-source {
  margin: 0;
  padding: 10px 12px;
  background: var(--mars-code-bg);
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.5;
}
.mars-source code {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  white-space: pre;
}
.mars-output { margin-top: 8px; }
.mars-plain pre, .mars-error pre {
  margin: 0;
  padding: 10px 12px;
  border-top: 1px solid var(--mars-border);
  background: var(--mars-code-bg);
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.5;
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  white-space: pre-wrap;
}
.mars-error pre {
  background: var(--mars-error-bg);
  color: var(--mars-error-fg);
}
.mars-image img { max-width: 100%; }
.mars-html {
  border-top: 1px solid var(--mars-border);
  padding: 8px 12px;
  background: var(--mars-code-bg);
}
.mars-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--mars-muted);
  margin-bottom: 8px;
}
.mars-toolbar a { color: var(--mars-accent); text-decoration: none; }
.mars-toolbar a:hover { text-decoration: underline; }
`;
