# Unmute

Unmute is an experimental JavaScript/TypeScript repository auditing tool.

It detects:
- NOSONAR
- eslint-disable directives
- @ts-ignore
- @ts-expect-error
- Skipped tests

## Requirements
- Node.js 22.18+
- npm

## Installation
Run `npm install`.

## Usage
- `npm run scan` — scan the current repository.
- `node src/cli.js scan /path/to/repository` — scan another repository.
- `node src/cli.js plan /path/to/repository` — create a task plan.
- `npm run status` — show task status.
- `npm test` — run tests.
- `npm run verify` — run available verification scripts.

## Persistence
Task state is stored in `.unmute/state.json`.
Execution events are stored in `runs/events.jsonl`.
Interrupted tasks are reset to pending on the next CLI invocation.

## Current limitations
Automatic repairs, Tirion integration, Omega orchestration and SonarQube quality-gate verification are not yet implemented. Lint and typecheck scripts are placeholders. The six-hour unattended run and interruption demonstration have not been completed.

## Tests
Tests use Node.js built-in `node:test`.
