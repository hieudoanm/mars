#!/usr/bin/env bash
set -Eeuo pipefail

export NODE_NO_WARNINGS=1

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DESKTOP_DIR="$REPO_ROOT/packages/apps/desktop/tauri"
VSCODE_DIR="$REPO_ROOT/packages/extensions/editors/vscode"
ZED_DIR="$REPO_ROOT/packages/extensions/editors/zed"
JETBRAINS_DIR="$REPO_ROOT/packages/extensions/editors/jetbrains"
BROWSER_DIR="$REPO_ROOT/packages/extensions/browsers"
LOCAL_BIN="$HOME/.local/bin"
CARGO_BIN="$HOME/.cargo/bin"
MARS_CARGO_FEATURES="${MARS_CARGO_FEATURES:-}"
MARS_INSTALL_VERBOSE="${MARS_INSTALL_VERBOSE:-}"
RELEASE_BASE="https://github.com/hieudoanm/mars/releases/latest/download"
RELEASE_API="https://api.github.com/repos/hieudoanm/mars/releases/latest"

INSTALL_CLI=0
INSTALL_VSCODE=0
INSTALL_DESKTOP=0
INSTALL_ZED=0
INSTALL_JETBRAINS=0
INSTALL_BROWSER=0
RELEASE_MODE=0

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  C_RESET=$'\033[0m'
  C_BOLD=$'\033[1m'
  C_DIM=$'\033[2m'
  C_RED=$'\033[31m'
  C_GREEN=$'\033[32m'
  C_YELLOW=$'\033[33m'
  C_BLUE=$'\033[34m'
  C_MAGENTA=$'\033[35m'
else
  C_RESET=''
  C_BOLD=''
  C_DIM=''
  C_RED=''
  C_GREEN=''
  C_YELLOW=''
  C_BLUE=''
  C_MAGENTA=''
fi

log() { printf '%s[mars]%s %s\n' "$C_DIM" "$C_RESET" "$*"; }
info() { printf '%s[mars]%s %s\n' "$C_BLUE" "$C_RESET" "$*"; }
warn() { printf '%s[mars]%s %s\n' "$C_YELLOW" "$C_RESET" "$*" >&2; }
error() { printf '%s[fail]%s %s\n' "$C_RED" "$C_RESET" "$*" >&2; }
success() { printf '%s✓%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
debug() {
  if [ -n "$MARS_INSTALL_VERBOSE" ]; then
    printf '%s[debug]%s %s\n' "$C_MAGENTA" "$C_RESET" "$*"
  fi
}

# Echo a command before running it so failures are easy to reproduce.
run() {
  printf '%s  $ %s%s\n' "$C_DIM" "$*" "$C_RESET"
  "$@"
}

STEP_INDEX=0
STEP_TOTAL=0
STEP_START=$SECONDS
INSTALL_START=$SECONDS

step() {
  STEP_INDEX=$((STEP_INDEX + 1))
  STEP_START=$SECONDS
  printf '\n%s==> [%d/%d] %s%s\n' "$C_BOLD" "$STEP_INDEX" "$STEP_TOTAL" "$*" "$C_RESET"
}

elapsed() { echo "$((SECONDS - STEP_START))s"; }

finish_step() { success "$1 (took $(elapsed))"; }

human_size() {
  if [ -e "$1" ]; then
    du -sh "$1" 2>/dev/null | cut -f1 || true
  else
    echo "missing"
  fi
}

tool_version() {
  local bin="$1"
  shift
  if command -v "$bin" >/dev/null 2>&1; then
    "$bin" "$@" 2>/dev/null | head -n 1 || true
  else
    echo "not installed"
  fi
}

download_asset() {
  local asset="$1"
  local dest="$2"
  info "Downloading $asset"
  curl -fL --retry 3 --connect-timeout 15 -o "$dest" "$RELEASE_BASE/$asset"
}

# Maps the current platform to the Rust target triple used in release asset
# names. Returns non-zero on unsupported platforms.
release_target_triple() {
  case "$(uname -s)" in
    Linux)
      case "$(uname -m)" in
        x86_64|amd64)   echo "x86_64-unknown-linux-gnu" ;;
        arm64|aarch64)  echo "aarch64-unknown-linux-gnu" ;;
        *) return 1 ;;
      esac
      ;;
    Darwin)
      case "$(uname -m)" in
        arm64)  echo "aarch64-apple-darwin" ;;
        x86_64) echo "x86_64-apple-darwin" ;;
        *) return 1 ;;
      esac
      ;;
    MINGW*|MSYS*|CYGWIN*)
      case "$(uname -m)" in
        x86_64|amd64)   echo "x86_64-pc-windows-msvc" ;;
        arm64|aarch64)  echo "aarch64-pc-windows-msvc" ;;
        *) return 1 ;;
      esac
      ;;
    *)
      return 1
      ;;
  esac
}

