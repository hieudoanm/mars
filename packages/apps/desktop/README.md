# packages/apps/desktop — Project Mars desktop app

`@mars/desktop` — the Project Mars notebook desktop client: React 19 +
TypeScript frontend with a Tauri 2 Rust host (`mars-tauri`) that owns
filesystem access and kernel lifecycle. See `tauri/AGENTS.md` for the
architecture rules.

## Layout

- `tauri/` — the app:
  - `src/` — React frontend: notebook UI, `lib/notebookOperations.ts`
    (document mutations), `hooks/` (UI state/side effects),
    `lib/kernelService.ts` (sole `invoke` boundary for Tauri commands),
    `types/types.ts` (protocol types mirroring Rust commands)
  - `src-tauri/` — Rust host: `mars-document` parsing/atomic persistence,
    `mars-kernel` execution, `mars-renderer` export

## Commands

Run inside `tauri/` (or via `pnpm --filter @mars/desktop` from root):

```bash
pnpm check && pnpm lint && pnpm test && pnpm build
pnpm test:e2e          # Playwright against the web build
pnpm test:e2e:tauri    # WebDriver suite vs the real binary (Linux/Windows, needs tauri-driver + display)
cargo fmt --all --check
cargo clippy -p mars-tauri --all-targets -- -D warnings
cargo test -p mars-tauri
make coverage-tauri    # ≥80% line/function coverage gate (repo root)
```

## Conventions

- Keep the frontend thin: components render state and delegate actions;
  persistence/kernel logic lives in `lib/`/`hooks/` and the Rust crates.
- Rich notebook output is untrusted — route HTML through `sanitizeHtml.ts`;
  never relax the Tauri CSP to render output.
- Every Tauri command needs explicit error conversion, belongs in
  `generate_handler!`, and stays synchronized between `src-tauri` and
  `kernelService.ts`/`types.ts`.
- Keep production source files ≤200 lines where practical.
