# Products — Mars

## Products

Project Mars is an umbrella project with two products:

- **Mars Notebook** — a Jupyter Notebook alternative: an interactive environment
  combining executable cells, Markdown, mathematics, tables, charts, and rich output in a native `.mars` document, with `.ipynb` import/export.
- **Mars Lab** — _Machine Learning in Rust_: a studio that turns CSV datasets
  into trained ONNX models (83 algorithms across six task types).

## Mars Notebook

- **Native format:** `.mars` — versioned JSON document (cells, metadata, outputs).
- **Languages:** Rust (primary, replay + opt-in Evcxr backends), Python, R, Julia,
  C++, and SQL — all behind the `RuntimeBackend` trait, each running in an isolated child process (SQL is in-process SQLite).
- **Execution:** `mars-kernel` owns sessions and dispatches cells to language
  runtimes; `mars-protocol` defines the typed messages; `mars-renderer` turns outputs into HTML, Markdown, slides, and `.ipynb`.
- **Editing:** `mars-lsp` provides rust-analyzer diagnostics, hover, completion,
  and quick fixes inside the desktop editor (Tauri 2 + React + TypeScript).
- **CLI:** `mars notebook …` works fully headless — create, run, inspect, diff,
  export — plus `mars kernel serve` for external clients.
- **AI integration:** `mars-mcp` exposes notebook operations over the Model
  Context Protocol; VS Code, Zed, and JetBrains extensions round out the ecosystem.

## Mars Lab

- **Pipeline:** CSV upload → profiling → column mapping → algorithm selection →
  training → metrics/charts → ONNX export.
- **Catalogue:** 83 algorithms across classification, regression, semi-supervised
  learning, clustering, anomaly detection, and offline reinforcement learning.
- **Storage:** SQLite (sqlx, WAL) for datasets, jobs, metrics, and artefacts;
  dataset files under `.mars-lab-data/`.
- **Surfaces:** `mars lab …` CLI and the Lab view inside the desktop app
  (Welcome / Lab / Notebook product routing via React Router).
