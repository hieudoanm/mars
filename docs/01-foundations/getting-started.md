# Getting started

Project Mars has multiple surfaces: a desktop application, a command-line interface, and a VS Code extension. All of them use the same notebook format and execution core. Project Mars supports Rust, Python, and R runtimes.

## Install the CLI

Prebuilt binaries are on [GitHub Releases](https://github.com/hieudoanm/mars/releases/latest). Install the CLI with:

```bash
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
```

The script downloads the `mars` binary for your platform and installs it to `~/.local/bin`. Make sure that directory is on your `PATH`:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

To build from source instead, run the same script without `--release` (or `cargo install --path crates/mars-cli` from the repository root):

```bash
./scripts/install.sh --cli
```

```bash
export PATH="$HOME/.local/bin:$PATH"
```

You can also run the CLI directly from the workspace:

```bash
cargo run -p mars -- --help
```

## Create a notebook

```bash
mars notebook new analysis.mars
```

This creates a `.mars` file with one Markdown cell. Specify a language:

```bash
mars notebook new analysis.mars rust    # Rust (default)
mars notebook new analysis.mars python  # Python
mars notebook new analysis.mars r       # R
```

Open it in the desktop app, VS Code, or edit the JSON directly.

You can also scaffold a starter notebook with a built-in template:

```bash
mars notebook new my-notebook.mars --template ml
```

## Run a notebook

```bash
mars notebook run analysis.mars
```

By default, results are written back to the notebook. Use `--no-save` for a read-only check:

```bash
mars notebook run analysis.mars --no-save --report
```

Code cells execute in order and share bindings. A later cell can use a value defined earlier:

```rust
let numbers = vec![1, 2, 3, 4, 5];
let total: i32 = numbers.iter().sum();
total
```

## Multi-language execution

Notebooks can mix languages by setting `metadata.language` at the notebook or cell level:

```bash
# Create a Python notebook
mars notebook new analysis.mars python
# Create an R notebook
mars notebook new analysis.mars r
# Create a Julia notebook
mars notebook new analysis.mars julia
```

Each language runs in its own persistent session:

- **Python**: Supports `await`, matplotlib figure capture, and `_repr_*` display methods
- **R**: Supports plot capture and `.GlobalEnv` binding persistence
- **Julia**: Supports MIME bundle output, interactive `readline()`, and Julia plotting libraries

## Export a notebook

```bash
mars notebook export analysis.mars html analysis.html
mars notebook export analysis.mars md analysis.md
mars notebook export analysis.mars ipynb analysis.ipynb
```

Markdown export preserves Markdown cells, fences Rust code, and converts tables, LaTeX, images, and offline charts into portable Markdown.

When the output path is omitted, Project Mars derives one from the input file name:

```bash
mars notebook export analysis.mars html   # Creates analysis.html
mars notebook export analysis.mars md     # Creates analysis.md
mars notebook export analysis.mars ipynb   # Creates analysis.ipynb
```

## Install the desktop app and VS Code extension

```bash
./scripts/install.sh --desktop
./scripts/install.sh --cli --vscode
```

The VS Code extension executes cells through the `mars` CLI, so keep the CLI installed unless it is already available on `PATH`.

## Desktop application

The desktop app provides the full notebook experience:

- Multi-notebook workspace with tabs
- File explorer with Rust project file support
- CodeMirror 6 editor with rust-analyzer LSP integration
- Variable inspector, problems panel, and table of contents
- Checkpoints with diff view
- Rich output rendering (HTML, LaTeX, images, charts, tables)
- Jupyter-style keyboard shortcuts and command mode
- Runtime helpers (`mars_table`, `mars_csv`, `mars_display_*`) with autocomplete

Launch the desktop app:

```bash
cd packages/apps/desktop/tauri
npm run tauri dev
```

Or from the workspace:

```bash
pnpm --filter @mars/desktop dev
```

## Explore example projects

The blog publishes fully executed `.mars` notebooks — real projects you can read, run, and export. Every post embeds its recorded outputs, so you can see the results without installing anything. Series overviews: [10 Machine Learning Projects](https://hieudoanm.github.io/mars/blog/machine-learning-projects/) and [10 Data Science Projects](https://hieudoanm.github.io/mars/blog/data-science-projects/).

### Machine learning projects

- [Iris Classification](https://hieudoanm.github.io/mars/blog/machine-learning-project-iris-classification/)
- [k-NN Digit Classification](https://hieudoanm.github.io/mars/blog/machine-learning-project-knn-digit-classification/)
- [MNIST Digit Recognition](https://hieudoanm.github.io/mars/blog/machine-learning-project-mnist-digit-recognition/)
- [Spam Classifier](https://hieudoanm.github.io/mars/blog/machine-learning-project-spam-classifier/)
- [Sentiment Analysis](https://hieudoanm.github.io/mars/blog/machine-learning-project-sentiment-analysis/)
- [House Price Prediction](https://hieudoanm.github.io/mars/blog/machine-learning-project-house-price-prediction/)
- [Customer Churn Prediction](https://hieudoanm.github.io/mars/blog/machine-learning-project-customer-churn-prediction/)
- [Credit Card Fraud Detection](https://hieudoanm.github.io/mars/blog/machine-learning-project-credit-card-fraud-detection/)
- [Movie Recommendation](https://hieudoanm.github.io/mars/blog/machine-learning-project-movie-recommendation/)
- [Demand Forecasting](https://hieudoanm.github.io/mars/blog/machine-learning-project-demand-forecasting/)

### Data science projects

- [Descriptive Statistics Dashboard](https://hieudoanm.github.io/mars/blog/data-science-project-descriptive-statistics/)
- [Data Cleaning Pipeline](https://hieudoanm.github.io/mars/blog/data-science-project-data-cleaning/)
- [EDA & Correlation Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-eda-correlations/)
- [Time Series Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-time-series-analysis/)
- [RFM Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-rfm-analysis/)
- [A/B Test Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-ab-test-analysis/)
- [Anomaly Detection](https://hieudoanm.github.io/mars/blog/data-science-project-anomaly-detection/)
- [Web Analytics Funnel](https://hieudoanm.github.io/mars/blog/data-science-project-web-analytics-funnel/)
- [Stock Returns Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-stock-returns-analysis/)
- [Network Analysis](https://hieudoanm.github.io/mars/blog/data-science-project-network-analysis/)

Language tours covering the basics of Rust, Python, R, Julia, and C++ live in the blog posts under [`packages/landing/mars/posts/languages/`](https://github.com/hieudoanm/mars/tree/main/packages/landing/mars/posts/languages) — each post is a runnable `.mars` notebook.

## Runtime helpers

Project Mars injects helper functions into Rust cells for rich output:

- `mars_table(&[columns], &[vec![rows]])` — Render a table
- `mars_csv(r#"csv"#)` — Parse CSV and render as a table
- `mars_display_html(&str)` — Render HTML (sanitized)
- `mars_display_latex(&str)` — Render LaTeX equations
- `mars_display_image(mime, &[u8])` — Render an image
- `mars_chart(spec_json)` — Render a Vega-Lite chart
- `mars_display_markdown(&str)` — Render Markdown
- `mars_display_mime(mime, data)` — Render arbitrary MIME bundles

These helpers appear in code-cell autocomplete with snippet placeholders.
