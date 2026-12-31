# AgentRepro

Reproduce Codex CLI tool failures on Linux and inspect the evidence offline.

[Quick start](#quick-start) · [Installation](INSTALL.md) · [Results](RESULTS.md) · [Release notes](RELEASE-NOTES.md) · [MIT license](LICENSE)

AgentRepro pairs a real Codex CLI with a local scripted Responses API and an MCP server. The first supported case asks a simple question: after a tool returns 9,000,000 bytes of text, can the same server still answer a weather query?

In the original trials, Codex CLI 0.173.0 and 0.174.0 logged an 8 MiB line-limit warning under their default settings. Both tool calls failed with `Transport closed`, yet the CLI exited with code 0. With connection sharing disabled on 0.174.0, the follow-up returned `Oslo: 21C` in all three trials.

## Quick start

Use Node.js 24 and GNU coreutils in a fresh copy of the repository. Offline review requires no API key, network access, npm installation, or Codex binary.

```bash
sha256sum --quiet -c SHA256SUMS
node --version
node lab/sdk-compare.mjs
node lab/sdk-export.mjs sdk-case/runs/sdk-4.json inspect-4
grep 'MCP stdio line exceeds' inspect-4/stderr
```

The comparison rebuilds the results from 14 captures. Expect six `CLOSED_CHAIN`, six `BOTH_OK`, and two `NOT_EXERCISED` rows. The last command prints the warning from a real 0.173.0 run. Export directories must be new.

Compare that failure with a successful run on 0.174.0 with sharing disabled:

```bash
node lab/sdk-export.mjs sdk-case/runs/sdk-10.json inspect-10
grep -o 'Oslo: 21C' inspect-10/request-2
```

## Case coverage

| Upstream issue | What you can do in v0.1.0-alpha |
|---|---|
| [#65857 · Large MCP responses](https://github.com/openai/codex/issues/65857) | Reproduced with real Codex CLI releases. Review the evidence offline or rerun all four configurations in Bubblewrap. |
| [#71611 · Wrapper exits while its child keeps serving](https://github.com/openai/codex/issues/71611) | Reproduced internally in the Codex CLI 0.180.0 interactive TUI. Review the saved observations offline. Independent reruns are unavailable because redistribution rights for the original fixtures remain unconfirmed. |

## Run the tests

Run `node --test` in a working copy. Tests refresh synthetic snapshots. The public suite includes one conditional skip for the unavailable #71611 fixtures. See [verification results](FINAL-TEST-REPORT.md).

For real CLI trials, follow the [isolated installation guide](INSTALL.md). The runner uses a disposable home directory and a loopback-only model endpoint. Keep raw transcripts private until you have checked them for sensitive information.

## Project

[Progress](PROGRESS.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

AgentRepro is independently maintained. The #65857 fixture comes from [Koobi33/seams-lab](https://github.com/Koobi33/seams-lab/tree/de24a3c4515d912dcbfc6b63fcab3329290fce51/repro/codex-mcp-8mib). Historical reports and some captured output retain their original Chinese text.