on_error() {
  error "Installation failed (exit $1) near line $2."
  error "Fix the error above and re-run ./scripts/install.sh."
}

# -E (errtrace) makes this trap fire for failures inside functions too.
trap 'on_error $? "${BASH_LINENO[0]}"' ERR

usage() {
  cat <<'USAGE'
Usage: ./scripts/install.sh [options]

Options:
  --all                Install CLI, VS Code, Zed, JetBrains, browser, and desktop (default)
  --cli                Install only the Project Mars CLI
  --vscode             Install only the VS Code extension
  --zed                Install only the Zed extension
  --jetbrains          Install only the JetBrains plugin
  --browser            Download the browser extension package (Chrome/Edge/Firefox)
  --desktop            Install only the desktop app
  --release            Download prebuilt release assets instead of building
                       from source (combine with target flags to limit scope)
  -h, --help           Show this help

Environment:
  MARS_CARGO_FEATURES  Cargo features to pass to CLI and desktop builds (e.g. experimental-evcxr)
  MARS_INSTALL_VERBOSE Set to 1 to log extra diagnostic detail
  NO_COLOR             Disable coloured log output

Note: the VS Code and JetBrains extensions need a `mars` CLI on PATH to execute
cells. Install both with `./scripts/install.sh --cli --vscode --jetbrains` or
the default `--all`.
USAGE
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --all)
      INSTALL_CLI=1
      INSTALL_VSCODE=1
      INSTALL_DESKTOP=1
      INSTALL_ZED=1
      INSTALL_JETBRAINS=1
      INSTALL_BROWSER=1
      shift
      ;;
    --cli)
      INSTALL_CLI=1
      INSTALL_VSCODE=0
      INSTALL_DESKTOP=0
      INSTALL_ZED=0
      INSTALL_JETBRAINS=0
      INSTALL_BROWSER=0
      shift
      ;;
    --vscode)
      INSTALL_CLI=0
      INSTALL_VSCODE=1
      INSTALL_DESKTOP=0
      INSTALL_ZED=0
      INSTALL_JETBRAINS=0
      INSTALL_BROWSER=0
      shift
      ;;
    --desktop)
      INSTALL_CLI=0
      INSTALL_VSCODE=0
      INSTALL_DESKTOP=1
      INSTALL_ZED=0
      INSTALL_JETBRAINS=0
      INSTALL_BROWSER=0
      shift
      ;;
    --zed)
      INSTALL_CLI=0
      INSTALL_VSCODE=0
      INSTALL_DESKTOP=0
      INSTALL_ZED=1
      INSTALL_JETBRAINS=0
      INSTALL_BROWSER=0
      shift
      ;;
    --jetbrains)
      INSTALL_CLI=0
      INSTALL_VSCODE=0
      INSTALL_DESKTOP=0
      INSTALL_ZED=0
      INSTALL_JETBRAINS=1
      INSTALL_BROWSER=0
      shift
      ;;
    --browser)
      INSTALL_CLI=0
      INSTALL_VSCODE=0
      INSTALL_DESKTOP=0
      INSTALL_ZED=0
      INSTALL_JETBRAINS=0
      INSTALL_BROWSER=1
      shift
      ;;
    --release|--prebuilt)
      RELEASE_MODE=1
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      error "Unknown option: $1"
      usage
      exit 1
      ;;
  esac
done

# Default to all if nothing was specified
if [[ "$INSTALL_CLI" -eq 0 && "$INSTALL_VSCODE" -eq 0 && "$INSTALL_DESKTOP" -eq 0 && "$INSTALL_ZED" -eq 0 && "$INSTALL_JETBRAINS" -eq 0 && "$INSTALL_BROWSER" -eq 0 ]]; then
  log "No target flags given; defaulting to --all"
  INSTALL_CLI=1
  INSTALL_VSCODE=1
  INSTALL_DESKTOP=1
  INSTALL_ZED=1
  INSTALL_JETBRAINS=1
  INSTALL_BROWSER=1
fi

# One dependency step (skipped in release mode), one step per selected target,
# and the summary.
STEP_TOTAL=$((INSTALL_CLI + INSTALL_VSCODE + INSTALL_DESKTOP + INSTALL_ZED + INSTALL_JETBRAINS + INSTALL_BROWSER + 1))
if [[ "$RELEASE_MODE" -eq 0 ]]; then
  STEP_TOTAL=$((STEP_TOTAL + 1))
