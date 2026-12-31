# Project status · v0.1.0-alpha

**#65857 is supported.** The original SDK experiment reproduced the failure on real Codex CLI releases. Users can inspect the evidence offline and repeat the four configurations on Linux x86-64.

**#71611 was reproduced internally** in the Codex CLI 0.180.0 interactive TUI. The public package supports historical evidence review. Redistribution rights for the original issue fixtures remain unconfirmed, so independent reruns are unavailable.

## Milestones

1. Built synthetic tests for line limits, request correlation, lifecycle evidence and verdict precedence.
2. Ran 24 real CLI controls with a hand-written MCP server. Those controls did not exhibit the failure.
3. Repeated the experiment with the upstream TypeScript SDK v2 fixture. The original matrix included 12 trials and two follow-ups. See [results](RESULTS.md).
4. Verified the public package with Node.js 24.22.3. See [test details](FINAL-TEST-REPORT.md).

The English documentation edition uses the same code and historical evidence. Release publication and hosted CI status are tracked on GitHub.
