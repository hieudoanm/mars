# AGENTS.md — mars

Project Mars is an independent, Rust-powered interactive computing platform —
not a Jupyter frontend. It has its own notebook format, execution engine,
protocol, CLI, desktop application, and rendering pipeline. Umbrella project
with two products: **Mars Notebook** (Jupyter alternative, `.mars` documents,
multi-language kernels) and **Mars Lab** (CSV → trained ONNX models, 83
algorithms). Full product detail: [`docs/products.md`](docs/products.md).

## Structure

```text
mars/
├── crates/                  # Rust workspace — all core logic lives here
│   ├── mars-core/           # Shared domain types, IDs, errors
│   ├── mars-document/       # .mars notebook model, persistence, validation
│   ├── mars-runtime/        # Rust replay execution engine
│   ├── mars-runtime-{python,r,julia,cpp,sql,evcxr}/
│   ├── mars-kernel/         # Kernel lifecycle, sessions, language dispatch
│   ├── mars-protocol/       # Typed frontend↔kernel messages
│   ├── mars-renderer/       # HTML/Markdown/slides/.ipynb export
│   ├── mars-jupyter/        # .ipynb import/export
│   ├── mars-lsp/            # rust-analyzer LSP client
│   ├── mars-cli/            # `mars` binary (notebook, lab, kernel, mcp)
│   ├── mars-mcp/            # MCP server (JSON-RPC over stdio)
│   └── mars-lab/            # Mars Lab core + SQLite repositories
├── packages/
│   ├── desktop/             # Tauri 2 + React desktop app (Notebook + Lab)
│   ├── landing/             # Next.js static site + blog + docs
│   └── extensions/          # VS Code, Zed, JetBrains, browser integrations
├── vendor/onnx-protobuf/    # Vendored patch (protobuf 3.7.x compat)
└── docs/                    # Canonical documentation (numbered chapters)
```

Per-directory conventions live in each crate/package `AGENTS.md`.

## Commands

```bash
make check          # fmt + clippy + test
make clippy
make test
make coverage      # llvm-cov, 80% lines/functions gate
make build
make desktop-build
make install-cli
cargo build -p mars-cli   # `mars` binary
```

## Conventions

- All Rust crates keep ≥80% line/function coverage (`make coverage` enforces);
  frontend packages keep the same bar.
- Git hooks (husky + lint-staged + commitlint): prettier on staged
  JS/TS/JSON/MD/CSS/HTML/YAML, `rustfmt --edition 2024` on staged `.rs`
  outside `vendor/`; Conventional Commits required. `.prettierignore`
  excludes `vendor/`, `pnpm-lock.yaml`, generated dirs — do not remove.
- `.pre-commit-config.yaml` is an optional Python pre-commit suite, not
  installed by default.
- Docs: `README.md` overview; `docs/README.md` index (chapters
  `01-foundations`…`06-appendix`); `packages/landing/md/docs/` is the
  curated subset published on the site; `docs/ROADMAP.md` for outstanding
  work.

## Validation

`make check` (fmt + clippy + test) + `make coverage` before committing;
per-package checks in each package's `AGENTS.md`.
