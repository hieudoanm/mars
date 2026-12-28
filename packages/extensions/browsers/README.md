# Project Mars Browser Preview

A browser extension that renders `.mars` notebooks on GitHub as readable markdown — the same way Jupyter notebooks get a rendered preview on GitHub.

## What it does

- On `github.com/<owner>/<repo>/blob/.../*.mars` pages, fetches the raw file and
  renders a formatted notebook view in place of the JSON source viewer.
- On `raw.githubusercontent.com/.../*.mars` pages, replaces the raw JSON with
  the rendered notebook.
- Markdown cells render through `marked` (sanitized); code cells show the
  language, execution count, source, and stored outputs (text, images, HTML, errors).

## Build

```bash
pnpm install          # from the repo root
pnpm --filter @mars/browser build    # tsc typecheck + esbuild bundle + dist/
pnpm --filter @mars/browser package  # also produces download/*.zip + *.xpi
```

`typescript/dist/v3/` is the Manifest V3 build (Chrome, Edge, Firefox ≥ 109). `typescript/dist/v2/` is the Manifest V2 build for older browsers.

## Install (development)

- Chrome/Edge: `chrome://extensions` → enable Developer mode → "Load unpacked" →
  select `packages/extensions/browsers/typescript/dist/v3`.
- Firefox: `about:debugging` → "This Firefox" → "Load Temporary Add-on" → select
  `packages/extensions/browsers/typescript/dist/v3/manifest.json`.

## Test

```bash
pnpm --filter @mars/browser test
pnpm --filter @mars/browser test:coverage
pnpm --filter @mars/browser lint
pnpm --filter @mars/browser typecheck
```
