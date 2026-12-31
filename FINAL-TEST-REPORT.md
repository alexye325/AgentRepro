# Public package verification

The public test suite ran in a clean directory on **Node.js 24.22.3**. It discovered 255 tests. **254 passed, 0 failed, and 1 was skipped** in 39.837 seconds. The skipped test compares the original #71611 scripts and configuration against the upstream issue. Those fixtures are excluded pending confirmation of redistribution rights.

[Raw test output](acceptance/public-release.txt) · [Original verification report in Chinese](FINAL-TEST-REPORT.zh-CN.md)

## Offline checks

The original 14 SDK captures rebuilt the saved JSON and Markdown summaries byte for byte. The parallel and serial acceptance batches each contained 12 captures. Their summaries matched the saved files. Four targeted retries matched their recorded structured results. The historical #71611 TUI results also matched.

The release review checked the SDK archive licenses, attribution, checksums and workflow configuration. The recorded test counts come from the public source verification run. The English edition changes documentation and its checksum manifest only. Hosted CI results are available on the [Actions page](https://github.com/alexye325/AgentRepro/actions) when a run has completed.
