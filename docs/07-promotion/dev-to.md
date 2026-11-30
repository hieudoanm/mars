# dev.to — Mars article

Ready-to-publish dev.to post. Paste the body below the frontmatter into the editor. Set `published: true` when ready (or schedule).

## Frontmatter

```yaml
---
title: 'I wanted to use Rust for machine learning, so I built a notebook where Rust is a first-class kernel'
published: false
primary_tag: rust
secondary_tags: machinelearning, webdev, productivity, showdev
tags: rust, machinelearning, jupyter, showdev, opensource
canonical_url: https://dev.to/hieudoanm/i-wanted-to-use-rust-for-machine-learning-so-i-built-a-notebook-where-rust-is-a-first-class-kernel-PLACEHOLDER
cover_image: https://hieudoanm.github.io/mars/og.png
---
```

## Body

I've wanted to get serious about Rust in machine learning for a while. Not reading papers about it — actually writing the code, running experiments, sharing what I find. The obvious path was Jupyter with the evcxr kernel, and honestly it works. You install JupyterLab, install evcxr, configure the kernel spec, and you're running Rust cells.

But every session I kept noticing the same thing: Rust was a guest in the tool, not the reason the tool exists. The notebook format was designed around Python's output model. The UX assumed you'd think in Python first. And sharing a "Rust notebook" still meant sharing an `.ipynb` blob inside a Python-centric ecosystem.

So I built my own. **Project Mars** is an open-source, Rust-powered interactive computing platform — a notebook where Rust is a first-class kernel, plus a machine-learning studio that turns CSVs into trained ONNX models.

### Rust first, other languages welcome

A `.mars` notebook is versioned JSON with stable cell IDs. Languages are equal citizens — you can mix them freely in one document:

```rust
// Rust cell — native speed, no Python tax
let primes: Vec<u64> = (2..200).filter(|n| is_prime(*n)).collect();
primes.len()
```

```python
# Python cell — same session document, persistent bindings
import matplotlib.pyplot as plt
plt.hist(primes, bins=20)
plt.show()
```

```sql
-- SQL cell — in-process SQLite
SELECT COUNT(*) AS n FROM primes;
```

Supported today: **Rust** (evcxr + a replay backend that re-executes cells deterministically), **Python** (persistent driver), **R**, **Julia**, **C++**, and **SQL**. Each language keeps its own session bindings — no cross-language type marshalling gymnastics.

### Built for sharing

One of my original goals was making ML work _shareable_. Two things make `.mars` different here:

**Git-friendly diffs.** `.ipynb` files are output blobs — every run rewrites the JSON and your diffs are useless. `.mars` keeps cell IDs stable and stores outputs in a structured way, so `git diff` shows you _which cell changed and what it now returns_. Notebooks finally behave like source code.

**Renders on GitHub.** A browser extension renders `.mars` notebooks on GitHub blob pages like nbviewer does for `.ipynb` — paste a link, anyone can read the notebook with outputs, no install required.

And when you need interop: `.ipynb` import/export is lossless — cells, outputs, metadata, widget MIME bundles — verified by compatibility fixtures against format-4 notebooks. Bring your existing notebooks; leave with whichever format you prefer.

### Headless-first: notebooks in CI

The `mars` CLI is fully headless — one static binary, no server, no browser:

```bash
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli

mars notebook new analysis.mars rust
mars notebook run analysis.mars          # execute, write results back
mars notebook run analysis.mars --no-save --report   # CI check mode
```

That means a notebook can be a build artifact: run it in GitHub Actions, fail the build if a cell errors, and publish the rendered HTML as documentation.

### Rich output, no iframe hacks

Cells render text, tracebacks, sanitized HTML, images (SVG preferred, PNG/JPEG fallback), tables, LaTeX, and Vega-Lite charts — following the Jupyter MIME conventions so ecosystems like `matplotlib` and `plotly` work without custom plumbing.

### Every surface, one core

The same document and runtime power:

| Surface                   | What it is                                             |
| ------------------------- | ------------------------------------------------------ |
| `mars` CLI                | Headless execution, conversion, export                 |
| Desktop app               | Tauri 2 native app (Win/macOS/Linux)                   |
| VS Code / Zed / JetBrains | Editor extensions                                      |
| Chrome / Firefox          | Extensions that render `.mars` on GitHub like nbviewer |
| MCP server                | Lets Claude/ChatGPT read, run and create notebooks     |

That last one is quietly the most interesting: point your AI assistant at Mars over MCP and it can execute your notebook cells as tools — an actual agentic compute loop, not just "here's a file, good luck."

### Mars Lab: ML in Rust, end to end

Mars Lab is a studio that turns CSV datasets into trained ONNX models — the part of the project that scratches my original itch. Pick a dataset, choose one of **83 algorithms** — classification, regression, clustering, anomaly detection, offline reinforcement learning — train, inspect the metrics, and export a portable `.onnx` artifact you can serve anywhere.

It's deliberately classical ML (no deep-learning framework dependency), which keeps it fast, deterministic, and easy to audit — and it means the whole path from CSV to model stays in Rust.

### Export everything

From the same notebook: **HTML** (shareable report), **Markdown**, **slides**, **PDF**, and `.ipynb` for Jupyter escape hatches.

### Try it

```bash
# One-liner install (CLI + all extensions)
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --all

# Or just the CLI
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
```

Then:

```bash
mars notebook new hello.mars rust   # or python, r, julia, cpp, sql
mars notebook run hello.mars
```

Project site: <https://hieudoanm.github.io/mars/>
Source: <https://github.com/hieudoanm/mars> (MIT)

### Honest limitations

- macOS desktop builds are unsigned (Gatekeeper workaround documented)
- Jupyter widget _protocols_ aren't executed — widget MIME data round-trips losslessly but stays inert
- Mars Lab is classical ML — no PyTorch/TensorFlow-style deep nets (yet)
- It's a young project; the kernel protocol is still evolving toward a more formal architecture

If any of that sounds like your problem too, I'd love feedback — issues and PRs welcome. What would _you_ want a notebook tool to do that doesn't exist yet?

---

_Project Mars is MIT-licensed open source. Built with Rust, Tauri 2, and a protocol-driven kernel architecture._
