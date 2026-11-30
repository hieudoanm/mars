# Project Mars Examples

This directory contains example Project Mars notebooks demonstrating various features of the Project Mars notebook environment.

## Examples

Each example lives in its own directory alongside generated exports.

| File                                             | Language | Description                                                                                                                 |
| ------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| `rust/02-machine-learning/machine-learning.mars` | Rust     | Machine learning workflow using Rust libraries (polars, ndarray, linfa) similar to Python's pandas, numpy, and scikit-learn |
| `rust/03-plotting/plotting.mars`                 | Rust     | Vector plotting with plotters, rendered as an SVG image output like matplotlib in Jupyter                                   |
| `cpp/02-machine-learning/machine-learning.mars`  | C++      | C++ machine learning walkthrough with Eigen — **not yet executable** (no C++ runtime backend)                               |

Language tours covering the basics of Rust, Python, R, Julia, and C++ live in
the blog posts under `packages/landing/mars/posts/languages/` — each post is a
runnable `.mars` notebook.

## Running the Examples

### Using the run script (recommended)

```bash
./run.sh
```

This discovers every `.mars` notebook recursively, executes them in sorted
order, and displays their outputs.

### Running individually

```bash
mars notebook run rust/02-machine-learning/machine-learning.mars --report
```

Or without the `--report` flag for default output.

Regenerate an example's Markdown export after editing it:

```bash
mars notebook export rust/02-machine-learning/machine-learning.mars md rust/02-machine-learning/machine-learning.md
```

## Requirements

- [Project Mars CLI](../../crates/mars-cli) installed and available in PATH
- Rust toolchain (for dependencies)
- The `cpp/` notebook is documentation only — Project Mars has no C++ runtime yet

To install the Project Mars CLI:

```bash
cd ../..
./scripts/install.sh --cli
```

Alternatively, install it directly with Cargo:

```bash
cargo install --path crates/mars-cli
```

## Notes

- The `rust/02-machine-learning` example shows a machine learning workflow using Rust ecosystem libraries (polars, ndarray, linfa) equivalent to Python libraries (pandas, numpy, scikit-learn, matplotlib)
- Some examples use only the standard library, while others demonstrate patterns for using external dependencies
