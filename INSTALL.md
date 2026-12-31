# Installation and isolated runs

For offline review, follow the [quick start](README.md#quick-start). The root project uses built-in Node.js modules. Run the checksum verification before commands that regenerate evidence or reports.

## Requirements for live CLI trials

The original environment used Linux x86-64, Node.js 24.22.3 and Bubblewrap 0.12.0. Use a disposable working directory, about 3 GiB of free space, Bash, GNU coreutils, tar, gzip, grep, Debian-compatible library paths, user namespaces and a working /usr/bin/bwrap. Online preparation also requires curl.

The SDK archives are bundled under sdk-case/packages. For offline installation, place the official Linux x64 npm tarballs for @openai/codex in the following locations before setup:

- targets/0.172.0/bin.tgz
- targets/0.173.0/bin.tgz
- targets/0.174.0/bin.tgz

The preparation scripts fetch missing archives from registry.npmjs.org. They check SDK integrity against the lockfile and verify CLI packages against pinned SHA-512 digests before extraction, then check the extracted binaries with SHA-256.

## Run #65857

Run from the project root. Keep the isolation checks enabled. If a check fails, stop and use offline review until the prerequisite is available.

```bash
set -euo pipefail
sha256sum --quiet -c SHA256SUMS
node lab/sdk-install.mjs
bash lab/fetch.sh
bash lab/isolate.sh probe
mkdir qa
node lab/run.mjs --sdk qa/runs >qa/run.log
node lab/sdk-compare.mjs qa
```

Use a new output directory for each run. The SDK runner executes three trials for each of four configurations. Each trial starts a fresh process with a private HOME and isolated PID and network namespaces. The local Responses service listens on 127.0.0.1 inside the namespace.

## Inspect the results

Read qa/comparison.md and qa/results.json. The .gate files record isolation checks. The matching .json files contain the trial evidence. To inspect one trial, run:

```bash
node lab/sdk-export.mjs qa/runs/sdk-4.json inspect-rerun
```

Inspect stdout and stderr for CLI output, sdk-events for lifecycle events, sdk-in-* and sdk-out-* for MCP bytes, and request-* and sse-* for the scripted exchange. The exporter checks stored byte lengths and digests. Review absolute paths and session identifiers before sharing captures.

The original SDK trials live in sdk-case/. The earlier hand-written server controls live in stage/. Release verification runs live in acceptance/. Keep new captures separate.
