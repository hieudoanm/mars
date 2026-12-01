# Product Hunt — Mars launch kit

Ready-to-paste content for <https://www.producthunt.com>.

## Listing fields

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Product name | Project Mars                                                                                                                 |
| Tagline      | The Rust-powered notebook: multi-language `.mars` files, a headless CLI, and an ML studio that trains ONNX models from CSVs. |
| Website      | <https://hieudoanm.github.io/mars/>                                                                                          |
| GitHub       | <https://github.com/hieudoanm/mars>                                                                                          |
| Launch date  | TBD                                                                                                                          |
| Topics       | Developer Tools, Data Science, Open Source, Productivity                                                                     |
| Pricing      | Free & Open Source (MIT)                                                                                                     |

## Description (product page)

Mars is an open-source, Rust-built interactive computing platform — a Jupyter alternative with its own versioned `.mars` notebook format.

Execute **Rust, Python, R, Julia, C++ and SQL** cells in a single document with persistent per-language sessions. Outputs include text, tracebacks, sanitized HTML, images, tables, LaTeX and Vega-Lite charts.

**Notebooks that behave like code:** `.mars` files have stable cell IDs and diff cleanly in git — and run fully headless via the `mars` CLI, so they can be CI artifacts. Export to HTML, Markdown, slides, PDF, or `.ipynb`.

**Everywhere you work:** Tauri desktop app, VS Code / Zed / JetBrains extensions, Chrome/Firefox extensions that render `.mars` notebooks on GitHub, and an MCP server that lets AI assistants read, run and create notebooks.

**Mars Lab:** a machine-learning studio in the same repo — pick a CSV, train one of 83 classical algorithms (classification, regression, clustering, anomaly detection, offline RL), export a trained ONNX model. No Python ML stack required.

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --all
```

## First comment (maker comment — post at launch)

```text
Hey Product Hunt! 👋

I built Mars because I was tired of notebooks that don't diff, can't run in CI, and assume Python is the only language that matters.

A few things that might resonate:

• `.mars` is a real versioned format — stable cell IDs, clean git diffs, mixed-language cells (Rust + Python + SQL in one doc)
• The CLI is fully headless — `mars notebook run` executes and writes results back, so notebooks can be build artifacts
• Lossless `.ipynb` import/export — Jupyter interop without Jupyter lock-in
• MCP server — AI assistants can literally execute your notebook cells
• Mars Lab — 83 ML algorithms, CSV → ONNX, zero Python ML deps

It's MIT, single binaries, built with Rust + Tauri 2. Young project, honest about gaps (widget protocols don't execute; macOS builds unsigned).

I'd love your feedback — what would make you switch from Jupyter/Observable?
```

## Gallery / media checklist

- [ ] Hero image: `.mars` notebook with mixed-language cells + rich outputs
- [ ] GIF 1: `mars notebook run` in terminal → results written back
- [ ] GIF 2: cell-aware diff view in desktop app
- [ ] Screenshot: Mars Lab training curve + ONNX export
- [ ] Screenshot: `.mars` notebook rendered on a GitHub blob page (browser ext)
- [ ] Screenshot: MCP session running a notebook cell
- [ ] Thumbnail: logo on brand background (assets/branding/png/logo.png)

## Pricing note

Free, MIT. No hosted tier planned — local-first is the point.

## Launch-day plan

- [ ] Submit 24–48h ahead; pick a Tue–Thu slot
- [ ] Schedule maker comment for 12:01 AM PST launch
- [ ] Reply to every comment in the first 6 hours
- [ ] Share to r/rust, r/datascience, r/MachineLearning, relevant newsletters (Console.dev, Rust Newsletter, TLDR)
- [ ] Pin install one-liner in README + docs before launch
- [ ] Prepare a short demo video (60–90s) as backup if PH supports video

## Common PH questions to prep

**"How is this different from JupyterLab?"**
JupyterLab is a Python-centric server UI around `.ipynb`. Mars is a Rust platform with its own versioned format, multi-language kernels (Rust is first-class, not a plugin afterthought), a headless CLI, and MCP integration. `.ipynb` is an import/export format, not the canonical one.

**"Can it run my existing notebooks?"**
`.ipynb` imports losslessly (cells, outputs, metadata, widget MIME). Code using Jupyter-only magics (`%`, `!`) won't run unchanged — the kernels are real language runtimes, not a compatibility shim.

**"Why should I care about the format?"**
`.ipynb` diffs are useless in code review. `.mars` keeps cell IDs stable so your notebook history is actually reviewable — and runnable in CI.
