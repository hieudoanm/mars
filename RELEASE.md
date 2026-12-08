# Project Mars (latest)

Mars is an independent, Rust-powered interactive computing platform — **not a Jupyter frontend**. It ships two products from one repository:

- **Mars Notebook** — a Jupyter alternative built on a native, versioned `.mars` format. Multi-language executable cells (Rust, Python, R, Julia, C++, SQL), persistent sessions, rich outputs (text, errors, sanitized HTML, images, tables, LaTeX, Vega-Lite charts), cell-aware diffs, and HTML/Markdown/slides/PDF/`.ipynb` export.
- **Mars Lab** — _Machine Learning in Rust_: a studio that turns CSV datasets into trained ONNX models. 83 algorithms across classification, regression, semi-supervised learning, clustering, anomaly detection, and offline reinforcement learning.

Surfaces: `mars` CLI (fully headless), a Tauri 2 desktop app, an MCP server for AI assistants, and VS Code / Zed / JetBrains / Chromium / Firefox extensions.

## Install

**One-liner (CLI + everything, prebuilt):**

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --all
```

Or pick what you need — the installer supports `--cli`, `--desktop`, `--vscode`, `--zed`, `--jetbrains`, `--browser`, and `--all` (default):

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --cli
```

**Manual downloads** — grab the asset for your platform below, or browse [all release assets][release].

> **macOS desktop:** builds are unsigned and not notarized. On first launch, right-click the app → **Open**, or run `xattr -dr com.apple.quarantine /Applications/Project\ Mars.app`.
>
> **Linux desktop:** the `.deb`/`.rpm` install system-wide; the `.AppImage` is portable — `chmod +x` and run.
>
> **Windows:** prefer the NSIS `.exe` setup; the `.msi` is also available. SmartScreen may warn on first run — click **More info → Run anyway**.

### CLI (`mars` binary)

| Platform            | Asset                                                   |
| ------------------- | ------------------------------------------------------- |
| Linux x86_64        | [cli-mars-x86_64-unknown-linux-gnu][cli-linux]          |
| Linux ARM64         | [cli-mars-aarch64-unknown-linux-gnu][cli-linux-arm]     |
| macOS Apple Silicon | [cli-mars-aarch64-apple-darwin][cli-macos-arm]          |
| macOS Intel         | [cli-mars-x86_64-apple-darwin][cli-macos-intel]         |
| Windows x64         | [cli-mars-x86_64-pc-windows-msvc.exe][cli-windows]      |
| Windows ARM64       | [cli-mars-aarch64-pc-windows-msvc.exe][cli-windows-arm] |

The CLI is a single static-ish binary — no runtime dependencies beyond the language tools you actually use (`python3`, `Rscript`, `julia`, `clang++`/`g++`). Run `mars notebook doctor` to probe them.

Copy-paste downloads (`curl -fLO` saves the file under its release name):

```sh
# Linux x86_64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-unknown-linux-gnu

# Linux ARM64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-unknown-linux-gnu

# macOS — Apple Silicon
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-apple-darwin

# macOS — Intel
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-apple-darwin

# Windows x64 (in PowerShell use: curl.exe -fLO <url>)
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-pc-windows-msvc.exe

# Windows ARM64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-pc-windows-msvc.exe
```

### Desktop app

| Platform            | Assets                                                        |
| ------------------- | ------------------------------------------------------------- |
| macOS Apple Silicon | [.dmg][dmg-arm] · [.app.zip][appzip-arm]                      |
| macOS Intel         | [.dmg][dmg-intel] · [.app.zip][appzip-intel]                  |
| Linux x86_64        | [.deb][deb] · [.rpm][rpm] · [.AppImage][appimage]             |
| Linux ARM64         | [.deb][deb-arm] · [.rpm][rpm-arm] · [.AppImage][appimage-arm] |
| Windows x64         | [.msi][msi] · [NSIS setup (.exe)][nsis]                       |
| Windows ARM64       | [.msi][msi-arm] · [NSIS setup (.exe)][nsis-arm]               |

The desktop app embeds the kernel — no separate CLI install needed. It hosts both products: Notebook (editor, LSP diagnostics, variable inspector, slides export) and Lab (dataset → train → ONNX).

Copy-paste downloads:

```sh
# macOS — Apple Silicon
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-apple-darwin.dmg
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-apple-darwin.app.zip

# macOS — Intel
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-apple-darwin.dmg
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-apple-darwin.app.zip

# Linux x86_64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.deb
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.rpm
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.AppImage

# Linux ARM64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.deb
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.rpm
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.AppImage

# Windows x64 (in PowerShell use: curl.exe -fLO <url>)
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-pc-windows-msvc.msi
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-pc-windows-msvc-setup.exe

# Windows ARM64
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-pc-windows-msvc.msi
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-pc-windows-msvc-setup.exe
```

### Extensions

| Extension          | Assets                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| VS Code            | [.vsix][vsix] — install via _Extensions → Install from VSIX_                                                                            |
| Zed                | [.tar.gz][wasm] — WASM extension package                                                                                                |
| JetBrains          | [plugin zip][release] — install via _Settings → Plugins → Install from disk_                                                            |
| Browser (Chromium) | [Chrome/Edge zip (.zip)][browser-v3] or [.crx][browser-crx] — MV3; load unpacked via `chrome://extensions` or drag the `.crx` onto it   |
| Browser (Firefox)  | [Firefox (.xpi)][browser-xpi] — MV3 for Firefox ≥ 109; [legacy MV2 (.zip)][browser-v2] and [v2 .xpi][browser-xpi-v2] for older versions |

