# AgentRepro v0.1.0-alpha

#65857 已在真实 Codex CLI 上成功复现，本版正式支持离线复核与隔离复跑。#71611 的核心现象已在内部 Codex CLI 0.180.0 交互式 TUI 环境复现。原始材料的再分发许可尚未确认，公开版暂不提供独立复跑，仍可离线复核已有证据。当前安装、测试和证据入口见 [README](README.md) 与 [验收报告](ACCEPTANCE.md)。以下为历史工作记录。


# 当前版本 · SDK v2 复现

真实 CLI 实验入口为 lab/run.mjs --sdk，原始案例为 lab/sdk，证据复核为 lab/sdk-compare.mjs。离线报告采用记录中的运行环境。版本、来源、实测结果与证据限制见 TEST-REPORT.md。以下为历史阶段记录。

---

# 本轮交付

真实 CLI 的独立执行入口为 lab/run.mjs，离线汇总为 lab/compare.mjs，详见 RUN-LINUX.md。原 src 下的合成验证与判定模块保留。旧的模拟器不会启动真实 CLI。

---

# 综合验收 传输证据模型

## 输入与接口

validateCases(list) 校验已解析 JSON，拒绝未知字段、重复 ID 和任意执行参数。schema 3 分别指定 requestPayloadBytes、responsePayloadBytes，均为 1 至 16 MiB 整数字节。16 MiB 是本地案例资源上限，此上限与下述 stdio 行限制分别检查。兼容 schema 2 的 payloadBytes，同时作为两个计划值。版本 synthetic-v1，fixture echo，steps 限 1 至 10 个 echo，repeat 1 至 10，timeoutMs 100 至 60000。旧记录缺失证据不自动补全。

analyze(spec,run) 保留原始事件并给出逐调用测量。verdict(spec,run) 返回判定。auditBatch(spec,runs) 返回内部批次证据。report(spec,runs) 生成脱敏 Markdown。仅支持普通 JSON 数据和串行调用。

## 帧与字节

请求按 call.payload 的 UTF-8 字节计量，响应正文按成功 return.output 的 UTF-8 字节计量。等长 echo 还校验内容相同。不同长度的合成响应只校验长度，不证明业务内容正确。无成功返回时不推算响应长度。

responseFrame(id,output) 将下列结构按示例键序用 JSON.stringify 紧凑编码，末尾追加单个 LF（0x0a），无 BOM 或 CR。返回 UTF-8 Buffer。

```json
{"jsonrpc":"2.0","id":7,"result":{"content":[{"type":"text","text":"x"}]}}
```

measureResponse 对同一 Buffer 计算 responseFrameBytes 和 responseFrameSha256，均含 LF。正文长度不计 JSON 转义或外层结构。数字 id 7 和 ASCII x 的固定开销为 74 字节，其他输入需重新实测。测试同时固定正文长度和帧长度两组目标，独立拼接期望字节并核对摘要。该序列化只描述本项目合成帧。真实发送、bytesWritten、错误响应帧采集均为 NOT IMPLEMENTED。

## 身份与信任

| 数据 | 来源 |
|---|---|
| caseId、步骤、计划长度 | 案例文件，run.caseId 必须匹配 |
| runId、事件、实例、错误来源 | 合成记录输入 |
| identity.executionNonce | replay 每次回放调用 Node randomUUID，覆盖外部传入 identity |
| caseFileSha256 | 回放器对完整案例文件原始字节计算 SHA-256 |
| binarySha256 | 回放器对当前 process.execPath 的 Node.js 文件计算 SHA-256 |
| environmentFingerprint | 对平台、架构、内核 release、Node 版本组成的有序 JSON 数组计算 SHA-256 |

批内重复 runId、nonce 或规范化事件摘要使后续记录 INVALID。按键排序并忽略 startedMs、atMs、事件 runId。相同轨迹的独立执行可能误报，改写其他事件字段可能漏报。complete 要求身份齐全、案例摘要一致、数量符合、结果可分类。普通 JSON 可伪造，independenceVerified 固定为 false。跨批次去重、可信执行证明、真实目标二进制采集均为 NOT IMPLEMENTED。

