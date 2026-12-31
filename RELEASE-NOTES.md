AgentRepro v0.1.0-alpha supports offline evidence review and isolated reproduction of [OpenAI Codex #65857](https://github.com/openai/codex/issues/65857) on **Linux x86-64 with Node.js 24**. It uses a real Codex CLI, a local scripted Responses API, and an MCP server built with the TypeScript SDK v2. No API key or live model is required.

## What we reproduced

In the original SDK trials, Codex CLI 0.173.0 and 0.174.0 with default settings each logged an 8 MiB line-limit warning in all three runs. After the tool attempted to return 9,000,000 bytes of text, both the large call and the follow-up weather call reported `Transport closed`.

With MCP connection sharing disabled on 0.174.0, all three runs returned `Oslo: 21C`. On 0.172.0, one initial run and two follow-up runs completed both calls. The other two initial runs never triggered the large response.

[Read the original experiment report](https://github.com/alexye325/AgentRepro/blob/v0.1.0-alpha/RESULTS.md)

## Evidence and reliability

- Review captured CLI output, SDK frames, write callbacks, transport warnings, and tool results offline. Rerun the four configurations in Bubblewrap.
- The runner verifies CLI archive digests before extraction and runs SDK trials sequentially to reduce startup races.
- Missing pipe records no longer interrupt the entire comparison. Runs that demonstrably missed the trigger are marked `NOT_EXERCISED`. Missing evidence needed to establish success yields `INCONCLUSIVE`. Digest mismatches still block verification.

## Known limitations

Tool discovery can finish after the first request. The small sample sizes and differences in protocol negotiation limit conclusions about causality. Captured frames show what the SDK attempted to write. The number of bytes delivered before `EPIPE` is unknown. A zero CLI exit code alone cannot establish tool success. Hashes verify consistency with the recorded evidence.

We also reproduced the core behavior of [Codex #71611](https://github.com/openai/codex/issues/71611) internally in the Codex CLI 0.180.0 interactive TUI. The public package supports offline review only for this case. Independent reruns require original fixtures whose redistribution rights remain unconfirmed.

## Verification

The public test suite ran on Node.js 24.22.3. Of 255 tests, 254 passed, 0 failed, and 1 was skipped because it requires the original #71611 fixtures.

Download the attached `AgentRepro-v0.1.0-alpha.tar.gz` and its matching `.sha256` file. In the download directory, run:

```bash
sha256sum -c AgentRepro-v0.1.0-alpha.tar.gz.sha256
```

[Installation](https://github.com/alexye325/AgentRepro/blob/v0.1.0-alpha/INSTALL.md) · [Final test report](https://github.com/alexye325/AgentRepro/blob/v0.1.0-alpha/FINAL-TEST-REPORT.md) · [Third-party notices](https://github.com/alexye325/AgentRepro/blob/v0.1.0-alpha/THIRD_PARTY_NOTICES.md)
