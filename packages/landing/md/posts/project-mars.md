---
title: 'Project Mars: Machine Learning in Rust'
description: 'Project Mars is a Jupyter notebook alternative built specifically for Rust, plus an ML studio. This post is itself a .mars notebook.'
author: 'Project Mars Team'
date: '2026-12-01'
order: 9
tags: ['mars', 'notebooks', 'jupyter', 'rust', 'evcxr', 'machine-learning', 'data-science']
---

# Project Mars: Machine Learning in Rust

Project Mars is a Jupyter notebook alternative built specifically for Rust, plus an ML studio. This post is itself a `.mars` notebook — markdown cells and Rust cells in one versioned JSON document with stable cell IDs, so `git diff` shows real changes instead of `.ipynb` noise.

- **What it is:** executable notebooks + ML studio, Rust-first
- **Why it exists:** Jupyter + evcxr has fundamental design mismatches with Rust
- **What you get:** single binary, deterministic replay, typed protocol, headless CLI

## The evcxr problem

evcxr is a solid Rust kernel for Jupyter. It works — you can write Rust in a notebook cell, add crates with `:dep`, and see results inline. But after using it seriously for real ML work, I kept hitting walls that aren't bugs — they're design mismatches between Rust's execution model and Jupyter's assumptions.

### Can't interrupt the kernel

- Jupyter's stop button does nothing with evcxr — Rust threads can't be safely killed
- No `pthread_cancel` equivalent that won't risk undefined behavior
- One `loop {}` or blocking call bricks your session
- Only recovery: restart kernel → lose every variable, import, intermediate result
- Root cause: Rust's ownership model prevents safe mid-execution thread termination

### Compile time per cell

- Every new type, function, or dependency triggers `rustc`
- `:dep rand = "0.8"` means downloading + compiling rand + all transitive deps
- No precompiled cache — large crates take minutes
- Compare: `import numpy` in Python is instant (precompiled `.so`)
- First Rust cell in a fresh session feels like waiting for a build

### Plotting is awkward

- Python has matplotlib-inline — renders plots directly in notebook output
- Rust has no equivalent
- plotters → SVG → HTML output works but is buggy (wrong MIME type, blank renders)
- No first-class plotting story for Rust in Jupyter

### No debugger

- JupyterLab has built-in debugger for Python (`pdb`, `ipdb`)
- evcxr has nothing equivalent
- Back to `println!` debugging or dropping into a separate IDE
- Notebook becomes write-and-pray for anything non-trivial

### Ownership breaks notebook flow

- Notebook mental model: variables persist across cells
- Rust ownership: moving `x` in cell 5 makes it unavailable in cell 6
- Must clone or borrow explicitly — breaks "state lives in the notebook"
- Fundamental tension: borrow checker vs. cell-as-scope model

### Async is fragile

- evcxr auto-starts Tokio runtime for `await`
- Stuck on pre-1.0 tokio due to rustc dynamic library changes
- Modern async Rust is out of luck
- `?` operator works but error handling across cells is clunky

**Root cause:** Jupyter was designed for interpreted, dynamically-typed languages with GC and runtime introspection. Rust is compiled, statically-typed, memory-safe without GC. The impedance mismatch is real — no amount of patching evcxr can fully resolve it.

> **Deeper dive:** See [evcxr_jupyter: Rust Kernel for Interactive Computing](/blog/notebook-kernel-evcxr-jupyter) for a technical comparison of evcxr vs. Mars's native runtime.

## What I built

Project Mars is two products in one repo, designed from the ground up for Rust (and other compiled languages) rather than retrofitting Rust into a Python-centric tool.

### Mars Notebook

- **Format:** `.mars` is versioned JSON with stable cell IDs (UUIDs that survive reordering)
  - `git diff` shows "cell-abc123 changed" not "line 47 in escaped JSON"
  - Review notebook changes in PRs like code
- **Languages:** Rust first-class + Python, R, Julia, C++, SQLite/SQL — all mixable in one document
  - Each language runs in isolated child process behind `RuntimeBackend` trait
  - Rust uses deterministic replay engine (recompile + re-execute for identical results)
  - evcxr available as opt-in alternative for interactive Rust
- **Execution:** `mars-kernel` owns sessions, `mars-protocol` defines typed messages, `mars-renderer` outputs HTML/Markdown/slides/PDF/`.ipynb`
- **Editing:** `mars-lsp` provides rust-analyzer diagnostics, hover, completion, quick fixes in Tauri 2 desktop app
- **CLI:** `mars notebook …` works fully headless — create, run, inspect, diff, export
  - Notebooks as CI artifacts: `mars notebook run analysis.mars` in GitHub Actions
