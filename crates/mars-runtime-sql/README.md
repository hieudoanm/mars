# mars-runtime-sql

`RuntimeBackend` implementation for `sql` notebook cells — interactive SQL
over an in-memory SQLite session with CSV table ingestion.

## Purpose

`mars-runtime-sql` is the SQL execution backend for Mars Notebook. It
provides:

- **SqlSession** — owns a SQLite connection; `execute`/`execute_with_control`
  run cell source and map the final statement's rows to `Output::Table`
- **SqlSource** — CSV tables pre-loaded at session creation, declared in
  notebook `metadata.sql.tables`
- **DDL/DML** — persist across cells within a session; `reset()` drops state
- **Non-SELECT** — returns a short text confirmation, not a table

## Conventions

- Table names from `SqlSource` are validated (identifier characters only)
  before being used in `CREATE TABLE ... AS` / attach statements.
- Errors surface as `RuntimeError`; cancelled/timeout semantics follow the
  shared `RuntimeBackend` contract.

## Commands

```bash
cargo test -p mars-runtime-sql
cargo clippy -p mars-runtime-sql --all-targets -- -D warnings
cargo fmt -p mars-runtime-sql -- --check
cargo llvm-cov -p mars-runtime-sql --tests
```

## Validation

`cargo test -p mars-runtime-sql`; line and function coverage ≥80%
(workspace gate: `make coverage`).

See [`AGENTS.md`](AGENTS.md) for the full implementation contract.