fi

# ---------------------------------------------------------------------------
# Environment
# ---------------------------------------------------------------------------

log "${C_BOLD}Installing Project Mars${C_RESET}"
log "Repository: $REPO_ROOT"
log "Platform:   $(uname -s) $(uname -m)"
log "Shell:      bash $BASH_VERSION"
log "Time:       $(date '+%Y-%m-%d %H:%M:%S %Z')"
log "Targets:    CLI=$INSTALL_CLI VS Code=$INSTALL_VSCODE Desktop=$INSTALL_DESKTOP Zed=$INSTALL_ZED JetBrains=$INSTALL_JETBRAINS Browser=$INSTALL_BROWSER"
if [[ "$RELEASE_MODE" -eq 1 ]]; then
  log "Mode:       release (prebuilt assets from GitHub Releases)"
else
  log "Mode:       source build"
  if [ -n "$MARS_CARGO_FEATURES" ]; then
    log "Cargo features: $MARS_CARGO_FEATURES"
  else
    debug "Cargo features: <none> (set MARS_CARGO_FEATURES to override)"
  fi
fi

# ---------------------------------------------------------------------------
# Preflight
# ---------------------------------------------------------------------------

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    error "'$1' was not found on PATH."
    error "$2"
    exit 1
  fi
  debug "Found $1 at $(command -v "$1")"
}

require_command curl "Please install curl; it is required to download release assets."

if [[ "$RELEASE_MODE" -eq 1 ]]; then
  if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
    require_command code "Please install Visual Studio Code and ensure the 'code' command is in PATH."
  fi
  if [[ "$INSTALL_JETBRAINS" -eq 1 ]]; then
    require_command unzip "Please install unzip to extract the JetBrains plugin archive."
  fi
  if [[ "$INSTALL_BROWSER" -eq 1 ]]; then
    require_command unzip "Please install unzip to extract the browser extension package."
  fi
  if [[ "$INSTALL_DESKTOP" -eq 1 && "$(uname -s)" != "Darwin" && "$(uname -s)" != "Linux" ]]; then
    warn "Desktop release assets are only published for macOS and Linux;"
    warn "download manually from $RELEASE_BASE/ (see RELEASE.md)."
  fi
else
  if [[ "$INSTALL_CLI" -eq 1 || "$INSTALL_DESKTOP" -eq 1 || "$INSTALL_ZED" -eq 1 ]]; then
    require_command cargo "Please install Rust from https://rustup.rs/"
  fi
  if [[ "$INSTALL_JETBRAINS" -eq 1 ]]; then
    require_command java "Please install a JDK 17+ (Temurin recommended) for the JetBrains plugin build."
  fi
  if [[ "$INSTALL_VSCODE" -eq 1 || "$INSTALL_DESKTOP" -eq 1 ]]; then
    require_command node "Please install Node.js 26.13.1 (see .nvmrc)."
    require_command npm "Please install npm with Node.js."
  fi
  if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
    require_command code "Please install Visual Studio Code and ensure the 'code' command is in PATH."
  fi
fi

if [[ "$RELEASE_MODE" -eq 0 ]]; then
  if [[ "$INSTALL_CLI" -eq 1 || "$INSTALL_DESKTOP" -eq 1 ]]; then
    info "cargo: $(tool_version cargo --version)"
  fi
  if [[ "$INSTALL_VSCODE" -eq 1 || "$INSTALL_DESKTOP" -eq 1 ]]; then
    info "node:  $(tool_version node --version)"
    info "npm:   $(tool_version npm --version)"
  fi
  if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
    info "code:  $(tool_version code --version)"
  fi
  if command -v pnpm >/dev/null 2>&1; then
    info "pnpm:  $(tool_version pnpm --version) ($(command -v pnpm))"
  else
    debug "pnpm not found; will fall back to npm"
  fi
fi

if [[ "$(uname -s)" == "Darwin" && "$INSTALL_DESKTOP" -eq 1 ]]; then
  if [ -w "/Applications" ]; then
    debug "/Applications is writable; desktop app will install there"
  else
    debug "/Applications is not writable; desktop app will install to ~/Applications"
  fi
fi

CARGO_ARGS=(build --release --locked --bin mars)
TAURI_ARGS=(build)
if [ -n "$MARS_CARGO_FEATURES" ]; then
  CARGO_ARGS+=(--features "$MARS_CARGO_FEATURES")
  TAURI_ARGS+=(--features "$MARS_CARGO_FEATURES")
fi