- **AI integration:** `mars-mcp` exposes notebook operations over MCP — assistants can read/run/create notebooks

> **Format details:** See [Notebook Format](/docs/notebook-format) for the `.mars` specification.

### Mars Lab

ML studio that turns CSV datasets into trained ONNX models:

1. **CSV upload** — Mars profiles columns (types, missing values, distributions)
2. **Column mapping** — designate target, features, categorical vs. numeric
3. **Algorithm selection** — 83 classical algorithms across six task types:
   - Classification, regression, semi-supervised learning
   - Clustering, anomaly detection, offline reinforcement learning
4. **Training** — Mars trains the model and tracks metrics/charts
5. **ONNX export** — export for deployment anywhere ONNX runs

- **Storage:** SQLite (sqlx, WAL) for datasets, jobs, metrics, artefacts
- **Surfaces:** `mars lab …` CLI + Lab view in desktop app
- **Scope:** deliberately classical — no deep learning (PyTorch/TensorFlow already exist)
- **Why:** fast, local, auditable studio for tabular ML — in Rust

> **Lab docs:** See [Mars Lab Overview](/docs/lab-overview) and [Lab Algorithms](/docs/lab-algorithms) for the full algorithm catalogue.

## A Rust cell in Mars

Here's what a Rust cell looks like in a Mars notebook. The `// :dep` directive pulls in crates from crates.io, and the cell runs on Mars's replay runtime — each cell is compiled with `rustc` against the notebook's declared dependencies, and the `Cargo.lock` snapshot keeps reruns reproducible.

```rust
// :dep ndarray = "0.16"
// :dep serde_json = "1"

use ndarray::Array2;
use serde_json::json;

// ndarray is the Rust counterpart of NumPy's ndarray.
let a = Array2::from_shape_vec((2, 2), vec![1.0, 2.0, 3.0, 4.0]).unwrap();
let product = a.dot(&a);

println!("{product:?}");

// Structured data stays type-checked end to end — no dynamic surprises.
let payload = json!({ "mean_sepal_length": 5.84, "samples": 150 });
println!("{}", payload["mean_sepal_length"]);
```

Output:

```
[[7.0, 10.0],
 [15.0, 22.0]], shape=[2, 2], strides=[2, 1], layout=Cc (0x5), const ndim=2
5.84
```

> **Runtime details:** See [Rust Runtime](/docs/runtime-rust) for how Mars executes Rust cells.

## What Rust gave me over Python

Building this taught me where Rust actually shines in ML work. These aren't theoretical — I hit them daily while building Mars.

### Shipping: one binary, no Python env, no CUDA toolkit

- Python ML needs: interpreter + virtualenv + pip deps + CUDA toolkit + GPU drivers
- Mars ships as single static-ish binary — download, run, works
- No `pip install`, no `conda create`, no "works on my machine"
- `mars lab train --dataset iris.csv` works on macOS, Linux, Windows out of the box

### Determinism: cells re-execute to identical results

- Python REPL: state accumulates unpredictably across cells
- Mars replay engine: serializes cell state, re-executes deterministically
- `Cargo.lock` pins exact dependency versions — byte-identical output
- `mars notebook run analysis.mars` in CI gives same result every time

### Type safety: compile errors, not runtime bugs

- `mars-protocol` defines typed messages — malformed request = compile error, not panic
- Rust type system catches ownership violations, null derefs, data races at compile time
- Python: `df['col']` and hope it exists
- Rust: type system tells you at compile time if the field exists

### Performance: native compilation, no GC

- Rust compiles to native machine code — no garbage collector
- `ndarray` = NumPy counterpart, `linfa` = scikit-learn equivalent — no interpreter overhead
- 1M-row CSV processing: milliseconds in Rust vs. seconds in Python

### Concurrency: true parallelism

- Python GIL: no real threading without multiprocessing hacks
- Rust fearless concurrency: type system guarantees no data races
- Mars runs cells in parallel; `std::thread`/`tokio` work without fighting the runtime

### Memory safety: no segfaults from safe code

- Ownership model prevents use-after-free, double-free, dangling pointers at compile time
- Shared notebooks: fewer crashes, more trust
- Safe Rust can't introduce memory bugs — compiler won't let you

## What Python still does better

Honesty matters. Rust isn't a panacea — Python still wins in areas that matter for ML work.