Copy-paste downloads:

```sh
# VS Code
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-vscode-mars.vsix

# Zed (source package — Zed compiles the extension; stage it and run 'zed: install dev extension')
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-zed-mars.tar.gz

# JetBrains (asset name embeds the plugin version — resolved via the API)
curl -fLO "$(curl -fsSL https://api.github.com/repos/hieudoanm/mars/releases/latest \
  | grep -o '"browser_download_url": *"[^"]*extension-jetbrains-mars-[^"]*\.zip"' \
  | head -n 1 | sed 's/.*: *"//; s/"$//')"

# Browser — Chromium MV3 (Chrome/Edge ≥ 120)
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.zip
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.crx

# Browser — Firefox MV3 (Firefox ≥ 109)
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.xpi

# Browser — legacy MV2 fallbacks
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v2.zip
curl -fLO https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v2.xpi
```

Or install everything with one command:

```sh
curl -fsSL https://raw.githubusercontent.com/hieudoanm/mars/master/scripts/sh/install.sh | bash -s -- --release --all
```

## Quick start

```sh
mars notebook new demo.mars
mars notebook run demo.mars
mars notebook export demo.mars html demo.html   # self-contained report
mars lab dataset data.csv    # prints the dataset UUID
mars lab train --dataset-id <uuid> --task classification \
  --algorithm random_forest_classifier --features age,income --label target
mars lab export --job-id <uuid> --output model.onnx
mars mcp serve               # MCP server for AI assistants (stdio)
```

Scaffold a starter with `mars notebook new demo.mars --template ml`, and browse the [blog](https://hieudoanm.github.io/mars/blog/) — it publishes 20+ executed `.mars` project notebooks across Rust, Python, and data science.

## Requirements

- **CLI:** any OS with a working C toolchain for Rust-cell compilation (`rustc`/`cargo` via [rustup](https://rustup.rs/), MSRV 1.85). Other languages need their own runtimes.
- **Desktop:** macOS 12+, a mainstream Linux distro, or Windows 10/11 (WebView2).
- **Mars Lab:** CSV datasets only; ONNX export needs no extra tooling.

## Known limitations

Project Mars is pre-1.0 (`0.0.1`) — APIs and formats may change between releases.

- macOS desktop builds are unsigned (Gatekeeper workaround above).
- Rust execution uses a replay engine — side effects re-run for `variables` inspection; an opt-in Evcxr backend exists but is experimental.
- Browser extension MV3 build requires Chrome/Edge 120+ or Firefox 109+; use the MV2 package for older browsers.
- Desktop e2e automation covers Linux/Windows; macOS is covered by unit/integration tests.

## Documentation

- [README][readme] — features, architecture, install-from-source
- [Docs][docs] — full documentation (also published at [hieudoanm.github.io/mars/docs](https://hieudoanm.github.io/mars/docs/))
- [Blog & series][blog] — 50+ executed notebooks: languages, kernels, data science and ML libraries, and hands-on projects
- [Release notes & prior versions][releases]

<!-- Link references -->

[release]: https://github.com/hieudoanm/mars/releases/latest
[releases]: https://github.com/hieudoanm/mars/releases
[blog]: https://hieudoanm.github.io/mars/blog/
[cli-linux]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-unknown-linux-gnu
[cli-linux-arm]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-unknown-linux-gnu
[cli-macos-arm]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-apple-darwin
[cli-macos-intel]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-apple-darwin
[cli-windows]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-x86_64-pc-windows-msvc.exe
[cli-windows-arm]: https://github.com/hieudoanm/mars/releases/latest/download/cli-mars-aarch64-pc-windows-msvc.exe
[dmg-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-apple-darwin.dmg
[appzip-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-apple-darwin.app.zip
[dmg-intel]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-apple-darwin.dmg
[appzip-intel]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-apple-darwin.app.zip
[deb]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.deb
[rpm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.rpm
[appimage]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-unknown-linux-gnu.AppImage
[deb-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.deb
[rpm-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.rpm
[appimage-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-unknown-linux-gnu.AppImage
[msi]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-pc-windows-msvc.msi
[nsis]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-x86_64-pc-windows-msvc-setup.exe
[msi-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-pc-windows-msvc.msi
[nsis-arm]: https://github.com/hieudoanm/mars/releases/latest/download/desktop-mars-aarch64-pc-windows-msvc-setup.exe
[vsix]: https://github.com/hieudoanm/mars/releases/latest/download/extension-vscode-mars.vsix
[wasm]: https://github.com/hieudoanm/mars/releases/latest/download/extension-zed-mars.tar.gz
[browser-v3]: https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.zip
[browser-v2]: https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v2.zip
[browser-xpi]: https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.xpi
[browser-xpi-v2]: https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v2.xpi
[browser-crx]: https://github.com/hieudoanm/mars/releases/latest/download/extension-browser-mars-v3.crx
[readme]: https://github.com/hieudoanm/mars#readme
[docs]: https://github.com/hieudoanm/mars/tree/master/docs
