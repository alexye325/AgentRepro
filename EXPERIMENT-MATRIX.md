# AgentRepro v0.1.0-alpha

#65857 已在真实 Codex CLI 上成功复现，本版正式支持离线复核与隔离复跑。#71611 的核心现象已在内部 Codex CLI 0.180.0 交互式 TUI 环境复现。原始材料的再分发许可尚未确认，公开版暂不提供独立复跑，仍可离线复核已有证据。当前安装、测试和证据入口见 [README](README.md) 与 [验收报告](ACCEPTANCE.md)。以下为历史工作记录。


# #65857 SDK v2 实测矩阵

主试验每组 3 次，最多 3 个隔离实例并行。所有轮次按顺序请求 big_output(9000000)、weather(Oslo)、done。每轮新建 HOME、会话和进程。下表由原始记录离线复核。工具行长度不含 LF，完整帧另加 1 字节。未发送时长度留空。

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

机器记录在 sdk-case/matrix.json。extra-1、extra-2 是串行追加记录，不覆盖主试验。pilot 为采集调试，排除在统计之外。根目录 matrix.json 保留旧手写服务的 24 次计划输入，执行记录见 stage/，与本轮分开。