### Iteration speed: REPL loop is instant

- Python: type a line, see result, tweak, repeat — no compile step
- Mars mitigates with replay engine + evcxr backend, but still not as instant
- Prototyping: Python's "type and see" beats Rust's "write, compile, run"

### Ecosystem: mature autograd, pandas-polish, interactive debugging

- **Autograd:** PyTorch's autograd is battle-tested; Rust has `dfdx`/`burn` (young)
- **Data wrangling:** pandas has 15+ years of edge-case handling; `polars` is fast but younger
- **Interactive debugging:** IPython debugger + rich display + widgets; Rust = `println!` + debugger
- **Visualization:** matplotlib/plotly/seaborn ecosystem is enormous; Rust has `plotters`/`charming`

### Research: dynamic typing lets you prototype fast

- Python: `df['new_col'] = df['a'] + df['b']` — no type declarations needed
- Pivot mid-notebook, try different approaches, annotate types later
- Rust: commit to types upfront — great for shipping, friction for exploration

### The Jupyter ecosystem itself

- Jupyter = ecosystem: nbconvert, papermill, Voilà, Binder, JupyterLab extensions, thousands of kernels
- Mars is building its own ecosystem — still young
- Need a specific Jupyter extension? Python's ecosystem has it

### When Python is the right choice

- **Open-ended research** — exploring new ideas, trying multiple approaches
- **Deep learning** — PyTorch/TensorFlow have no Rust equivalent
- **Data analysis with messy data** — pandas handles edge cases Rust libraries don't
- **Teaching** — Python's simplicity makes it better for beginners
- **Quick prototypes** — when you need results fast, not a polished tool

Mars isn't trying to replace Python. It's for people who want to ship tools — notebooks, studios, pipelines — in a language that's fast, safe, and reproducible.

> **Compare directly:** See [Jupyter vs Project Mars](/blog/data-science-library-jupyter-vs-mars) and [Notebook Platforms Compared](/blog/notebooks) for detailed comparisons.

## Mars Lab: CSV to ONNX in one studio

Mars Lab turns a CSV file into a trained ONNX model without leaving the notebook:

- Pick a dataset → choose from 83 classical algorithms → train → inspect metrics → export ONNX
- 83 algorithms across six task types: classification, regression, semi-supervised learning, clustering, anomaly detection, offline RL
- CLI works headless — notebooks as CI artifacts

```rust
// Mars Lab pipeline: CSV → profile → map columns → train → metrics → ONNX
// mars lab train --dataset iris.csv --algorithm knn --output iris.onnx
```

> **Try a project:** See [Iris Classification](/blog/machine-learning-project-iris-classification) for a hands-on Mars Lab tutorial.

## Everywhere it runs

- **Headless `mars` CLI** — `mars notebook run` executes and writes results back; notebooks as CI artifacts
- **Tauri 2 desktop app** — Notebook + Lab views, VS Code/Zed/JetBrains extensions
- **Chrome/Firefox extensions** — render `.mars` files on GitHub like nbviewer
- **MCP server** — assistants can read/run/create notebooks over stdio

> **Docs:** See [Getting Started](/docs/getting-started), [CLI Reference](/docs/cli), and [MCP Integration](/docs/mcp).

## Try it

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
mars notebook new hello.mars rust
mars notebook run hello.mars
```

- **GitHub:** <https://github.com/hieudoanm/mars>
- **Website:** <https://hieudoanm.github.io/mars/>

I'd genuinely love feedback, especially from people who live in notebooks daily. Happy to answer questions about the format, the kernel protocol, or anything else.

## Why not just use Jupyter + evcxr?

- If Jupyter+evcxr works for you, keep it
- Mars is for people who hit the same walls: Python-centric UX, `.ipynb` diff noise, no headless story, Rust feeling like an add-on
- `.ipynb` imports losslessly if you want to bring notebooks over

The goal isn't to replace Jupyter — it's to give Rust a notebook platform designed for Rust from the start, not retrofitted into a Python-centric tool.

> **Continue reading:**
>
> - [Why Project Mars?](/blog/notebook-mars) — the original "why we built this" post
> - [evcxr_jupyter vs Mars Runtime](/blog/notebook-kernel-evcxr-jupyter) — technical kernel comparison
> - [Notebook Platforms Compared](/blog/notebooks) — Jupyter, Deepnote, Observable, Hex, Mars
> - [Rust in Data Science](/blog/language-rust) — why Rust for ML work
> - [Series index](/blog/series) — all blog series and posts
