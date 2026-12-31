# AgentRepro · Issue #65857 实验报告

**GO · 在本次隔离环境复现了原案例的连续失败。** Codex 0.173.0 和 0.174.0 默认配置各 3 次均记录到 8 MiB 关闭警告，随后 weather 均返回 Transport closed。0.174.0 关闭 mcp_connection_sharing 后，3 次均在原 MCP 实例收到 Oslo: 21C。结论限于下述版本、配置和观测方法。

| CLI 与设置 | 主试验 | 串行补测 | 结果 |
|---|---:|---:|---|
| 0.172.0 默认，共享关 | 3 | 2 | 主试验 1 次双成功、2 次未触发大响应。补测 2 次双成功 |
| 0.173.0 默认，共享开 | 3 | 0 | 3 次连续失败 |
| 0.174.0 默认，共享开 | 3 | 0 | 3 次连续失败 |
| 0.174.0 关闭共享 | 3 | 0 | 3 次双成功 |

主试验最多 3 个实例并行。sdk-1 和 sdk-3 首个 Responses 请求未列出 mcp__lab，首个调用返回 unsupported call，MCP 未收到 big_output。weather 仍成功。具体原因未核实。补测改变了并行度，单独统计。12 次主试验和 2 次补测共 12 次触发大响应，调试用 pilot 不计入。全部 CLI 均以 0 退出并打印 done，因此单看退出码会漏报。

## 复现依据

取自 [Koobi33/seams-lab 固定快照](https://github.com/Koobi33/seams-lab/tree/de24a3c4515d912dcbfc6b63fcab3329290fce51/repro/codex-mcp-8mib)。快照提交 de24a3c4515d912dcbfc6b63fcab3329290fce51，仓库 MIT，© 2026 Dmitrii Suchkov。快照与逐文件摘要见 sdk-case/source.json，原始许可和案例在 lab/sdk。目录历史和 [Issue 正文](https://github.com/openai/codex/issues/65857) 请求受限，未核实最初引入提交或讨论细节。复现依据为实际取得的案例和本地实验。

锁文件固定 @modelcontextprotocol/server、core 2.4.0，zod ^4 解析为 4.6.7，@openai/codex 0.174.0。按锁文件 SHA-512 校验并解包 SDK 依赖，无安装脚本。三版 Linux 二进制摘要见 stage/fetch.txt。原样使用 server.mjs 与 model.mjs，隔离启动器替代上游 run.sh，直接选择已校验二进制，分流日志，增加 SDK 字节采集。调用顺序为 call-0 big_output，参数 bytes=9000000，然后 call-1 weather，参数 city=Oslo，最后 done。模型按收到的工具输出数推进，无论前一步成功与否。

每轮 Bubblewrap 新建网络、PID、用户及文件系统隔离环境，空白 HOME，清空继承环境，禁用权限与嵌套用户命名空间。门禁只见 lo，外部文档地址探测为 ENETUNREACH，回环服务可访问并能释放。Responses 仅监听 127.0.0.1:4731。未使用真实密钥或模型。每轮 .gate 保存核查结果。

## 核心证据

6 次连续失败均出现以下完整警告正文。逐条时间戳见 sdk-case/warnings.txt，完整 CLI stderr 在每条原始记录中。

```text
WARN codex_rmcp_client::bounded_stdio_transport: MCP stdio line exceeds 8388608 bytes (node); closing transport
```

- 连续失败组从 server/discover 开始。SDK 生成 9,000,000 个 ASCII x，JSON-RPC 行 9,000,177 字节，含 LF 的帧 9,000,178 字节。写回调均为 EPIPE，随后 stdout-close，SDK 进程退出码 0。4 次另捕获 stdin-end。CLI 在两个不同 call_id 的回传中分别报告 lab/big_output 和 lab/weather 的 Transport closed。第二次调用没有到达 SDK。
- 双成功组从 initialize 开始。同样的正文对应 9,000,073 字节行、9,000,074 字节帧。两次请求均到达同一进程，首个输出包含 x 前缀，随后取得 Oslo: 21C。未证明模型端收到全部 900 万字节。其余 8 次无显式 SDK exit 事件，不能推断退出码。全部轮次在 CLI 结束后检查命名空间，排除采集器自身仅见 PID 1。
- SDK 输出在 stdout.write 调用前留存，表示尝试写出的完整帧。EPIPE 时实际送达长度未知。同步留存可能改变调度。上一轮手写服务 24 次未观察到连续失败。本轮共享设置与协商路径、帧结构共同变化，尚不能断言唯一根因、最早受影响版本或普遍复现概率。

## 可复核性

Node.js v24.22.3 全量测试 **207 项通过，0 失败，0 跳过，25.381 秒**。完整输出见 test-output.txt。首次新增测试假定一定捕获 stdin-end，有 2 项失败，保留在 sdk-case/initial-test.txt。复核后分别断言 6 条记录中的 EPIPE、stdout-close、exit 和各自实际出现的 stdin-end，未改动实测记录。

离线验证器按采集时操作系统、架构和 Node 版本重建报告。6 份历史记录复核结果与原输出逐字节一致。自动测试模拟不同版本标签，未另行宣称跨 Node 主版本实测。旧 24 份 CLI 记录和本轮 14 份记录均经离线比较。运行步骤见 README.md。

sdk-case/runs 与 supplement 保存 CLI 输出、时间、PID、退出状态、功能开关、配置、HTTP 请求体、SSE、MCP 原帧和事件。二进制以 gzip 和 Base64 保存并附 SHA-256。lab/sdk-review.mjs 按进程及 RPC ID 核对帧，再按 call_id 关联两轮工具输出。sdk-case/results.json 含文件摘要及各帧摘要。清单仅供完整性核对。

## 逐次结果

| 编号 | 版本 | 配置 | 共享 | 工具行 B | 关闭警告 | weather 到达服务 | 判定 |
|---|---|---|---|---:|---:|---|---|
| sdk-1 | 0.172.0 | default | false | 未发送 | 0 | 是 | NOT_EXERCISED |
| sdk-2 | 0.172.0 | default | false | 9000073 | 0 | 是 | BOTH_OK |
| sdk-3 | 0.172.0 | default | false | 未发送 | 0 | 是 | NOT_EXERCISED |
| sdk-4 | 0.173.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-5 | 0.173.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-6 | 0.173.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-7 | 0.174.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-8 | 0.174.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-9 | 0.174.0 | default | true | 9000177 | 1 | 否 | CLOSED_CHAIN |
| sdk-10 | 0.174.0 | off | false | 9000073 | 0 | 是 | BOTH_OK |
| sdk-11 | 0.174.0 | off | false | 9000073 | 0 | 是 | BOTH_OK |
| sdk-12 | 0.174.0 | off | false | 9000073 | 0 | 是 | BOTH_OK |
| extra-1 | 0.172.0 | default | false | 9000073 | 0 | 是 | BOTH_OK |
| extra-2 | 0.172.0 | default | false | 9000073 | 0 | 是 | BOTH_OK |
