# AgentRepro v0.1.0-alpha

#65857 已在真实 Codex CLI 上成功复现，本版正式支持离线复核与隔离复跑。#71611 的核心现象已在内部 Codex CLI 0.180.0 交互式 TUI 环境复现。原始材料的再分发许可尚未确认，公开版暂不提供独立复跑，仍可离线复核已有证据。当前安装、测试和证据入口见 [README](README.md) 与 [验收报告](ACCEPTANCE.md)。以下为历史工作记录。


# 当前版本 · SDK v2 复现

真实 CLI 实验入口为 lab/run.mjs --sdk，原始案例为 lab/sdk，证据复核为 lab/sdk-compare.mjs。离线报告采用记录中的运行环境。版本、来源、实测结果与证据限制见 TEST-REPORT.md。以下为历史阶段记录。

---

# Linux 集成实验

新增最小挂载隔离门禁、三个发行版摘要、只读 MCP 夹具、回环 SSE 模拟器、24 次矩阵执行器、独立离线判定与 Markdown 对照表。修正命名空间路由、工具声明和截断识别。新增五项离线测试。旧模块保持原样。

---

# Phase 1.2 变更说明

基线为 master 的 76ae980，保留四个核心模块。新增 src/evidence.js 集中处理合成响应序列化、摘要和本地回放身份。

- P0 将 1 MiB 单一参数升级为分离的请求和响应长度。schema 3 推荐用于新案例。保留 schema 2 输入兼容。验证 1 MiB、8 MiB 前后各一字节、8 MiB 本身及 9 MiB。
- P1 批次去重忽略时间戳，加入 nonce 与案例摘要检查，分开表示完整性与独立性。
- P1 识别连接创建和关闭，保留错误来源，阻止仅靠 generation 推断重连。
- P1 默认分享报告移除原始 JSON，以局部别名保留关联。
- 原 38 项测试随协议迁移。针对旧测试中允许改时间戳通过、直接展示原始字段的断言改为拒绝重放和安全展示。新增 frame.test.js 11 项、hardening.test.js 8 项。

未取得独立审查报告原文，本次范围按用户给出的 P0/P1 清单确定。不能宣称已与原报告逐项核销。

## Phase 1.2.1

- P0 追加 responseLineBytes 和纯函数 wouldExceedLineLimit。报告分列正文、行、含 LF 的帧及帧摘要。8 MiB 比较仅针对 LF 前行字节，包含同一行此前缓存的字节。
- P1 分析器在每次返回时保存该实例的关闭观测状态。判定器拒绝仅按错误标签推断关闭链或同连接恢复。保留原有正例并补入第二次调用期间的关闭事件。
- 新增 9 项独立测试，涵盖实际序列化行、缓存、转义、非法参数及四种生命周期反例。所有结果仅用于合成模型。

## Phase 2

新增独立的同步字节流读取器、16 项合成测试和 SOURCE-MAPPING.md。wouldExceedLineLimit 在 pendingLineBytes 超出 maxBytes 时由返回 true 改为抛出 RangeError，原测试同步修订。合法域保持严格大于判断。无新增依赖。

## Phase 2 源码复核修订

空填充按 EOF，读异常保留缓存并返回 null。解析前取走 pending，移除单个尾 CR，新增 decodeBytes 观察字段。补充空读、异常尾行、读取失败、跨块 CRLF 和双 CR 测试。未改变行长和超限停止规则。

## Phase 2.1

修复空 Buffer EOF 未释放暂停迭代器的问题。保留自然完成行为。新增 tests/eof-cleanup.test.js，覆盖无尾行、有效尾行、畸形尾行、自然完成和多帧释放顺序。P1 因缺少 Rust 类型源码阻塞，解码及限长逻辑均未改动。

## Phase 2.2

新增 mcp-tool-result-validator.js 及 28 项测试。读取器新增 receiveToolResult，逐行分类并保留原始长度和摘要。原 receiveMessage 行为和 92 项旧测试保持不变。报告与判定引擎未自动接入新接口。

## Phase 3

新增 local-server、async-stdio、registry、simulate 及集成测试。保留四个分析模块与原 120 项测试。扩展读取器暂停信号和重复键检测，补充非文本块及注解检查。归档包含本次完整执行的 14 份合成事件记录。

## Phase 3.1

修正 N 的正式报告假阳性。新增 integration-evidence.js，将运行器的最终判定收敛到 verdict。保留可用帧元数据，改用结构化故障分类。范围外响应按 ID 消费，通知不消费。超限测试不再假设系统管道切分位置。补充进程启动及输入校验、异常注入、17 项回归测试与 28 份可复核样例。历史版本保留在 phase3-local-integration。

## Phase 3.1.1

仅调整 verdict-engine.js 的判定顺序，防止集成不确定故障、超时和证据缺失掩盖基础事件错误。新增 tests/precedence.test.js 八项反例，保留原 155 项。更新 README 的 example.js 说明。

## 综合验收

保留 3.1.1 修订，补强跨进程关联、代次隔离和退出证据。增加运行隔离、写入遥测与原始双流采集、逐事件摘要链、离线验证器和篡改测试。新增回环预检、24 次只读计划、六份合成证据、机器可读预检及原始输出。未增加外部依赖。
