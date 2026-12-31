# Third-party materials

The root MIT license applies to original AgentRepro code. It does not relicense third-party software, upstream material or captured external program output.

| Material | Source and attribution | Terms |
|---|---|---|
| Original #65857 fixture, including model, server, lockfile and upstream run script | [Koobi33/seams-lab, de24a3c](https://github.com/Koobi33/seams-lab/tree/de24a3c4515d912dcbfc6b63fcab3329290fce51/repro/codex-mcp-8mib), © 2026 Dmitrii Suchkov | [MIT](lab/sdk/LICENSE), unchanged |
| @modelcontextprotocol/core and server 2.4.0 | [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk), Model Context Protocol a Series of LF Projects, LLC and contributors | [Core](licenses/mcp-core.txt), [server](licenses/mcp-server.txt). Apache-2.0 with retained MIT contributions. Non-specification documentation CC BY 4.0. Original package archives unchanged |
| zod 4.6.7 | [Zod](https://github.com/colinhacks/zod), © 2025 Colin McDonnell | [MIT](licenses/zod.txt), unchanged |
| Codex CLI | [OpenAI Codex](https://github.com/openai/codex), external Linux targets 0.172.0–0.174.0 | Apache-2.0 per npm metadata. No CLI binaries included |

The SDK archives are in sdk-case/packages. Pinning information is in lab/sdk/package-lock.json. Platform packages in the upstream lockfile are not bundled. Node, Bash, GNU utilities and Bubblewrap are external prerequisites. No system libraries, tmux packages or Debian indexes are redistributed.

[Issue #71611](https://github.com/openai/codex/issues/71611) is cited for historical context. The issue text and supplied fixtures are excluded because their redistribution terms were not established. Internal reproduction succeeded using the Codex CLI 0.180.0 TUI. Independent reruns are unavailable in this public package. This project is independent and is not endorsed by OpenAI or the cited projects.
