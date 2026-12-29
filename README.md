![Project Mars](assets/branding/png/logo-horizontal.png)

# Project Mars

**Mars is a Rust-powered interactive computing platform that combines
multi-language executable notebooks with an integrated machine-learning
studio.** It is an independent open-source project — not a Jupyter frontend —
with its own document format, execution engine, protocol, CLI, desktop app, and
rendering pipeline.

[![CI][badge-ci]][link-ci] [![License: MIT][badge-license]][link-license]
[![Rust][badge-rust]][link-rust] [![Desktop][badge-desktop]][link-desktop]
[![MCP][badge-mcp]][link-mcp]

**Explore ideas. Execute code. Discover possibilities.**

- [Live demo](https://hieudoanm.github.io/mars/)
- [Blog & projects](https://hieudoanm.github.io/mars/blog/)
- [Install](#installation)
- [Releases](https://github.com/hieudoanm/mars/releases)
- [Support Mars](#support-mars)

Topics: `notebook` · `rust` · `tauri` · `mcp` · `vscode-extension` ·
`machine-learning`

![Project Mars — Explore ideas. Execute code. Discover possibilities.](assets/branding/png/og.png)

---

## Two products, one platform

### Mars Notebook

An interactive notebook environment for code, Markdown, mathematics, tables,
charts, and rich output — in a native, versioned `.mars` document with Jupyter
`.ipynb` import/export.

- **Languages:** Rust, Python, R, Julia, C++, and SQL — each behind a
  `RuntimeBackend` trait, running in an isolated child process (SQL is
  in-process SQLite).
- **Execution:** `mars-kernel` owns persistent per-language sessions;
  `mars-protocol` defines typed requests/responses; `mars-renderer` produces
  HTML, Markdown, slides, PDF, and `.ipynb` exports.
- **Editing:** a Tauri 2 + React desktop app with a CodeMirror editor,
  rust-analyzer diagnostics over LSP, cell comments, run-from-cell, and slides
  export.
- **Automation:** `mars notebook …` works fully headless — create, run, inspect,
  diff, export — plus `mars kernel serve` (JSONL over stdio/TCP) and an MCP
  server for AI assistants.
- **Ecosystem:** VS Code, Zed, JetBrains, and Chromium/Firefox browser
  extensions.

### Mars Lab

_Machine learning in Rust_ — a studio that turns CSV datasets into trained ONNX
models.

- **Pipeline:** CSV upload → profiling → column mapping → algorithm selection →
  training → metrics/charts → ONNX export.
- **Catalogue:** 83 algorithms across classification, regression,
  semi-supervised learning, clustering, anomaly detection, and offline
  reinforcement learning.
- **Surfaces:** `mars lab …` CLI and a Lab view inside the desktop app.
- **Storage:** SQLite (sqlx, WAL) for datasets, jobs, metrics, and artefacts;
  dataset files under `.mars-lab-data/`.

---

## Why Mars

Mars grew out of a personal interest in Rust and its potential for data science,
machine learning, and interactive computing. The ambition is to explore how Rust
can become an increasingly practical and approachable choice for ML and
scientific computing — and to find out, honestly, where it works well and where
it doesn't.

It is a personal open-source project developed in spare time. Expect a fast,
opinionated codebase, real documentation, and a willingness to change course
based on what the community finds useful. Bug reports, feature ideas, and
architecture discussions are all welcome — see [Contributing](#contributing).

---

## See it in action

Real captures of the current application — no mockups.

**Mars Notebook** — Markdown cells render as prose, Rust cells get syntax
highlighting and persistent variables, and outputs (text, errors, tables,
images, charts) appear inline beneath each cell:

![Mars Notebook editor running the Getting started notebook](assets/demo/png/desktop-notebook.png)

**Mars Lab** — upload CSV datasets, train models with 83 algorithms, and export
ONNX artefacts:

![Mars Lab interface with datasets and training jobs](assets/demo/png/desktop-lab.png)
![Mars Lab new training job form](assets/demo/png/desktop-lab-new-job.png)

**From the terminal** — the same `mars` CLI drives everything headless:

![Project Mars CLI session: mars notebook new, run, inspect, export](assets/demo/png/terminal.png)

Or watch the animated capture:
[`assets/demo/gif/demo.gif`](assets/demo/gif/demo.gif).

The desktop welcome screen routes between the two products:

![Project Mars desktop welcome screen](assets/demo/png/desktop-welcome.png)

Demo assets live in [`assets/demo/`](assets/demo/) and are regenerated with
[`scripts/sh/screenshot.sh`](scripts/sh/screenshot.sh) and
[`assets/demo/svg-to-gif.sh`](assets/demo/svg-to-gif.sh).

---

## Features & architecture

The repository is a Cargo workspace (`crates/`) plus a pnpm/Turborepo Node
workspace (`packages/`). Domain logic lives in Rust; the desktop frontend stays
thin.

| Crate                                                          | Responsibility                                         |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| `mars-core`                                                    | Shared domain types, IDs, errors                       |
| `mars-document`                                                | `.mars` notebook model, validation, atomic persistence |
| `mars-runtime` + `mars-runtime-{python,r,julia,cpp,sql,evcxr}` | Per-language execution backends                        |
| `mars-kernel`                                                  | Session lifecycle, language dispatch, cancellation     |
| `mars-protocol`                                                | Typed frontend↔kernel messages                         |
| `mars-renderer`                                                | HTML / Markdown / slides / PDF / `.ipynb` export       |
| `mars-jupyter`                                                 | `.ipynb` import/export                                 |
| `mars-lsp`                                                     | rust-analyzer LSP client for the editor                |
| `mars-cli`                                                     | The `mars` binary (notebook, lab, kernel, mcp, tools)  |
| `mars-mcp`                                                     | MCP server (JSON-RPC over stdio)                       |
| `mars-lab`                                                     | Mars Lab core + SQLite repositories                    |
| `mars-tauri` (`packages/apps/cross/tauri/src-tauri`)           | Tauri host for the desktop app                         |

Notable capabilities:

- **Native `.mars` format** — versioned JSON with stable cell IDs, metadata
  (comments, attachments, previews, SQL tables), migrations, and atomic saves.
- **Multi-language cells** — Rust (replay + opt-in Evcxr backend), Python, R,
  Julia, C++, and SQL; sessions persist variables across cells.
- **Rich output** — text, errors, HTML (sanitized), images, tables, LaTeX,
  Vega-Lite charts, MIME bundles.
- **Cell-aware tooling** — `mars notebook diff`, `--changed-only`/`--since`
  execution, `--watch` re-runs, `--report`/`--json-report` for CI, and
  `mars notebook doctor` runtime probes.
- **Publish anywhere** — `export html`/`slides` produce fully self-contained
  documents (inline CSS, data-URI attachments).
- **MCP server** — notebook and kernel operations exposed to AI assistants;
  `mars tools list|call` is a built-in MCP client.
  - `mars mcp serve --http <addr>` (optional `--token <token>` or
    `MCP_AUTH_TOKEN`) also serves the same surface over streamable HTTP at
    `http://<addr>/mcp` — the transport used by ChatGPT connectors and remote
    Claude clients (`Authorization: Bearer <token>` when configured).
- **Mars Lab** — 83 algorithms, dataset profiling, job comparison, metrics and
  charts, ONNX export; deterministic seeded trainers, no I/O in trainers.

Experimental / opt-in: the **Evcxr** Rust backend (`experimental-evcxr` Cargo
feature) and the **evcxr-experiment** appendix doc. Everything else is the
default, tested path.

---

## Installation

Prebuilt binaries are published on
[GitHub Releases](https://github.com/hieudoanm/mars/releases) — CLI for
Linux/macOS/Windows, desktop installers for all three OSes, and editor / browser
extensions.

### A. CLI users

One-liner (downloads the `mars` binary for your platform):

```bash
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
```

Or grab the binary directly from
[Releases](https://github.com/hieudoanm/mars/releases/latest):
`cli-mars-x86_64-unknown-linux-gnu`, `cli-mars-aarch64-apple-darwin`,
`cli-mars-x86_64-apple-darwin`, `cli-mars-x86_64-pc-windows-msvc.exe`.

The CLI needs a C toolchain for Rust cells (`rustc`/`cargo` via
[rustup](https://rustup.rs/), MSRV 1.85) plus whichever language runtimes you
use (`python3`, `Rscript`, `julia`, `clang++`/`g++` — check with
`mars notebook doctor`).

To build from source instead:

```bash
git clone https://github.com/hieudoanm/mars.git
cd mars
cargo install --path crates/mars-cli        # installs the `mars` binary

mars notebook new analysis.mars             # verify the install
mars notebook run analysis.mars
mars notebook templates                     # built-in starter templates
mars lab algorithms --task classification   # Mars Lab catalogue
```

### B. Desktop users

Download the installer for your OS from
[Releases](https://github.com/hieudoanm/mars/releases/latest) (`.dmg` for macOS,
`.deb`/`.rpm`/`.AppImage` for Linux, `.msi`/NSIS `.exe` for Windows), or install
prebuilt via `./scripts/sh/install.sh --release --desktop`. Supported hosts:
macOS, Linux, Windows.

> **macOS note:** desktop builds are unsigned — right-click → **Open** on first
> launch, or `xattr -dr com.apple.quarantine /Applications/Project\ Mars.app`.

To build from source instead, prerequisites are Rust, Node.js **26.13.1**
(pinned in `.nvmrc`), pnpm **12.23.0** (pinned via `packageManager`), and the
Tauri platform prerequisites for your OS (see
[`docs/05-development/development.md`](docs/05-development/development.md)).

```bash
corepack enable
corepack prepare pnpm@12.23.0 --activate
pnpm install
pnpm --filter @mars/tauri dev              # dev server + Tauri shell
# or: ./scripts/sh/install-local.sh --desktop  (release build + install)
```

The desktop app embeds the kernel — no separate `mars` CLI install needed.
Editor and browser extensions are also on the
[releases page](https://github.com/hieudoanm/mars/releases/latest) (`.vsix`, Zed
`.tar.gz`, JetBrains zip, browser `.zip`/`.xpi`).

### C. Contributors

See [Contributing](#contributing) and
[`docs/05-development/development.md`](docs/05-development/development.md).

| Tool                 | Version                               |
| -------------------- | ------------------------------------- |
| Rust (MSRV)          | 1.85 (`rust-version` in `Cargo.toml`) |
| Rust (dev toolchain) | 1.100.1 (`rust-toolchain.toml`)       |
| Node.js              | 26.13.1 (`.nvmrc`, `engines`)         |
| pnpm                 | 12.23.0 (`packageManager`)            |
| JDK                  | 17+ (JetBrains extension only)        |

```bash
git clone https://github.com/hieudoanm/mars.git && cd mars
cargo test --workspace          # Rust tests + coverage gate: make coverage
pnpm install && pnpm typecheck && pnpm lint && pnpm test  # Node workspace checks
```

Per-job CI equivalents live in [`scripts/sh/ci/`](scripts/sh/ci/).

---

## Documentation

Full docs are grouped into numbered chapters — index at
[`docs/README.md`](docs/README.md). Highlights:

- [Getting started](docs/01-foundations/getting-started.md) ·
  [Notebook format](docs/01-foundations/notebook-format.md) ·
  [Architecture](docs/01-foundations/architecture.md)
- [CLI reference](docs/02-platform/cli.md) ·
  [Protocol](docs/02-platform/protocol.md) ·
  [Kernel protocol](docs/02-platform/kernel-protocol.md) ·
  [Runtime architecture](docs/02-platform/runtime.md)
- [Mars Lab overview](docs/03-lab/lab-overview.md) ·
  [Lab CLI](docs/03-lab/lab-cli.md) ·
  [Algorithms](docs/03-lab/lab-algorithms.md) ·
  [Workflows](docs/03-lab/lab-workflows.md)
- [VS Code](docs/04-extensions/extension-vscode.md) ·
  [Zed](docs/04-extensions/extension-zed.md) ·
  [JetBrains](docs/04-extensions/extension-jetbrains.md)
- [Development](docs/05-development/development.md) ·
  [Release process](docs/05-development/release.md)

The same content is published on the
[landing site](https://hieudoanm.github.io/mars/docs/). The
[blog](https://hieudoanm.github.io/mars/blog/) goes further — 50+ fully executed
`.mars` notebooks across language tours, Jupyter kernels, data science and ML
library comparisons, and two hands-on project series
([10 machine learning projects](https://hieudoanm.github.io/mars/blog/machine-learning-projects/),
[10 data science projects](https://hieudoanm.github.io/mars/blog/data-science-projects/))
— every post embeds its recorded outputs, so you can see real results without
installing anything.

---

## Example projects

### Machine learning

1. [Iris Classification](https://hieudoanm.github.io/mars/blog/machine-learning-project-iris-classification/)
2. [k-NN Digit Classification](https://hieudoanm.github.io/mars/blog/machine-learning-project-knn-digit-classification/)
3. [MNIST Digit Recognition](https://hieudoanm.github.io/mars/blog/machine-learning-project-mnist-digit-recognition/)
4. [Spam Classifier](https://hieudoanm.github.io/mars/blog/machine-learning-project-spam-classifier/)
5. [Sentiment Analysis](https://hieudoanm.github.io/mars/blog/machine-learning-project-sentiment-analysis/)
6. [House Price Prediction](https://hieudoanm.github.io/mars/blog/machine-learning-project-house-price-prediction/)
7. [Customer Churn Prediction](https://hieudoanm.github.io/mars/blog/machine-learning-project-customer-churn-prediction/)
8. [Credit Card Fraud Detection](https://hieudoanm.github.io/mars/blog/machine-learning-project-credit-card-fraud-detection/)
9. [Movie Recommendation](https://hieudoanm.github.io/mars/blog/machine-learning-project-movie-recommendation/)
10. [Demand Forecasting](https://hieudoanm.github.io/mars/blog/machine-learning-project-demand-forecasting/)

### Data science

1. [Descriptive Statistics Dashboard](https://hieudoanm.github.io/mars/blog/data-science-project-descriptive-statistics/)
2. [Data Cleaning Pipeline](https://hieudoanm.github.io/mars/blog/data-science-project-data-cleaning/)
3. [EDA & Correlation Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-eda-correlations/)
4. [Time Series Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-time-series-analysis/)
5. [RFM Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-rfm-analysis/)
6. [A/B Test Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-ab-test-analysis/)
7. [Anomaly Detection](https://hieudoanm.github.io/mars/blog/data-science-project-anomaly-detection/)
8. [Web Analytics Funnel](https://hieudoanm.github.io/mars/blog/data-science-project-web-analytics-funnel/)
9. [Stock Returns Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-stock-returns-analysis/)
10. [Network Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-network-analysis/)

## Projects built with Mars

Mars notebooks already power the analysis write-ups on several sites across the
ecosystem — each `.mars` file is executed headlessly and exported to Markdown
for the blog:

1. [Chess.com hub](https://hieudoanm.github.io/chess.com/posts/) — paired Python
   and Rust notebooks behind the interactive mini-apps (stalkers, rivalries,
   versus-masters, insights), hitting the public chess.com API.
2. [Linguae](https://hieudoanm.github.io/linguae/blog/) — dataset-explorer and
   character-encoding notebooks documenting the language-identification model's
   training data.
3. [Neuro Imagers](https://hieudoanm.github.io/neuro.imagers/posts/) — ten
   neuroimaging projects in pure Rust: EEG decoding and artifact removal, fMRI
   contrast decoding and brain fingerprinting on the Brainomics dataset, fNIRS
   block design, MEG dipole localization, and sleep-spindle detection.
4. [Soccers](https://hieudoanm.github.io/soccers/blog/) — hundreds of notebooks
   analysing ~300k football matches and event-level stats, grouped into series
   like _A look back_ and _Match analysis_.

## Project status

**Shipped and working today**

_Mars Notebook_

- Native `.mars` format — versioned JSON, stable cell IDs, atomic saves,
  migrations, Jupyter `.ipynb` import/export.
- Six language runtimes — Rust (replay + opt-in Evcxr), Python, R, Julia, C++,
  and in-process SQL — with persistent sessions and rich outputs (text, errors,
  sanitized HTML, images, tables, LaTeX, charts).
- `mars` CLI — fully headless: create, run, cell-aware `diff`,
  `--changed-only`/`--since`/`--watch` execution, `--report`/`--json-report`,
  and export to HTML, Markdown, slides, PDF, or `.ipynb`.
- Tauri 2 desktop app — multi-notebook tabs, file explorer, checkpoints with
  diff, variable inspector, problems panel, CodeMirror 6 + rust-analyzer LSP
  diagnostics.
- `mars kernel serve` (JSONL over stdio/TCP) and `mars mcp serve` — notebook
  operations for external tools and AI assistants.
- VS Code, Zed, JetBrains, and Chromium/Firefox extensions — including a browser
  extension that renders `.mars` notebooks on GitHub.

_Mars Lab_

- 83 algorithms across six task types — classification, regression,
  semi-supervised learning, clustering, anomaly detection, offline RL.
- CSV → profiling → column mapping → training → metrics/charts → ONNX export,
  via both the `mars lab` CLI and the desktop Lab view.
- SQLite persistence for datasets, jobs, metrics, and artefacts.

_Platform_

- Prebuilt releases on GitHub — CLI binaries and desktop installers for macOS,
  Linux, and Windows, plus all extensions.
- CI on every push/PR — format, clippy, workspace tests, 80% coverage gate,
  desktop checks, landing build+deploy, extension builds, Tauri e2e.
- Docs site with search, 50+ executed blog notebooks, and this README.

**In progress** — WebSocket/remote kernel transport, real-time collaboration,
training-depth improvements in Mars Lab (hyperparameter sweeps, model
versioning, richer charts).

---

## Known limitations

Project Mars is pre-1.0 (`0.0.1`) — expect rough edges and breaking changes
between releases.

**Execution**

- Rust cells use a replay engine: the accumulated cell history is re-executed to
  rebuild session state, so notebooks with many cells or heavy dependencies get
  slower over time. `--changed-only` and `--since <ref>` re-run only what
  changed; an opt-in Evcxr backend (`experimental-evcxr` feature) keeps a live
  session but is experimental.
- Python, R, Julia, and C++ cells require those runtimes installed on the host
  (`mars notebook doctor` reports what is missing). SQL is in-process SQLite and
  needs nothing extra.
- `mars kernel serve --tcp` binds loopback only and has no authentication —
  remote kernel access is not supported yet (WebSocket transport is planned).

**Mars Lab**

- CSV datasets only; training reports stage-level progress, not per-epoch
  metrics; some task types still render raw-JSON charts rather than plots.

**Distribution**

- macOS desktop builds are unsigned and not notarized (right-click → Open, or
  `xattr -dr com.apple.quarantine`). Windows SmartScreen shows a similar
  first-run warning.
- Editor and browser extensions install from release assets (`.vsix`, `.zip`,
  `.xpi`, `.crx`) — store listings are not published yet.
- Desktop e2e automation covers Linux/Windows only; macOS relies on
  unit/integration tests.

---

## Contributing

Mars is a personal project, but it is built to be picked up. Good first
contributions:

- **Bug reports and docs fixes** —
  [Issues](https://github.com/hieudoanm/mars/issues)
- **Runtime/language integrations** — new `RuntimeBackend` implementations
- **Mars Lab** — algorithms, metrics, ONNX export improvements
- **Architecture discussions** —
  [Discussions](https://github.com/hieudoanm/mars/discussions) if enabled,
  otherwise Issues

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) first — it covers the
toolchain, workspace conventions, and the Rust coverage gate (80% lines and
functions).

---

## Support Mars

Mars is an independent open-source project developed in my spare time. If you
find it useful or would like to support its development, consider donating on
[Ko-fi](https://ko-fi.com/hieudoan) or [PayPal](https://paypal.me/hieudoanm).

My current funding goal is to obtain an **Apple Developer Program** membership
so I can improve the macOS distribution experience and explore wider
distribution options for Mars.

Contributions help cover development and distribution costs. Thank you for
supporting independent open-source software.

---

## License

[MIT](LICENSE) © hieudoan

<!-- Badge reference links -->

[badge-ci]:
  https://github.com/hieudoanm/mars/actions/workflows/ci.yaml/badge.svg?branch=master
[link-ci]:
  https://github.com/hieudoanm/mars/actions/workflows/ci.yaml?branch=master
[badge-license]: https://img.shields.io/badge/license-MIT-blue.svg
[link-license]: LICENSE
[badge-rust]: https://img.shields.io/badge/rust-1.85%2B-orange.svg
[link-rust]: https://github.com/hieudoanm/mars/blob/master/rust-toolchain.toml
[badge-desktop]: https://img.shields.io/badge/desktop-Tauri%202-24c8d8.svg
[link-desktop]:
  https://github.com/hieudoanm/mars/tree/master/packages/apps/cross/tauri
[badge-mcp]: https://img.shields.io/badge/MCP-supported-8b5cf6.svg
[link-mcp]: docs/02-platform/mcp.md
