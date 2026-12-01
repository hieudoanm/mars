# AlternativeTo — Mars listing copy

Ready-to-paste fields for <https://alternativeto.net>.

## Submission fields

| Field     | Value                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Name      | Project Mars                                                                                |
| URL       | <https://github.com/hieudoanm/mars>                                                         |
| Homepage  | <https://hieudoanm.github.io/mars/>                                                         |
| Platforms | Windows, macOS, Linux, Web (browser extension), CLI                                         |
| License   | Open Source — MIT                                                                           |
| Category  | Science and Education → Notebooks / Data Science / Development Tools                        |
| Tags      | jupyter, notebook, data-science, machine-learning, rust, python, mcp, reproducible-research |
| Pricing   | Free                                                                                        |

## Short description (listings card)

> Mars is a Jupyter Notebook alternative built in Rust: executable multi-language `.mars` notebooks (Rust, Python, R, Julia, C++, SQL), a headless CLI, desktop and editor extensions, and an ML studio that trains ONNX models from CSVs.

## Long description

Project Mars is an open-source alternative to Jupyter Notebook — not a frontend for it, but a native platform with its own versioned `.mars` notebook format, built in Rust.

**Mars Notebook** gives you:

- **Rust as a first-class kernel** — alongside Python, R, Julia, C++ and SQLite/SQL, all mixable in one document with persistent sessions per language.
- **A real file format** — `.mars` is versioned JSON with stable cell IDs, cell-aware diffs, and lossless Jupyter `.ipynb` import/export.
- **Rich outputs** — text, errors/tracebacks, sanitized HTML, images, tables, LaTeX, and Vega-Lite charts.
- **Everywhere** — headless `mars` CLI, Tauri desktop app, MCP server for AI assistants, and VS Code / Zed / JetBrains / Chrome / Firefox extensions.

**Mars Lab** is a machine-learning studio in the same repo: pick a CSV dataset, train one of 83 algorithms (classification, regression, clustering, anomaly detection, offline RL), and export a trained ONNX model.

## Alternative to

List **Jupyter Notebook** (and optionally **JupyterLab**) as the app Mars replaces. That's the positioning — same job, different foundation.

## Positioning notes

- Lead with "alternative to Jupyter Notebook" everywhere the form asks for it.
- The differentiators worth naming in comments: Rust as a first-class kernel (not a plugin afterthought), the versioned `.mars` format with clean git diffs, the fully headless CLI, and `.ipynb` interop for people with existing notebooks.
- Be honest about scope: widget protocols and comm messages are preserved on `.ipynb` round-trip but not executed.
