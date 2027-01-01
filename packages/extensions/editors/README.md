# mars — editor extensions

Editor integrations for [Project Mars](https://github.com/hieudoanm/mars) —
native `.mars` notebook support that delegates execution to the `mars` CLI.

| Editor    | Directory    | Stack           | How it works                                                         |
| --------- | ------------ | --------------- | -------------------------------------------------------------------- |
| VS Code   | `vscode/`    | TypeScript      | Notebook API UI; cells run via `mars kernel serve` (`mars-vscode`)   |
| Zed       | `zed/`       | Rust → wasm     | `.mars` language, Tree-sitter highlighting, MCP context (`mars-zed`) |
| JetBrains | `jetbrains/` | Kotlin + Gradle | `.mars` file type + JSON-aware editing (`com.mars.idea`)             |

## Build

```bash
# VS Code
pnpm --filter @mars/mars-vscode build
pnpm --filter @mars/mars-vscode package        # vsix

# Zed
make -C packages/extensions/editors/zed package

# JetBrains
cd packages/extensions/editors/jetbrains && ./gradlew buildPlugin
```

Per-extension READMEs and `AGENTS.md` files document commands, packaging, and
conventions in detail.
