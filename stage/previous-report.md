# AgentRepro · Linux 真实 CLI 阶段测试报告

**READY_FOR_REVIEW。24 次正式对照均完成，在本次条件下未复现 Issue #65857 所假设的连接关闭及后续调用失败。**

12 次 9,000,000 字节正文均超过此前模型使用的 8 MiB 行界限。发出前的 JSON-RPC 行为 9,000,073 字节，含 LF 为 9,000,074 字节。12 次第三步小调用均到达原 MCP 进程，CLI 均报告完成。另 12 次 8,000,000 字节对照也全部成功。0.174.0 的默认与关闭共享两组没有观察到结果差异。每格只有 3 次，不能排除低频故障。

## 重要区别

- **真实执行**。Linux x86_64，三个 @openai/codex 官方 npm 平台发行包。核对包 SHA-512、ELF SHA-256、CLI --version 及 features list。0.172.0 自报共享关闭，0.173.0 和 0.174.0 默认开启，0.174.0 显式关闭组自报 false。
- **本地夹具**。每次重新创建 Bubblewrap 命名空间、配置及会话。模拟器只在 127.0.0.1 提供 Responses SSE，按小、目标、小顺序发出只读工具调用。未使用真实模型服务或 API 密钥。仅下载发行制品时访问 npm 注册表。未使用预装的 alpha 候选。
- **确实有截断**。24 次目标结果都有 CLI 截断提示，展示块含提示为 1,048,536 字节，下一次请求中目标文本块为 11,988 字节。不能由工具成功推断全部正文送达模型。不能用显示截断替代连接中断证据。
- **实验局限**。固定工具、同一轮内三次串行调用、单一纯文本块、重复 ASCII 字符、后备模型元数据、本地模拟输出。服务进程 UUID 一致不证明 Rust 内部连接对象恒定。未关联固定 Rust 提交与发行版，未独立核验 Issue 全部原始条件。真实实验未通过旧模拟读取器，不能从本次观测推出真实限长阈值。

## 执行与修正

首轮试跑错误地拼接了工具名；第二轮命名空间正确，但只读性质没有声明，CLI 拒绝审批。根据模拟服务固定只读、无外部操作的行为补充工具元数据，保留只读沙箱和禁止审批策略。第三次试跑通过。三份 pilot 记录不计入 24 次。正式数据的初次分析因缺少对明确截断前缀的处理而保守判为证据不足。修正后保留正文标记、原始帧摘要、调用 ID、进程与后续回传等检查，使用相同记录重新核验。

Node.js v24.22.3，完整 node --test 共 190 项，190 通过，失败、取消、跳过均为 0，耗时 25,493.914082 ms。包括原 185 项与新增的会话唯一性、证据篡改、缺少后续、错误关联及超时回归。独立检查 28 个合成场景和六份历史证据也通过。完整输出见 test-output.txt、SYNTHETIC.md、stage/offline-check.jsonl。

## 下一步

先独立检查 plan-10 及 plan-22 的帧、CLI 输出和后续调用链，再对照原问题的准确发行构建、工具返回形态、配置及是否跨轮，选择单一差异因素追加验证。当前结果不能宣称缺陷已排除或已修复。

# AgentRepro · Linux Codex 实测对照

真实 CLI，离线 Responses 模拟器和合成 MCP 服务。每次独立命名空间，顺序为小响应、目标响应、小响应。

在 24 次执行中，24 次满足三次调用完成且使用相同 MCP 进程的判据。目标调用的 CLI 截断标记出现 24 次。日志中观察到限长警告 0 次。

| CLI | 设置 | 实测共享开关 | 目标正文 B | 行 B | 帧 B | 三次成功且同进程 | 第三次成功 |
|---|---|---|---:|---:|---:|---:|---:|
| 0.172.0 | default | false | 8000000 | 8000073 | 8000074 | 3/3 | 3/3 |
| 0.172.0 | default | false | 9000000 | 9000073 | 9000074 | 3/3 | 3/3 |
| 0.173.0 | default | true | 8000000 | 8000073 | 8000074 | 3/3 | 3/3 |
| 0.173.0 | default | true | 9000000 | 9000073 | 9000074 | 3/3 | 3/3 |
| 0.174.0 | default | true | 8000000 | 8000073 | 8000074 | 3/3 | 3/3 |
| 0.174.0 | default | true | 9000000 | 9000073 | 9000074 | 3/3 | 3/3 |
| 0.174.0 | off | false | 8000000 | 8000073 | 8000074 | 3/3 | 3/3 |
| 0.174.0 | off | false | 9000000 | 9000073 | 9000074 | 3/3 | 3/3 |

## 逐次结果

| 计划 | 判定 | CLI 目标文本 B（含提示） | 模拟 API 目标文本块 B | 毫秒 |
|---|---|---:|---:|---:|
| plan-1 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7277 |
| plan-2 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7212 |
| plan-3 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7051 |
| plan-4 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7784 |
| plan-5 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7791 |
| plan-6 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7498 |
| plan-7 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9577 |
| plan-8 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9657 |
| plan-9 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9479 |
| plan-10 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9845 |
| plan-11 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9762 |
| plan-12 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9595 |
| plan-13 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9656 |
| plan-14 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9354 |
| plan-15 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 9072 |
| plan-16 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 8667 |
| plan-17 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 8624 |
| plan-18 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 8468 |
| plan-19 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7352 |
| plan-20 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 7037 |
| plan-21 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 6781 |
| plan-22 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 6852 |
| plan-23 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 6609 |
| plan-24 | THREE_OK_SAME_PROCESS | 1048536 | 11988 | 6481 |

目标文本块指下一请求中对应 function_call_output 的第二个 input_text，不含耗时说明。范围 11988–11988 B。计时覆盖隔离内版本检查与本地实验，不能用作性能基准。

回调完成仅说明 Writable 接收了提交。帧文件是发送前副本。后续成功依据工具进程同一 UUID、请求关联、CLI 完成事件及下一次请求中对应的正文标记。不能证明客户端完整保留大文本或 Rust 内部连接对象从未更换。

## 发行制品摘要

~~~text
0.172.0 sha512-YJq6Wz3PFXV5LZ0OQc3/o+gpM3pLmQ/8n8uM2zF/m0O/8zED+uSPT8Ln1KGRrqR8Q6eon9YdWlhueAunVTZ+eg==
ad83b94c093f0cdd8176a6bc8005a461bdf23a759863e157d40f562b8a9d664d  targets/0.172.0/codex
0.173.0 sha512-1iXZmfXdp3fWRIAeqrExaXVubw695SpJS/HEMM7dfwTVkUdbGK1fVLkQIFT68HNwOAUkHZpvjEDargiRzNfBAg==
fd23df981d9e8453e0ce40dd40017ea0d171bc46d78e47dde3ce793ee31d9d63  targets/0.173.0/codex
0.174.0 sha512-QLkH+KleMFfkEZpVojdhbJkjSKpVi01CHu43KM8aeQ/prbp+6q1184cs061kFRdpSVI94xnKG85+iVfXAj0L8Q==
3ad531ae35b6619a9a6545d8d337aefb6efe9a63c7595da813a2c1e837944c1f  targets/0.174.0/codex
~~~
