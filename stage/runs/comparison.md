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
