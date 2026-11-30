# Project Mars Examples

This directory contains example notebooks demonstrating various features of the Project Mars notebook environment across multiple languages and use cases.

## Overview

Project Mars examples are organized into two main categories:

- **`mars/`** — Native `.mars` format examples for Project Mars
- **`jupyter/`** — Jupyter `.ipynb` notebooks for compatibility testing and import/export examples

## Project Mars Examples (`mars/`)

Native Project Mars notebook examples demonstrating multi-language support and various features.

### Structure

```text
mars/
├── rust/              # Rust notebook examples
│   ├── 02-machine-learning/
│   └── 03-plotting/
└── cpp/               # C++ notebook examples
    └── 02-machine-learning/
├── run.sh             # Script to run all examples
└── README.md          # This file
```

### Available Examples

| Example                                          | Language | Description                                                                                                                 |
| ------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `rust/02-machine-learning/machine-learning.mars` | Rust     | Machine learning workflow using Rust libraries (polars, ndarray, linfa) similar to Python's pandas, numpy, and scikit-learn |
| `rust/03-plotting/plotting.mars`                 | Rust     | Vector plotting with plotters, rendered as SVG image output like matplotlib in Jupyter                                      |
| `cpp/02-machine-learning/machine-learning.mars`  | C++      | C++ machine learning walkthrough with Eigen (not yet executable — no C++ backend)                                           |

Comprehensive language tours covering the basics of Rust, Python, R, Julia, and
C++ live in the blog posts under `packages/landing/mars/posts/languages/` —
each post is a runnable `.mars` notebook. |

### Running Project Mars Examples

#### Using the run script (recommended)

```bash
cd mars
./run.sh
```

This discovers every `.mars` notebook recursively, executes them in sorted order, and displays their outputs.

**Note:** The `cpp/` notebook is documentation only — Project Mars has no C++
runtime backend yet.

#### Running individually

```bash
cd mars
mars notebook run rust/02-machine-learning/machine-learning.mars --report
```

Or without the `--report` flag for default output.

#### Regenerating exports

After editing an example, regenerate its export:

```bash
cd mars
mars notebook export rust/02-machine-learning/machine-learning.mars md rust/02-machine-learning/machine-learning.md
```

### Requirements

- **Project Mars CLI** installed and available in PATH
- **Rust toolchain** (for Rust dependencies)
- **R + jsonlite** for R notebooks
- **Julia** for Julia notebooks
- **C++ compiler** (clang++ or g++) for C++ notebooks

To install the Project Mars CLI:

```bash
cd ../..
cargo install --path crates/mars-cli
```

Or use the installation script:

```bash
./scripts/install.sh --cli
```

### Language-Specific Requirements

#### Rust

- Rust 1.85 or later
- Cargo for dependency management

#### Python

- Python 3.8 or later
- Common packages: numpy, pandas, matplotlib (install via pip)

#### R

- R 4.0 or later
- jsonlite package: `install.packages("jsonlite")`

#### Julia

- Julia 1.6 or later
- Standard library packages

#### C++

- clang++ (preferred) or g++
- Conan or vcpkg for package management (optional)

## Jupyter Examples (`jupyter/`)

Jupyter `.ipynb` notebooks for testing Project Mars import/export compatibility and demonstrating how to migrate from Jupyter to Project Mars.

### Structure

```text
jupyter/
├── python/            # Python Jupyter notebooks
│   ├── notebook.ipynb
│   ├── Makefile
│   ├── pyproject.toml
│   └── README.md
└── rust/              # Rust Jupyter notebooks (evcxr)
    ├── notebook.ipynb
    ├── Makefile
    ├── pyproject.toml
    └── README.md
```

### Available Examples

| Example                 | Language | Description                                                            |
| ----------------------- | -------- | ---------------------------------------------------------------------- |
| `python/notebook.ipynb` | Python   | Data science workflow with pandas, numpy, matplotlib, and scikit-learn |
| `rust/notebook.ipynb`   | Rust     | Rust Jupyter notebook using evcxr kernel (experimental)                |

### Running Jupyter Examples

See individual README files in each directory:

- [Python Jupyter example](./jupyter/python/README.md)
- [Rust Jupyter example](./jupyter/rust/README.md)

### Importing to Project Mars

Convert Jupyter notebooks to Project Mars format:

```bash
mars notebook import jupyter/python/notebook.ipynb mars-python.mars
mars notebook run mars-python.mars
```

### Exporting from Project Mars

Convert Project Mars notebooks to Jupyter format:

```bash
mars notebook export mars/rust/02-machine-learning/machine-learning.mars ipynb notebook.ipynb
```

## Common Features Across Examples

### Notebook Format

All Project Mars examples use the `.mars` format with:

- Versioned JSON structure
- Stable cell IDs
- Execution counts and outputs
- Rich MIME bundle support
- Notebook metadata (language, dependencies)

### Runtime Features

Examples demonstrate:

- Persistent variable state across cells
- Rich output rendering (HTML, images, LaTeX, tables, charts)
- Dependency management (Cargo for Rust, pip for Python, etc.)
- Error handling and diagnostics
- Execution timeouts and cancellation

### Export Formats

Many examples include generated exports:

- **HTML** — Standalone HTML document with KaTeX math and Vega-Lite charts
- **Markdown** — Portable Markdown with code fences and data-URI images
- **PDF** — (R examples) PDF via graphics device capture

## Contributing Examples

When adding new examples:

1. Create a new directory under the appropriate language folder
2. Use descriptive names (e.g., `04-data-visualization`)
3. Include a `.mars` notebook file
4. Generate HTML and Markdown exports
5. Update the run script if needed
6. Update this README with the new example

Example structure:

```text
mars/rust/04-data-visualization/
├── data-visualization.mars
├── data-visualization.html
└── data-visualization.md
```

## Troubleshooting

### Project Mars CLI not found

```bash
# Install Project Mars CLI
cargo install --path crates/mars-cli

# Or add to PATH
export PATH="$HOME/.cargo/bin:$PATH"
```

### Runtime not found

```bash
# Check Rust
rustc --version

# Check Python
python3 --version

# Check R
Rscript --version

# Check Julia
julia --version

# Check C++
clang++ --version  # or g++ --version
```

### Dependency errors

For Rust notebooks, Project Mars will automatically resolve dependencies. For other languages, install required packages:

```bash
# Python
pip install numpy pandas matplotlib

# R
R -e "install.packages('jsonlite')"

# Julia
julia -e "using Pkg; Pkg.add('DataFrames')"
```

## Related Documentation

- [Project Mars CLI documentation](../docs/02-platform/cli.md)
- [Runtime documentation](../docs/02-platform/runtime.md)
- [Notebook format specification](../docs/01-foundations/notebook-format.md)
- [Landing site examples](../packages/landing/md/docs/01-foundations/getting-started.md)
- [Development documentation](../docs/05-development/development.md)

## Desktop Application

For the best interactive notebook experience, use the Project Mars desktop application:

```bash
cd ../packages/desktop
npm install
npm run tauri dev
```

The desktop app provides features not available in the CLI:

- Interactive cell editing with syntax highlighting
- Multi-notebook workspace
- File explorer
- Variable inspector
- Problems panel
- Checkpoints and diff
- Autosave
- LSP integration (rust-analyzer)
