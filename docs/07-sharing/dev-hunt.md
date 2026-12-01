# Dev Hunt — Mars launch copy

Ready-to-paste fields for <https://devhunt.org> (or the current dev-focused launch platform).

## Listing fields

| Field       | Value                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Name        | Project Mars                                                                                                                 |
| Tagline     | The Rust-powered notebook: multi-language `.mars` files, a headless CLI, and an ML studio that trains ONNX models from CSVs. |
| Website     | <https://hieudoanm.github.io/mars/>                                                                                          |
| GitHub      | <https://github.com/hieudoanm/mars>                                                                                          |
| Topics      | rust, python, jupyter-alternative, data-science, machine-learning, cli, mcp, notebooks                                       |
| Launch date | TBD                                                                                                                          |

## Short description (card)

Mars is an open-source, Rust-built interactive computing platform — a Jupyter alternative with its own versioned `.mars` notebook format. Execute Rust, Python, R, Julia, C++ and SQL cells in one document, run notebooks fully headless from the CLI, and ship the same files to a desktop app, VS Code/Zed/JetBrains extensions, or AI assistants over MCP. Mars Lab adds a machine-learning studio: CSV in, trained ONNX model out, across 83 algorithms.

## Long description (launch post body)

**Why another notebook tool?** Because Jupyter is a Python ecosystem with a notebook UI bolted on. Mars inverts that: a Rust core, a real versioned file format, and languages as equal citizens.

What you get:

- **`.mars` notebooks** — stable cell IDs, cell-aware diffs, mixed-language cells (Rust + Python + SQL in one doc), persistent per-language sessions.
- **Rich output** — text, tracebacks, sanitized HTML, images, tables, LaTeX, Vega-Lite charts.
- **Headless-first CLI** — `mars notebook run analysis.mars` executes and writes results back; `--no-save --report` for CI checks. No server, no browser, no kernel juggling.
- **Every surface, one format** — Tauri desktop app, VS Code / Zed / JetBrains extensions, Chromium/Firefox extensions that render `.mars` notebooks on GitHub like nbviewer, and an MCP server so Claude/ChatGPT can read, run and create notebooks.
- **Jupyter interop** — lossless `.ipynb` import/export including widget and unknown MIME preservation.
- **Mars Lab** — ML studio: 83 algorithms (classification, regression, clustering, anomaly detection, offline RL), CSV → trained ONNX.

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
mars notebook new analysis.mars rust
mars notebook run analysis.mars
```

Built with Rust (native performance, single binary), Tauri 2, and a protocol-driven kernel architecture. MIT licensed.

## Features bullets (for the features section)

- Multi-language executable notebooks (Rust, Python, R, Julia, C++, SQL)
- Versioned `.mars` format with clean git diffs
- Headless CLI for CI and scripting
- Desktop app + VS Code/Zed/JetBrains/Browser extensions
- MCP server for AI assistant integration
- Lossless Jupyter `.ipynb` import/export
- Mars Lab: 83 ML algorithms, CSV → ONNX
- HTML / Markdown / slides / PDF export

## Target audience

Data scientists and engineers who:

- Want Jupyter's interactive workflow without the Python-only stack
- Need notebooks that diff cleanly in git and run in CI
- Work polyglot (Rust + Python + SQL in one analysis)
- Use AI assistants and want them to read/run notebooks via MCP
- Train small models locally and want ONNX export without a Python ML stack

## Launch-day checklist

- [ ] Submit listing 24–48h before launch
- [ ] Prepare 4–6 screenshots/GIFs: notebook with mixed-language cells, CLI run, Mars Lab training curve, GitHub-rendered `.mars`, MCP session
- [ ] First comment ready (see hacker-news.md for the technical version)
- [ ] Reply to every comment in the first 12 hours
- [ ] Cross-post to relevant subreddits (r/rust, r/datascience, r/MachineLearning) and relevant Discord/Slack communities
- [ ] Pin the GitHub release with install one-liner at the top of README
