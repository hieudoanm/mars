# AGENTS.md — packages/extensions/editors/jetbrains

JetBrains (IntelliJ Platform) plugin: **Project Mars** — `.mars` notebook
support. Kotlin, shells out to the `mars` CLI and speaks the newline-delimited
JSON kernel protocol (`mars kernel serve`) — modeled on
`monkey/packages/extensions/editors/jetbrains`.

## Layout

- `src/main/kotlin/com/mars/idea/MarsFileType.kt` — `.mars` file type backed
  by the JSON language (free JSON highlighting/folding).
- `src/main/kotlin/com/mars/idea/kernel/` — `MarsCellLocator` (pure: maps a
  caret offset to a `cells[]` entry), `MarsKernelClient` (pure-ish: kernel
  protocol over stdin/stdout), `MarsKernelManager` (IDE-bound session
  lifecycle, tool-window state).
- `src/main/kotlin/com/mars/idea/actions/` — `MarsActions.kt` helpers +
  notebook/cell/kernel actions (run, execute cell/all, checkpoints, export,
  inspect, restart/interrupt kernel).
- `src/main/kotlin/com/mars/idea/ui/MarsToolWindow.kt` — Mars Kernel tool
  window (status, execution count, live variables, output, stderr).
- `MarsSettings*.kt` — CLI path persisted to `mars.xml`
  (Settings → Tools → Mars).
- `plugin.xml` — `com.mars.idea`; `ToolsMenu` popup group `Mars` plus the
  `Mars Kernel` tool window.

## Commands

```bash
cd packages/extensions/editors/jetbrains
./gradlew test          # JUnit4 tests (cell locator, kernel client)
./gradlew buildPlugin   # → build/distributions/mars-jetbrains-<version>.zip
./gradlew runIde        # sandbox IDE (downloads IC on first run)
./gradlew koverVerify   # 80% line/branch gate on non-excluded classes
```

## Conventions

- Kotlin + `org.jetbrains.intellij.platform` Gradle plugin; platform is
  IntelliJ IDEA Community **2024.3**. Java toolchain 21. Gradle wrapper is
  committed (Gradle 9.9.3).
- The plugin requires the `mars` CLI on PATH (or the configured path); it
  does not embed the Rust workspace.
- `MarsCellLocator` and `MarsKernelClient` are the coverage-gated pure
  classes — keep them IDE-free and tested. Kover excludes `com.mars.idea.ui.*`,
  `com.mars.idea.actions.*`, `com.mars.idea.Mars*` and
  `com.mars.idea.kernel.MarsKernelManager` (IDE-bound).
- Cell execution must stay protocol-compatible with the VS Code extension
  (`packages/extensions/editors/vscode`): same `mars kernel serve`
  newline-delimited JSON messages, per-cell `language` metadata honored via
  `Execute.language` with `metadata.language` fallback.
- Do not commit `.gradle/`, `build/`, `.intellijPlatform/`, `.idea/`.

## Validation

`./gradlew test koverVerify` must pass before packaging.