debug "cargo args: ${CARGO_ARGS[*]}"
debug "tauri args: ${TAURI_ARGS[*]}"

if [ -f "$REPO_ROOT/pnpm-lock.yaml" ]; then
  debug "Found pnpm-lock.yaml"
else
  warn "No pnpm-lock.yaml found; pnpm install may fail with --frozen-lockfile"
fi

# ---------------------------------------------------------------------------
# JavaScript dependencies (source builds only)
# ---------------------------------------------------------------------------

if [[ "$RELEASE_MODE" -eq 1 ]]; then
  log "Release mode: skipping source build; downloading prebuilt assets"
else
  step "Installing JavaScript dependencies"

  if command -v pnpm >/dev/null 2>&1; then
    # The repository pins a pnpm version through packageManager. Disable pnpm's
    # self-managed version switch so an interpreter without an executable shim
    # (or an offline machine) can still use the installed pnpm.
    cd "$REPO_ROOT"
    info "Using pnpm with the repository lockfile"
    run env CI=1 npm_config_manage_package_manager_versions=false pnpm install --frozen-lockfile
  else
    info "pnpm not available; installing workspace packages with npm instead"
    # Fall back to independent npm installs. Remove pnpm-linked packages first so
    # npm does not try to rebuild another package manager's symlinked tree.
    if [[ "$INSTALL_DESKTOP" -eq 1 ]]; then
      info "Removing $DESKTOP_DIR/node_modules"
      rm -rf "$DESKTOP_DIR/node_modules"
    fi
    if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
      info "Removing $VSCODE_DIR/node_modules"
      rm -rf "$VSCODE_DIR/node_modules"
    fi
    if [[ "$INSTALL_BROWSER" -eq 1 ]]; then
      info "Removing $BROWSER_DIR/node_modules"
      rm -rf "$BROWSER_DIR/node_modules"
    fi
    if [[ "$INSTALL_DESKTOP" -eq 1 ]]; then
      info "Installing desktop dependencies"
      (
        cd "$DESKTOP_DIR"
        run npm install --no-audit --no-fund --package-lock=false
      )
    fi
    if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
      info "Installing VS Code extension dependencies"
      (
        cd "$VSCODE_DIR"
        run npm install --no-audit --no-fund --package-lock=false
      )
    fi
    if [[ "$INSTALL_BROWSER" -eq 1 ]]; then
      info "Installing browser extension dependencies"
      (
        cd "$BROWSER_DIR"
        run npm install --no-audit --no-fund --package-lock=false
      )
    fi
  fi
  finish_step "JavaScript dependencies installed"
fi

VSIX=""
INSTALLED_APP=""

# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

if [[ "$INSTALL_CLI" -eq 1 ]]; then
  step "Installing the Project Mars CLI"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    CLI_TMP="$(mktemp -d)"
    triple="$(release_target_triple)" || {
      error "No prebuilt CLI for this platform ($(uname -s) $(uname -m))."
      error "See $RELEASE_BASE/ for available assets."
      exit 1
    }
    CLI_ASSET="cli-mars-${triple}"
    case "$(uname -s)" in
      MINGW*|MSYS*|CYGWIN*) CLI_ASSET="${CLI_ASSET}.exe" ;;
    esac
    CLI_BINARY="$CLI_TMP/$CLI_ASSET"
    download_asset "$CLI_ASSET" "$CLI_BINARY"
    chmod +x "$CLI_BINARY"
  else
    cd "$REPO_ROOT"
    info "Running: cargo ${CARGO_ARGS[*]}"
    run cargo "${CARGO_ARGS[@]}"

    CLI_BINARY="$REPO_ROOT/target/release/mars"
    if [ ! -f "$CLI_BINARY" ]; then
      error "Expected CLI binary at $CLI_BINARY but it does not exist."
      exit 1
    fi
  fi
  info "CLI binary: $CLI_BINARY ($(human_size "$CLI_BINARY"))"

  mkdir -p "$LOCAL_BIN"
  install -m 755 "$CLI_BINARY" "$LOCAL_BIN/mars"
  success "Project Mars CLI installed to $LOCAL_BIN/mars"

  # Some environments put ~/.cargo/bin before ~/.local/bin. Keep both copies in
  # sync so `mars` always resolves to the freshly built CLI.
  if [ -d "$CARGO_BIN" ]; then
    install -m 755 "$CLI_BINARY" "$CARGO_BIN/mars"
    success "Project Mars CLI mirrored to $CARGO_BIN/mars"
  else
    debug "Skipping $CARGO_BIN mirror: directory does not exist"
  fi

  if [[ ":$PATH:" != *":$LOCAL_BIN:"* ]]; then
    warn "$LOCAL_BIN is not on PATH in this shell"
    warn "Add the following to your shell profile (~/.zshrc or ~/.bashrc):"
    warn "  export PATH=\"\$HOME/.local/bin:\$PATH\""
  else
    debug "$LOCAL_BIN is already on PATH"
  fi

  finish_step "Project Mars CLI installed"