## 串行状态与归因

request → response → call → return → request（提交输出）→ response（下一次工具调用或 done）→ exit。requestId 配对 API，call_id 关联工具分派与提交，MCP 返回以 instance、connection、generation 和带类型的 id 匹配。timeout 必须匹配等待中的调用、runId 及时间差。进程 exit 与 connection_close 独立。

实例登记含首次调用 openedFor，connection_open 必须先于使用。重连必须先关闭旧实例，再打开同一逻辑连接的新实例，代次递增。缺少生命周期、错误来源不明或冲突均不能证明恢复。tool_error 对应 tool，transport_error 和 closed 对应 transport。closed 是调用错误标签，不能代替关闭事件。仅支持两次调用的恢复或连续关闭错误。正常完成还要求步骤齐全、最终响应和退出码 0。八类结果和优先级见 src/verdict-engine.js。

默认事件继承运行 source，显式混用 SYNTHETIC 与 COLLECTOR 为 INVALID。仅声明 COLLECTOR 的合法记录为 INCONCLUSIVE。真实采集器、来源认证、并发、真实进程计时为 NOT IMPLEMENTED。

## 分享边界

原始事件仅供本地分析。分享报告以白名单输出固定标签、步骤、判定、字节数、帧摘要和运行内别名。无效事件隔离。请求、调用、实例及 RPC 的别名保留同一运行内的对应关系。原始 ID、路径、载荷、异常名及身份字段不导出。长度和摘要可揭示相同内容或支持猜测，分享前仍须评估敏感性。

## 1.2.1 行长与关闭证据

