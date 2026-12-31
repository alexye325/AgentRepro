# 当前版本 · SDK v2 复现

真实 CLI 实验入口为 lab/run.mjs --sdk，原始案例为 lab/sdk，证据复核为 lab/sdk-compare.mjs。离线报告采用记录中的运行环境。版本、来源、实测结果与证据限制见 TEST-REPORT.md。以下为历史阶段记录。

---

# 本轮证据边界

三个发行版的 CLI 结果已实测，但未验证相应 Rust 源码提交与二进制的对应关系。原固定源码的本地模型和发行版实验需要分开解释。

---

# Phase 3.1 · SYNTHETIC 行为对照

[目标文件，固定提交 3ce8141](https://github.com/openai/codex/blob/3ce8141ab3590a1afb0e5845e2e1e90647f36910/codex-rs/rmcp-client/src/bounded_stdio_transport.rs)

本表逐项对照用户提供的固定提交常量及两个函数。未联网或运行 Rust。

| Rust 对照点 | Node.js 本地模型 | 验证边界 |
|---|---|---|
| receive_message() | receiveMessage() 每次返回一个对象，终态返回 null | 逐条拉取，不预取下一块 |
| fill_buf() | 仅当当前 Buffer 用尽时调用同步迭代器 next() | 空 Buffer 或 done 表示 EOF，读取异常返回 null 并保留 pending。未模拟异步等待 |
| pending_line | 私有 Buffer 按需倍增，上限 8388608，按原始字节复制 | 跨块 UTF-8 在完整行到达后解码 |
| content_len | 从当前偏移到首个 LF，或当前块末尾 | CR 计入，LF 不计入 |
| MAX_MCP_STDIO_LINE_BYTES | 当前片段字节数严格大于 8388608 减已缓存字节数才拒绝 | 合法域与 saturating_sub 相同。非法 pending 大于上限抛 RangeError |
| consume() | 非超限时偏移增加 contentLen 加存在的一个 LF | 同块余帧保留。超限片段不推进偏移，释放输入并永久停止。超限不调用 consume |
| decode_pending_message() | 取走缓存、移除一个末尾 CR、严格 UTF-8，JSON.parse，仅返回非数组对象 | 本地跳过空白、畸形 JSON、错误编码和非对象，并报告分类。带 LF 解析失败后继续。未提供 RxJsonRpcMessage 的完整类型定义，未验证类型等价 |
| EOF | 非空 pending 最后解码一次，随后释放缓存 | 无 LF 不虚构帧长。尾行失败直接返回 null，不再读取 |

## 接口与资源

~~~js
import {BoundedStdioReader} from './src/bounded-stdio-reader.js'
const chunks = [Buffer.from('{"jsonrpc":"2.0","id":1,'), Buffer.from('"result":true}\n')]
const reader = new BoundedStdioReader(chunks, event => console.log(event))
console.log(reader.receiveMessage())
console.log(reader.receiveMessage(), reader.state)
~~~

观察回调同步执行，不要重入。chunkBytes 是原块长，pendingLineBytes 是本次追加前缓存，contentLen 是当前片段长度，lineBytes 是累计已见内容长度，frameBytes 仅在找到 LF 时为 lineBytes + 1，否则为 null。consumed 是该片段推进的偏移量。不要在消费结束前修改交出的 Buffer。

上限仅约束 pending 的有效字节和单次分配容量。当前输入块、扩容时的新旧内存、解码字符串、解析对象和调用方保留的日志另占内存。同步输入若持续产生空块或无有效消息的短行，调用可能一直等待。真实异步 I/O、取消与超时、完整 JSON-RPC 类型验证、Rust 差分测试均为 NOT IMPLEMENTED。

## Phase 2.1 对照范围

P1 BLOCKED。固定提交 3ce8141 的摘录仅展示 serde_json::from_slice 的目标类型 RxJsonRpcMessage<RoleClient>。本地工作区、源码归档和 Cargo 缓存没有匹配的 rmcp 定义或锁定版本。需要该提交 Cargo.lock 对应的 rmcp 源码，包含 RoleClient 关联类型、消息枚举、字段类型和反序列化实现。不能由函数签名推导字段组合。当前仅解码 JSON 对象，任意对象仍可能被接受。

P2 的 return() 属于 Node 同步迭代器清理。done 为真时不调用；空 Buffer 且未完成时先处理尾行，再由 finally 调用可用的 return()，释放暂停的生成器。终态不会重复清理。

## Phase 2.2 · 文本工具结果子集

用户给出的目标依赖为 rmcp 3.6.0，Git b11a40d889e022087d7f2b8cd23aa28e19ceaf5b。离线检查未找到 rmcp 源码、对应缓存或 Cargo.lock。版本与 Codex 提交的绑定、实际 Rust 类型和反序列化行为均未核实。以下是公开规范定位，未在本轮联网查阅。选择 2025-06-18 作为本地子集参考，不推定其等于目标依赖版本。

| 字段 | 本地规则及依据 |
|---|---|
| jsonrpc、method、params | [JSON-RPC 2.0 §§4–5](https://www.jsonrpc.org/specification) 版本为字符串 2.0，方法为字符串，参数为对象或数组。请求和通知不进入结果解析。 |
| id | [MCP Messages](https://modelcontextprotocol.io/specification/2025-06-18/basic/index) 字符串或整数。成功响应必须有 id。超出 JS 安全整数范围的成功结果不提取。JSON-RPC 错误允许 null id 作为范围外消息。 |
| result、error | JSON-RPC §5 互斥。错误 code 为整数、message 为字符串，data 未解释。禁止混入 method。拒绝响应混入 params 是本项目限制。 |
| content、isError | [CallToolResult](https://modelcontextprotocol.io/specification/2025-06-18/schema#calltoolresult) 必需的内容数组，未设置本地最小项数。空数组接受。可选布尔值 isError 缺省 false。业务失败不等于协议错误。 |
| type、text | [TextContent](https://modelcontextprotocol.io/specification/2025-06-18/schema#textcontent) 仅提取 type 为 text 的字符串，保留顺序。拒绝孤立代理项是本地 Unicode 限制。非文本块不深入验证，整条范围外。 |
| structuredContent、_meta、annotations | 同版 CallToolResult、Result、TextContent。结果 structuredContent、结果和文本块 _meta、文本块 annotations 只检查对象外形，不验证内部字段。 |

无请求关联时以 content、isError 或 structuredContent 作为工具结果提示，这是项目分类策略。无提示的普通结果保守归入范围外。范围外不保证整个消息合法。未校验所有扩展字段、重复键、Rust 数字精度、非文本块、方法参数及完整 ServerResult 枚举。空数组及字段组合与指定 rmcp 的一致性未验证。

## Phase 3 · 传输和补充验证

沿用 Phase 2.2 引用的 MCP 2025-06-18 schema。Annotations.audience 检查 user 或 assistant 数组，priority 为 0 到 1 数值，lastModified 仅查字符串。ImageContent 和 AudioContent 检查 data、mimeType 字符串。ResourceLink 检查 uri、name 字符串。EmbeddedResource 检查 resource.uri、互斥的 text 或 blob 字符串及可选 mimeType。未校验 Base64 内容、URI、时间格式或所有嵌套可选字段。基本结构不合法为 INVALID，通过的非文本块和未知字符串类型为 OUT_OF_SCOPE。

原始 JSON 行通过语法检查后扫描各对象作用域，对解码后相同的键保守拒绝，包括转义拼写。直接传入已解析对象时无法判断原始重复键。该策略是实验规则，未证实 Rust Serde 在所有结构中都相同。异步桥接沿用原限长函数和原始帧哈希。未实现完整 RMCP、初始化握手、真实模型网络协议或真实 Codex 执行。

## 本轮证据边界

Issue #65857、0.173.0 起的行为变化和共享设置影响均为用户提出的研究假设。未联网核实 Issue、发布记录、配置名或版本二进制。此前固定提交摘录只用于本地限长模型，不建立版本对应关系。Node Writable 回调、管道观察、回环 HTTP 结果只描述本次 Linux 合成环境。未测真实服务、Rust 实现、完整 SDK 或 Codex。环境指纹与哈希不能认证采集主机。