else
  log "Skipping CLI install (--cli not selected)"
fi

# ---------------------------------------------------------------------------
# VS Code extension
# ---------------------------------------------------------------------------

if [[ "$INSTALL_VSCODE" -eq 1 ]]; then
  step "Installing the VS Code extension"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    VSIX_TMP="$(mktemp -d)"
    VSIX="$VSIX_TMP/extension-vscode-mars.vsix"
    download_asset "extension-vscode-mars.vsix" "$VSIX"
    info "Downloaded extension: $VSIX ($(human_size "$VSIX"))"
  else
    cd "$VSCODE_DIR"
    info "Removing old build output (out/, vsix/)"
    rm -rf out vsix
    info "Running: npm run package"
    run npm run package

    VSIX="$(find "$VSCODE_DIR/vsix" -maxdepth 1 -type f -name '*.vsix' -print -quit 2>/dev/null || true)"
    if [ -z "$VSIX" ]; then
      error "No VSIX file was produced in $VSCODE_DIR/vsix"
      exit 1
    fi
    info "Built extension: $VSIX ($(human_size "$VSIX"))"
  fi

  info "Installing extension with: code --install-extension"
  run code --install-extension "$VSIX" --force
  finish_step "Project Mars VS Code extension installed from $VSIX"
else
  log "Skipping VS Code extension install (--vscode not selected)"
fi

# ---------------------------------------------------------------------------
# Zed extension
# ---------------------------------------------------------------------------

ZED_INSTALL_DIR=""
if [[ "$INSTALL_ZED" -eq 1 ]]; then
  step "Installing the Zed extension"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    ZED_TMP="$(mktemp -d)"
    ZED_TARBALL="$ZED_TMP/extension-zed-mars.tar.gz"
    download_asset "extension-zed-mars.tar.gz" "$ZED_TARBALL"
    info "Downloaded extension source package: $ZED_TARBALL ($(human_size "$ZED_TARBALL"))"

    # The published Zed package is a source tarball (crate + languages/ +
    # grammars/) — Zed compiles the WASM itself — so stage it where
    # `zed: install dev extension` can pick it up.
    ZED_INSTALL_DIR="$HOME/.local/share/mars/zed-extension/mars"
    rm -rf "$ZED_INSTALL_DIR"
    mkdir -p "$(dirname "$ZED_INSTALL_DIR")"
    tar -xzf "$ZED_TARBALL" -C "$ZED_INSTALL_DIR"
    success "Zed extension source staged at $ZED_INSTALL_DIR"
    warn "Zed builds extensions from source — in Zed run 'zed: install dev extension'"
    warn "and select: $ZED_INSTALL_DIR"
    finish_step "Zed extension staged"
  else
    cd "$REPO_ROOT"
    if command -v rustup >/dev/null 2>&1; then
      info "Ensuring the wasm32-wasip1 Rust target is installed"
      run rustup target add wasm32-wasip1
    fi
    info "Running: cargo build --release --target wasm32-wasip1 -p mars-zed"
    run cargo build --release --target wasm32-wasip1 -p mars-zed

    WASM="$REPO_ROOT/target/wasm32-wasip1/release/mars_zed.wasm"

    if [ ! -f "$WASM" ]; then
      error "Expected Zed extension wasm but it does not exist."
      exit 1
    fi

    # Stage the installed-extension layout: extension.toml + extension.wasm +
    # languages/ + grammars/. Zed compiles the Tree-sitter grammar itself.
    STAGE="$(mktemp -d)/mars"
    mkdir -p "$STAGE"
    cp "$ZED_DIR/extension.toml" "$STAGE/"
    cp "$WASM" "$STAGE/extension.wasm"
    cp -R "$ZED_DIR/languages" "$STAGE/"
    cp -R "$ZED_DIR/grammars" "$STAGE/"

    case "$(uname -s)" in
      Darwin) ZED_EXT_ROOT="$HOME/Library/Application Support/Zed/extensions/installed" ;;
      Linux)  ZED_EXT_ROOT="${XDG_DATA_HOME:-$HOME/.local/share}/zed/extensions/installed" ;;
      *)      ZED_EXT_ROOT="" ;;
    esac

    if [ -z "$ZED_EXT_ROOT" ]; then
      warn "Unsupported platform for automatic Zed install ($(uname -s))"
      warn "Extension staged at $STAGE — copy it into Zed's extensions/installed/mars directory manually"
    else
      ZED_INSTALL_DIR="$ZED_EXT_ROOT/mars"
      info "Installing to $ZED_INSTALL_DIR"
      rm -rf "$ZED_INSTALL_DIR"
      mkdir -p "$ZED_EXT_ROOT"
      cp -R "$STAGE" "$ZED_INSTALL_DIR"
      rm -rf "$(dirname "$STAGE")"
      success "Zed extension installed to $ZED_INSTALL_DIR"
      warn "Restart Zed (or run 'zed: install dev extension' once) for the extension to load"
    fi
    finish_step "Zed extension installed"
  fi
