# Security policy

## Supported versions

The `master` branch and the rolling `latest` GitHub Release are supported. Security fixes are applied to the default branch first.

## Reporting a vulnerability

Do not disclose security vulnerabilities in public GitHub issues.

Please report privately through GitHub's private security advisory workflow for
this repository when available, or contact the maintainer through the channels
listed on <https://github.com/hieudoanm>.

Include reproduction steps, affected versions or commits, platform details, and
any relevant logs with secrets and personal data removed.

## Security posture

Mars executes user code in notebooks — arbitrary code execution is the
documented product behavior, not a vulnerability:

- execution is the point: a notebook document must be treated with the same
  trust as a shell script;
- execution output (including HTML) must be treated as untrusted when rendered;
- no telemetry; documents and kernels are local.

## Sensitive areas

Extra review is required for changes involving:

- the execution engine, kernel spawning and sandbox boundaries;
- rendering of cell outputs (HTML/JS output must be opt-in and isolated);
- the document format parser handling untrusted files;
- the desktop app's IPC surface;
- dependency updates.
