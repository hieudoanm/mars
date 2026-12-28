# Project Mars Browser Preview

Scope: `packages/extensions/browsers/**`. Follow the repository-level `AGENTS.md` first.

## Architecture

- `typescript/src/mars.ts` — `.mars` JSON parsing (`parseNotebook`) and cell/source
  accessors. The format is untrusted input: validate before use, never `any`.
- `typescript/src/github.ts` — URL detection (`isMarsUrl`) and raw-content resolution
  (`rawContentUrl`) for `github.com` blob/raw pages and `raw.githubusercontent.com`.
- `typescript/src/render.ts` — notebook → HTML string via `marked`, plus `sanitizeHtml`
  which must run on every piece of rendered or stored HTML (markdown cells and `text/html` outputs) before injection.
- `typescript/src/styles.ts` — injected stylesheet using GitHub CSS variables with
  fallbacks so it works in light and dark themes.
- `typescript/src/content.ts` — entry point only: fetch the raw `.mars`, render, inject,
  wire copy buttons. Keep DOM querying/injection details here thin.

## Contracts

- Manifests live in `typescript/public/manifest/v2|v3/`; the Makefile assembles `typescript/dist/v2`
  and `typescript/dist/v3` with the bundled `content.js`. Keep both manifests in sync (matches, name, version, `browser_specific_settings.gecko.id`).
- Packaged artifact names are fixed: `extension-browser-mars-v2|v3.{zip,xpi}`
  plus the self-signed `extension-browser-mars-v3.crx` in `download/` — CI and install scripts depend on them.
- The extension must not execute notebook code or load remote scripts; it is a
  static renderer only.

## Validation

```bash
pnpm --filter @mars/browser typecheck
pnpm --filter @mars/browser lint
pnpm --filter @mars/browser test
pnpm --filter @mars/browser build
pnpm --filter @mars/browser package   # when touching manifests/packaging
```

Keep test coverage at or above 80%. Do not commit `dist/`, `.build/`, `download/`, or `coverage/` output.
