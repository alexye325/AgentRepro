# Reproduction results

## Codex #65857

The scripted model requests big_output with 9,000,000 ASCII bytes, then weather for Oslo. The SDK process logs attempted writes and callbacks. The reviewer matches MCP replies by process and JSON-RPC ID, then checks the corresponding Responses tool outputs by call_id.

| Codex CLI | Sharing | Original three trials | Follow-up |
|---|---|---|---|
| 0.172.0 | Default, off | One success, two missed triggers | Two successes |
| 0.173.0 | Default, on | Three closed chains | — |
| 0.174.0 | Default, on | Three closed chains | — |
| 0.174.0 | Explicitly off | Three successes | — |

The six failed trials logged an 8 MiB line-limit warning and reported Transport closed for both calls. The SDK received only the first call. Its attempted response line measured 9,000,177 bytes before LF. All six successful trials used 9,000,073-byte lines and returned Oslo: 21C from the same server instance.

The handshake also differed. Failed trials started with server/discover and successful trials started with initialize. The experiment cannot isolate the effect of connection sharing from the protocol path. An EPIPE callback leaves the actual number of bytes delivered unknown.

## Reading the verdicts

- **BOTH_OK** means both calls reached the same SDK instance and the weather result came back. The model may receive a shortened first result.
- **CLOSED_CHAIN** requires a line-limit warning, two transport errors and evidence that the SDK never received the second call.
- **NOT_EXERCISED** means the large response was never triggered. The first request may arrive before tool discovery finishes.
- **INCONCLUSIVE** indicates insufficient evidence. **TIMEOUT** indicates an expired deadline.

During release verification, 11 of 12 parallel trials and 4 of 12 serial trials missed the trigger. The serial trials otherwise produced four successes and four closed chains. Retrying only the four missed positions yielded two successes and two closed chains. These selected retries cannot estimate the probability of reproduction.

[Original SDK evidence](sdk-case/results.json) · [Serial results](acceptance/serial/results.json) · [Detailed report in Chinese](TEST-REPORT.md)

## Codex #71611

Internal trials used the Codex CLI 0.180.0 interactive TUI in tmux. In three SIGKILL and three SIGTERM trials, the wrapper became a zombie while the reparented Python process kept its original pipes and answered the next call. After the Python process was killed, the next two calls in each trial returned Transport closed.

The wrapper was already absent at the first sample 400–401 ms after the orphan was killed. The evidence supports a temporary zombie state. All three normal shutdown controls cleared the tracked processes. The exact shutdown mechanism remains unconfirmed.

The public package omits the original fixtures because redistribution rights are unconfirmed. Review the nine saved trials with `node lab/compare71611.mjs 0.180.0`.

[Captured results](case71611/tui/results.json) · [Detailed report in Chinese](REPORT-71611.md)
