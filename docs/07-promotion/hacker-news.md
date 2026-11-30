# Hacker News — Show HN post

Ready-to-paste submission for <https://news.ycombinator.com/submit>. HN rewards technical honesty and terse writing — keep comments short.

## Submission

**Title** (pick one):

```text
Show HN: Mars – a notebook where Rust is a first-class kernel, not a plugin
```

```text
Show HN: I got tired of evcxr-in-Jupyter and built a Rust-native notebook platform
```

**URL:** <https://github.com/hieudoanm/mars> (alternative: <https://hieudoanm.github.io/mars/> for the landing page)

## First comment (post this immediately after submitting)

```text
Hi HN — the short version: I wanted to actually *use* Rust for machine learning, not just read about it, and I wanted to share what I built without making anyone install a Python stack first. Jupyter + evcxr got me partway there, but it always felt like Rust was a guest in someone else's house. So I built Project Mars — a notebook platform where Rust is a first-class kernel.

The story, briefly: I've been wanting to try Rust in ML seriously for a while. The obvious path was Jupyter with the evcxr kernel — and it works, it's just... off. You install JupyterLab, install Python, install evcxr, configure the kernel spec, and then your "Rust notebook" still lives inside a tool designed around a different ecosystem, with an `.ipynb` format built for Python's output model. Every session I kept thinking: why is Rust the thing being accommodated, instead of the thing the tool is built around?

So I built my own. Two products in one repo:

Mars Notebook: executable notebooks in a native, versioned `.mars` format (JSON with stable cell IDs, so `git diff` actually shows cell changes). Rust is a first-class citizen alongside Python, R, Julia, C++, and SQLite/SQL — all mixable in one document, each with persistent session bindings. Rust runs on evcxr plus a replay backend that re-executes cells deterministically.

Outputs follow Jupyter MIME conventions — text, tracebacks, sanitized HTML, images (SVG preferred), tables, LaTeX, Vega-Lite — and notebooks export to HTML, Markdown, slides, PDF, and lossless `.ipynb` (widget MIME bundles round-trip; protocols aren't executed).

Surfaces: a fully headless `mars` CLI (`mars notebook run` executes and writes results back — notebooks as CI artifacts), a Tauri 2 desktop app, VS Code/Zed/JetBrains extensions, Chrome/Firefox extensions that render `.mars` files on GitHub blob pages like nbviewer, and an MCP server so assistants can read/run/create notebooks.

Mars Lab: a machine-learning studio — pick a CSV, train one of 83 classical algorithms (classification, regression, clustering, anomaly detection, offline RL), export a trained ONNX model. Rust all the way down, no Python ML stack required.

It's MIT, open source, single binaries — and I'd genuinely love feedback from people who live in notebooks daily.

Try it in about a minute:

\`\`\`sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
mars notebook new hello.mars rust
mars notebook run hello.mars
\`\`\`

Happy to answer questions about the format, the kernel protocol, or anything else.
```

## Likely questions & suggested answers

**"How is this different from Jupyter?"**
Native `.mars` format with stable cell IDs and clean diffs; Rust as a first-class kernel; fully headless CLI; `.ipynb` is an import/export target, not the canonical format. It's not a Jupyter frontend — the runtime, format, and UI are all ours.

**"Why write a notebook tool in Rust?"**
Single static-ish binary, predictable performance for the Rust kernel path, and a clean fit for the replay-based execution model (serialize cell state, re-execute deterministically). The protocol layer is language-agnostic, so Python/R/Julia kernels slot in as drivers.

**"I use evcxr/Jupyter today — why switch?"**
If Jupyter+evcxr works for you, keep it — Mars is for people who hit the same walls I did: Python-centric UX, `.ipynb` diff noise, no headless story, and Rust feeling like an add-on. `.ipynb` imports losslessly if you want to bring notebooks over.

**"Does it run my existing notebooks?"**
`.ipynb` import/export is lossless at the document level — cells, outputs, metadata, widget MIME bundles all survive. Execution happens through our kernels, so code that depends on Jupyter-only magics (`%matplotlib inline`, `!shell`) won't run unchanged.

**"What's the MCP server do?"**
Exposes notebook read/run/edit operations as MCP tools over stdio, so an assistant can open a `.mars` file, execute cells, and iterate — notebook as a tool surface, not just a document.

**"Why 83 ML algorithms and not deep learning?"**
Deliberate scope: classical, deterministic, auditable models with ONNX export. Deep learning frameworks already exist; the gap was a fast local studio for tabular ML — and a way to do it in Rust.

**"Maturity?"**
Young project, MIT, honest about gaps: widget protocols aren't executed, macOS desktop builds are unsigned, kernel protocol still evolving. CLI and format are the most stable surfaces today.

## Posting notes

Per the official [Show HN guidelines](https://news.ycombinator.com/showhn.html) and [dang's tips](https://news.ycombinator.com/item?id=22336638):

- **Write the post yourself, by hand.** Do not paste LLM-generated text — not even lightly edited. The HN community detects it and it generates real backlash. Use the draft above as an outline, then rewrite in your own words.
- **Make it trivially tryable.** The install one-liner + `mars notebook new/run` is in the first comment for a reason — no signup, no email, no waiting. Keep it that way.
- **Post Tue–Thu mornings US time** for best visibility.
- **Personal account, not a brand.** Post from a human username, not `mars` or a company name. Put an email in your profile so the mods can reach you.
- **No booster comments.** Don't ask friends to upvote or comment — HN detects it and it backfires. If a fan has something real to say, that's fine; promotional comments are not.
- **Link prior threads.** If Mars (or a related project of yours) has appeared on HN before, link those threads in the first comment — readers like the context.
- Have the demo GIF/recording ready to link if someone asks for a visual.
- If it gets traction, a follow-up "What I learned building a notebook format" post tends to perform well on HN.