依据用户提供的[固定版本源码摘录](https://github.com/openai/codex/blob/3ce8141ab3590a1afb0e5845e2e1e90647f36910/codex-rs/rmcp-client/src/bounded_stdio_transport.rs)建立离线合成模型。本轮未访问该链接或运行 Codex。

responsePayloadBytes 是未转义正文的 UTF-8 字节数。responseLineBytes 是序列化 JSON-RPC 的 UTF-8 字节数，不含末尾 LF。responseFrameBytes 等于 responseLineBytes + 1。responseFrameSha256 仍覆盖含 LF 的完整帧。正文内换行经 JSON 转义，计入行长度。

wouldExceedLineLimit(lineBytes, pendingLineBytes = 0, maxBytes = 8388608) 接收当前片段中 LF 前的字节数及同一行此前已缓存字节数。仅当两者之和严格大于上限时返回 true。整行调用时待处理字节数为 0。三个参数均为非负安全整数。实现用减法避免相加越界。模拟结果不自动生成 limit 事件或传输故障。

closed 是调用错误标签。CLOSED_CHAIN 要求同一实例两次 closed，来源均为 transport，并且最迟在第二次返回时已观察到该实例的 connection_close。按现有串行模型，两次派发时均需实例存活。稍后的清理关闭不追溯证明故障。closed 后同实例成功缺乏恢复依据，返回 INCONCLUSIVE。明确关闭后同实例成功属于矛盾证据，返回 INVALID。普通 transport_error 后未关闭的同实例成功仍可判定 SAME_CONNECTION。

## Phase 2 · SYNTHETIC 本地读取器

src/bounded-stdio-reader.js 新增独立的 BoundedStdioReader，每个实例对应一条同步 Buffer 输入流。状态为 open、eof、limit 或 invalid-input。上限拒绝为终态，与正常 EOF 通过 state 区分。原四个分析模块保持不变。详细逐项对应、接口示例、指标口径和源码核实边界见 [SOURCE-MAPPING.md](SOURCE-MAPPING.md)。

### 固定提交源码复核

空 Buffer 与迭代完成均按 EOF 处理。读取异常返回 null，保留 pending 和 open 状态。解析前取走缓存并仅剥离一个尾部 CR。带 LF 的解析错误跳过，EOF 尾行失败直接结束。具体类型反序列化仍以 Node JSON 对象近似。参见 SOURCE-MAPPING.md。

## Phase 2.1

P1 BLOCKED。receiveMessage 返回的对象尚未经过 MCP 类型校验。不能据此认定 JSON-RPC 合法。所需资料见 SOURCE-MAPPING.md。P2 已区分自然迭代完成与空 Buffer 提前 EOF，尾行处理先于迭代器释放。同步迭代器须自行提供 return() 才能执行主动清理。

## Phase 2.2 · SYNTHETIC 工具响应

validateToolResult(parsed, options) 接收已解析的 JSON。对同一 BoundedStdioReader 使用 receiveToolResult() 每次消费一行，返回 ACCEPTED_SUBSET、INVALID 或 OUT_OF_SCOPE。只有第一类带 id、texts 和 isError。已知该响应来自 tools/call 时可传 {expectedToolResult:true}，使缺 content 的普通结果也被拒绝。关联由调用方提供。下一次调用继续下一行，null 时检查 state。旧 receiveMessage() 仍是通用 JSON 对象读取入口，不执行协议验证。

responseLineBytes 包括末尾 CR，responseFrameBytes 包括 LF。responseFrameSha256 直接覆盖输入原始字节，保留空格和转义。EOF 尾行 includesLF=false，帧长 null，摘要只覆盖实收尾行。超限在解析之前停止，不生成虚构的完整帧摘要。详见 SOURCE-MAPPING.md。

## 交付偏好

AgentRepro 后续交付默认只回复完整源码归档（tar.gz）的下载链接。测试输出、文档和变更说明随源码打包。

## Phase 3 接口设计

- readTools(stream, observe) 异步生成器逐块喂给现有 BoundedStdioReader。暂时无块与 EOF 分开。超限抛出 LINE_LIMIT，流错误向调用方传播。
- Registry.issue(scope, request, call_id) 与 take(scope, id) 按连接、进程及带类型的 RPC id 一次性关联，核对原请求方法。
- simulate(plan) 启动固定 Node 子进程，模拟 Responses 串行请求、工具输出提交及最终响应。先排空 stdout，再依退出状态和协议事件判定。返回 SYNTHETIC 原始记录。无外部 API。

### Phase 3 实现与判定

simulate({name,mode,size,count,timeoutMs}) 用固定脚本和空环境启动每次实验独占的 Node 子进程。仅供仓库内受控计划使用，size 是 4 至 16777216 的正文 UTF-8 字节数。父进程独立生成 requestId、call_id、connection 和 instance，数字 RPC id 从 1 开始。实例 ID 绑定本次 stdout，实际 PID 另记。子进程以 tools/call 参数控制合成行为，stdout 只输出协议行（含专门构造的错误行），stderr 记录诊断及计划帧摘要。

readTools 通过 NEED_INPUT 暂停现有同步读取器，按异步迭代器的下一块继续，不将暂缺数据当作 EOF。每次只积累当前行，limit 终止，读取异常传播。子进程写块与父进程读块不保证一一对应。F 刻意拆开四字节字符并短暂停顿，测试断言实际首块位置。调度及管道合并可能影响此项复跑。

Registry 按连接、实例和保留类型的 RPC id 建立待处理表，检查原方法，完成即移除并保留已用键。错误 ID 不会完成原请求。只支持串行实验，不能检测对端使用完全相同键和合法外形伪造的结果。

run.events 为四模块可读取的规范化事件。traces 记录读块、帧、请求、模拟输出提交、最终响应和进程关闭。diagnostics 中 plannedBytes 不代表实际写出字节。Phase 3.1 以 run.events 重新判定，顶层 status 仅作复核。输出提交后继续消费至 EOF，故后到重复响应仍会推翻成功。协议错误保留 INVALID，行超限和异常退出为 INCONCLUSIVE，超时关联到待处理调用，业务失败归入 tool_error。超限时无完整帧摘要，不伪造 exit code。子进程使用真实管道，Responses 层为内存模拟。原始事件并非完整管道抓包。大正文会保存在证据中，8 MiB 限制只针对读取器单行。

## Phase 3.1 · 正式集成证据

simulate 先验证名称、模式白名单、正文 4 至 16777216 B、次数 1 至 10 和单调用期限 100 至 60000 ms。仅 spawn 成功后写 connection_open。spec.integration=true 标记集成案例。run.events 中的 integration 记录按 seq 排序，kind 覆盖 spawn、frame、limit、fault、end。保留连接、进程实例、代次、响应与预期 ID、分类、原因、可用的原始帧长度和摘要。读取超限时只报告已见行字节，completeFrame 指本块能否看到 LF。未收齐时不推算完整长度或摘要。输入 traces 仅用于诊断。

analyze 分离基础事件并由 inspectIntegration 按顺序复核已发请求、带类型 ID、重复及孤立响应、帧完整性和进程结束。成功 echo 使用受控服务器的固定 JSON 编码核对帧摘要。未提供完整集成观察、顺序断裂或摘要不符不能得到 OK。保留 Phase 3 的 run-UUID 标记识别旧记录，旧记录缺少正式集成观察时需重跑。不能识别被人为移除全部集成标记并伪装成其他案例的记录。没有签名或可信采集器。

verdict 是单次运行的唯一判定入口。simulate 返回其结果，auditBatch.results 和 report 使用同一判定。批次仍额外检查重复运行和身份完整性，单次状态与批次完整性分开。集成样例未提供可信独立执行身份。报告不直接采用外部 status。无效记录仅展示白名单帧摘要与别名。

| 类别 | 状态 |
|---|---|
| PROTOCOL_INVALID、CORRELATION_INVALID | INVALID |
| WATCHDOG_TIMEOUT、已关联的调用超时 | TIMEOUT |
| LINE_LIMIT、IO_ERROR、SPAWN_ERROR、PROCESS_FAILURE、UNSUPPORTED_MESSAGE | INCONCLUSIVE |

结构和关联故障优先于其他集成故障，watchdog 优先于一般资源错误。OUT_OF_SCOPE 响应必须先匹配并消费请求，未匹配或重复仍为关联故障。通知不消费 ID。受控服务的协议子集、串行和本地进程限制不变。未验证完整 RMCP。

## Phase 3.1.1 判定顺序

已确认的集成 INVALID 先于基础事件 errors。两者均优先于集成 TIMEOUT、集成 INCONCLUSIVE 和证据不完整。随后沿用基础判定。集成回放已在 firstFault 内优先选取超时。原有显式调用超时仍按关联证据判断，不因缺失正常结束事件而降级。低优先级故障保留在 integration 中供复核。

## 一次性综合验收

实际起点 ad14570 已含 Phase 3.1.1 的优先级规则。保留原 163 项测试和四模块。增强跨代次、实例与预期 ID 的关联判定。当基础字段、顺序、关联确定无效，判定 INVALID 优先于 IO、启动、范围外及超时故障。缺少集成退出证据时保守判为 INCONCLUSIVE，明确调用超时沿用原逻辑。报告根据最终优先级显示原因。

simulate 每次建立独立临时目录及 config.json。固定本地脚本以 process.execPath、shell=false、env={} 启动。连接使用独立 UUID，generation 在每个新逻辑连接从 1 开始，注册表键包含代次。子进程退出与流关闭后清理目录。stdin、stderr 异常为本地故障注入。禁止将同一编号跨实例归因。当前测试验证注册表重连语义，真实 CLI 的重连策略仍未知。

collect(plan,root) 仅用于受控合成计划。父进程按块抓取原始字节，子进程用第四条本地管道报告写入进度。verify(dir,pinned) 独立读取持久化文件及事件，不执行采集器、CLI 或模型调用。详见 EVIDENCE.md。预检的 HTTP 服务只做回环连通与消息生成验证，主运行器仍用进程内 Responses 模拟。
