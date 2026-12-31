# AgentRepro

**v0.1.0-alpha · Linux x86-64 · Node.js 24**

AgentRepro 用本地脚本化 Responses 和 MCP 服务复核 Codex CLI 的工具调用故障。首个支持案例是 [#65857](https://github.com/openai/codex/issues/65857)。当 SDK 发出 9,000,000 字节文本后，后续的天气查询还能返回 `Oslo: 21C` 吗？

| 案例 | Alpha 范围 | 依据 |
|---|---|---|
| #65857 | 正式支持，真实 CLI 复现成功。支持离线复核与隔离复跑 | [原始实验](TEST-REPORT.md) · [本次发布验收](ACCEPTANCE.md) |
| #71611 | 内部已在 Codex CLI 0.180.0 TUI 复现。原始材料再分发许可尚未确认，公开版暂不提供独立复跑 | [历史观测与限制](REPORT-71611.md) |

[最终测试报告](FINAL-TEST-REPORT.md) · [发布说明](RELEASE-NOTES.md)

## 一分钟离线复核

在解包目录运行。需要 Node 24 和 GNU coreutils。无需 npm 安装、CLI、密钥或联网。清单对应原始发布包，先核验再运行会写入文件的命令。

```bash
sha256sum --quiet -c SHA256SUMS
node --version
node lab/sdk-compare.mjs
node lab/sdk-export.mjs sdk-case/runs/sdk-4.json inspect-4
grep 'MCP stdio line exceeds' inspect-4/stderr
```

比较器会从原始记录重建结果表。sdk-4 是 0.173.0 的一次关闭记录。查看 inspect-4 中的 SDK 帧、模型请求与 CLI 输出，再对照 sdk-10 的关闭共享配置。导出目录必须不存在。

- **CLOSED_CHAIN** 表示大调用和后续调用都返回 Transport closed，出现明确的超限关闭警告，SDK 未收到第二个调用。
- **BOTH_OK** 表示同一实例处理了两个请求，天气结果已回传。模型端可能只收到截断的大文本。
- **NOT_EXERCISED** 表示大响应未触发，不能算成功。TIMEOUT 与 INCONCLUSIVE 分别保留超时和证据不足。

## 自行复跑

按 [安装和隔离运行说明](INSTALL.md) 准备三个目标版本。请勿在宿主直接运行上游 run.sh 或目标 CLI。若没有可用的 Bubblewrap 隔离，限于离线复核。

[变更说明](RELEASE-NOTES.md) · [证据格式](EVIDENCE.md) · [安全](SECURITY.md) · [贡献](CONTRIBUTING.md) · [MIT](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)

本项目独立维护，与 OpenAI 无隶属关系。原始实验和验收均使用本地模型模拟器，未使用真实账号凭据。