else
  log "Skipping Zed extension install (--zed not selected)"
fi

# ---------------------------------------------------------------------------
# JetBrains plugin
# ---------------------------------------------------------------------------

JETBRAINS_PLUGIN_ZIP=""
JETBRAINS_INSTALLED=""
if [[ "$INSTALL_JETBRAINS" -eq 1 ]]; then
  step "Installing the JetBrains plugin"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    JB_TMP="$(mktemp -d)"
    # The JetBrains asset name embeds the plugin version, so resolve the
    # concrete URL via the GitHub API instead of guessing it.
    JB_URL="$(curl -fsSL "$RELEASE_API" | grep -o '"browser_download_url": *"[^"]*extension-jetbrains-mars-[^"]*"' | head -n 1 | sed 's/.*: *"//; s/"$//')"
    if [ -z "$JB_URL" ]; then
      error "Could not find the JetBrains plugin asset on the latest release."
      error "See $RELEASE_BASE/ for available assets."
      exit 1
    fi
    JETBRAINS_PLUGIN_ZIP="$JB_TMP/$(basename "$JB_URL")"
    info "Downloading $(basename "$JB_URL")"
    curl -fL --retry 3 --connect-timeout 15 -o "$JETBRAINS_PLUGIN_ZIP" "$JB_URL"
    info "Downloaded plugin: $JETBRAINS_PLUGIN_ZIP ($(human_size "$JETBRAINS_PLUGIN_ZIP"))"
  else
    cd "$JETBRAINS_DIR"
    info "Running: ./gradlew buildPlugin"
    run ./gradlew buildPlugin --console=plain

    JETBRAINS_PLUGIN_ZIP="$(find "$JETBRAINS_DIR/build/distributions" -maxdepth 1 -type f -name '*.zip' -print -quit 2>/dev/null || true)"
    if [ -z "$JETBRAINS_PLUGIN_ZIP" ]; then
      error "No plugin zip was produced in $JETBRAINS_DIR/build/distributions"
      exit 1
    fi
    info "Built plugin: $JETBRAINS_PLUGIN_ZIP ($(human_size "$JETBRAINS_PLUGIN_ZIP"))"
  fi

  case "$(uname -s)" in
    Darwin) JB_CONFIG_ROOT="$HOME/Library/Application Support/JetBrains" ;;
    Linux)  JB_CONFIG_ROOT="${XDG_DATA_HOME:-$HOME/.local/share}/JetBrains" ;;
    *)      JB_CONFIG_ROOT="" ;;
  esac

  INSTALLED_ANY=0
  if [ -n "$JB_CONFIG_ROOT" ] && [ -d "$JB_CONFIG_ROOT" ]; then
    for plugins_dir in "$JB_CONFIG_ROOT"/*/plugins; do
      [ -d "$plugins_dir" ] || continue
      dest="$plugins_dir/mars-jetbrains"
      info "Installing plugin into $dest"
      rm -rf "$dest"
      mkdir -p "$dest"
      unzip -q "$JETBRAINS_PLUGIN_ZIP" -d "$dest"
      JETBRAINS_INSTALLED="$dest"
      INSTALLED_ANY=1
    done
  fi

  if [[ "$INSTALLED_ANY" -eq 0 ]]; then
    warn "No JetBrains IDE configuration directories found under ${JB_CONFIG_ROOT:-<unsupported platform>}"
    warn "Plugin zip kept at $JETBRAINS_PLUGIN_ZIP"
    warn "Install it manually via Settings → Plugins → Install Plugin from Disk"
  else
    warn "Restart your JetBrains IDE(s) to load the Mars Notebooks plugin"
  fi
  finish_step "JetBrains plugin installed"
else
  log "Skipping JetBrains plugin install (--jetbrains not selected)"
fi

# ---------------------------------------------------------------------------
# Browser extension
# ---------------------------------------------------------------------------

BROWSER_LOAD_DIR=""
if [[ "$INSTALL_BROWSER" -eq 1 ]]; then
  step "Installing the browser extension"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    BROWSER_TMP="$(mktemp -d)"
    BROWSER_ZIP="$BROWSER_TMP/extension-browser-mars-v3.zip"
    download_asset "extension-browser-mars-v3.zip" "$BROWSER_ZIP"
    info "Downloaded extension: $BROWSER_ZIP ($(human_size "$BROWSER_ZIP"))"

    BROWSER_EXT_ROOT="$HOME/.local/share/mars/browser-extension"
    BROWSER_LOAD_DIR="$BROWSER_EXT_ROOT/v3"
    info "Extracting to $BROWSER_LOAD_DIR"
    rm -rf "$BROWSER_LOAD_DIR"
    mkdir -p "$BROWSER_LOAD_DIR"
    unzip -q "$BROWSER_ZIP" -d "$BROWSER_LOAD_DIR"
  else
    cd "$BROWSER_DIR"
    info "Removing old build output (dist/, .build/, download/)"
    rm -rf dist .build download
    if command -v pnpm >/dev/null 2>&1; then
      info "Running: pnpm --filter @mars/browser package"
      run pnpm --filter @mars/browser package
    else
      info "Running: npm install && npm run package"
      run npm install --no-audit --no-fund --package-lock=false
      run npm run package
    fi

    BROWSER_LOAD_DIR="$BROWSER_DIR/dist/v3"
    if [ ! -f "$BROWSER_LOAD_DIR/manifest.json" ]; then
      error "Expected browser extension manifest at $BROWSER_LOAD_DIR/manifest.json"
      exit 1
    fi
    info "Built extension: $BROWSER_LOAD_DIR"
  fi

  success "Project Mars browser extension ready at $BROWSER_LOAD_DIR"
  warn "Browsers cannot be configured from a script — load it manually:"
  warn "  Chrome/Edge:  chrome://extensions → Developer mode → Load unpacked → $BROWSER_LOAD_DIR"
  warn "  Firefox:      about:debugging → This Firefox → Load Temporary Add-on → $BROWSER_LOAD_DIR/manifest.json"
  warn "  Legacy (MV2): use dist/v2 or the extension-browser-mars-v2.* release assets"
  finish_step "Browser extension packaged"
else
  log "Skipping browser extension install (--browser not selected)"
fi

# ---------------------------------------------------------------------------
# Desktop app
# ---------------------------------------------------------------------------

if [[ "$INSTALL_DESKTOP" -eq 1 ]]; then
  step "Installing the desktop application"

  if [[ "$RELEASE_MODE" -eq 1 ]]; then
    case "$(uname -s)" in
      Darwin)
        triple="$(release_target_triple)" || {
          error "No prebuilt desktop app for this Mac architecture ($(uname -m))."
          exit 1
        }
        DESKTOP_TMP="$(mktemp -d)"
        DMG="$DESKTOP_TMP/desktop-mars-${triple}.dmg"
        download_asset "desktop-mars-${triple}.dmg" "$DMG"

        MOUNT_DIR="$DESKTOP_TMP/mnt"
        mkdir -p "$MOUNT_DIR"
        hdiutil attach "$DMG" -nobrowse -quiet -mountpoint "$MOUNT_DIR"
        APP_BUNDLE="$(find "$MOUNT_DIR" -maxdepth 1 -type d -name '*.app' -print -quit)"
        if [ -z "$APP_BUNDLE" ]; then
          hdiutil detach "$MOUNT_DIR" -quiet || true
          error "No .app bundle found inside desktop-mars-${triple}.dmg"
          exit 1
        fi
        info "Found app bundle: $APP_BUNDLE ($(human_size "$APP_BUNDLE"))"

        if [ ! -w "/Applications" ]; then
          INSTALL_ROOT="$HOME/Applications"
          warn "/Applications is not writable; installing to $INSTALL_ROOT"
          mkdir -p "$INSTALL_ROOT"
        else
          INSTALL_ROOT="/Applications"
        fi
        APP_NAME="$(basename "$APP_BUNDLE")"
        INSTALLED_APP="$INSTALL_ROOT/$APP_NAME"
        info "Copying app bundle to $INSTALLED_APP"
        rm -rf "$INSTALLED_APP"
        run ditto "$APP_BUNDLE" "$INSTALLED_APP"
        hdiutil detach "$MOUNT_DIR" -quiet || true
        finish_step "Project Mars desktop application installed to $INSTALLED_APP"
        ;;
      Linux)
        DESKTOP_TMP="$(mktemp -d)"
        APPIMAGE="$DESKTOP_TMP/desktop-mars-x86_64-unknown-linux-gnu.AppImage"
        download_asset "desktop-mars-x86_64-unknown-linux-gnu.AppImage" "$APPIMAGE"
        chmod +x "$APPIMAGE"
        mkdir -p "$LOCAL_BIN"
        install -m 755 "$APPIMAGE" "$LOCAL_BIN/mars-desktop"
        success "Desktop AppImage installed to $LOCAL_BIN/mars-desktop"
        warn "Run 'mars-desktop' to launch. If it fails with a FUSE error,"
        warn "install libfuse2 or extract it once with --appimage-extract."
        finish_step "Project Mars desktop application installed"
        ;;
      *)
        error "No prebuilt desktop app for $(uname -s)."
        error "See $RELEASE_BASE/ for available assets."
        exit 1
        ;;
    esac
  else
    cd "$DESKTOP_DIR"
    info "Removing old frontend build output (dist/)"
    rm -rf dist
    info "Running: npm run tauri -- ${TAURI_ARGS[*]}"
    run npm run tauri -- "${TAURI_ARGS[@]}"

    APP_BUNDLE=""
    for bundle_dir in \
      "$REPO_ROOT/target/release/bundle/macos" \
      "$DESKTOP_DIR/src-tauri/target/release/bundle/macos"; do
      debug "Looking for .app bundles in $bundle_dir"
      if [ -d "$bundle_dir" ]; then
        APP_BUNDLE="$(find "$bundle_dir" -maxdepth 1 -type d -name '*.app' -print -quit)"
        if [ -n "$APP_BUNDLE" ]; then
          break
        fi
      else
        debug "Bundle directory does not exist: $bundle_dir"
      fi
    done

    if [ -z "$APP_BUNDLE" ]; then
      error "No macOS .app bundle was produced by 'npm run tauri build'."
      error "Check the Tauri build output for the bundle location on this platform."
      exit 1
    fi
    info "Built app bundle: $APP_BUNDLE ($(human_size "$APP_BUNDLE"))"

    if [ ! -w "/Applications" ]; then
      INSTALL_ROOT="$HOME/Applications"
      warn "/Applications is not writable; installing to $INSTALL_ROOT"
      mkdir -p "$INSTALL_ROOT"
    else
      INSTALL_ROOT="/Applications"
    fi

    APP_NAME="$(basename "$APP_BUNDLE")"
    INSTALLED_APP="$INSTALL_ROOT/$APP_NAME"
    info "Copying app bundle to $INSTALLED_APP"
    rm -rf "$INSTALLED_APP"
    run ditto "$APP_BUNDLE" "$INSTALLED_APP"
    finish_step "Project Mars desktop application installed to $INSTALLED_APP"
  fi
else
  log "Skipping desktop app install (--desktop not selected)"
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------

step "Installation complete"
if [[ "$INSTALL_CLI" -eq 1 ]]; then
  success "Project Mars CLI:          $LOCAL_BIN/mars"
fi
if [[ -n "$INSTALLED_APP" ]]; then
  success "Desktop app:       $INSTALLED_APP"
fi
if [[ "$INSTALL_DESKTOP" -eq 1 && "$RELEASE_MODE" -eq 1 && -z "$INSTALLED_APP" ]]; then
  success "Desktop app:       $LOCAL_BIN/mars-desktop (AppImage)"
fi
if [[ -n "$VSIX" ]]; then
  success "VS Code extension: $VSIX"
fi
if [[ -n "$ZED_INSTALL_DIR" ]]; then
  success "Zed extension:     $ZED_INSTALL_DIR"
fi
if [[ -n "$JETBRAINS_INSTALLED" ]]; then
  success "JetBrains plugin:  $JETBRAINS_INSTALLED"
fi
if [[ -n "$JETBRAINS_PLUGIN_ZIP" && -z "$JETBRAINS_INSTALLED" ]]; then
  success "JetBrains plugin:  $JETBRAINS_PLUGIN_ZIP (manual install required)"
fi
if [[ -n "$BROWSER_LOAD_DIR" ]]; then
  success "Browser extension: $BROWSER_LOAD_DIR (manual install required)"
fi
if [[ "$RELEASE_MODE" -eq 0 && -n "$MARS_CARGO_FEATURES" ]]; then
  success "Cargo features:    $MARS_CARGO_FEATURES"
fi
log "Total time: $((SECONDS - INSTALL_START))s"
