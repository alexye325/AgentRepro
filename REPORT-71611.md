# AgentRepro · Codex #71611 交互式 TUI 复现报告

**内部 TUI 已复现，公开版暂不提供独立复跑。** 在真实 Codex CLI 0.180.0 中按原文向包装器发送 SIGKILL 的 3 次试验均复现。包装器成为僵尸后，Python 服务仍通过原管道应答。再终止该服务，同一会话的后两次调用均报 Transport closed。扩展 SIGTERM 组也观察到相同现象。正常退出组未见残留进程。

**结论边界**。无法确认“僵尸持续到线程结束”。6 次干预中，在孤儿进程被杀后 400–401 毫秒的首次采样中，包装器和旧管道均已消失，CLI 会话仍能接收提示。正常退出没有记录到 eof_exit，无法证明服务因 EOF 退出。实验未解释 npm 自行退出原因，也未验证数小时的累积、所有未来调用、子代理扇出或启动超时。

## 实测矩阵

| 包装器条件 | 次数 | 第二次 whoami | 再杀 Python 后第三、四次调用 | /quit 后残留 |
|---|---:|---|---|---|
| 原文 SIGKILL | 3 | 3 次同 PID、PPID 1 | 6/6 Transport closed | 0 |
| 补充 SIGTERM | 3 | 3 次同 PID、PPID 1 | 6/6 Transport closed | 0 |
| 正常退出 | 3 | 3 次同 PID、原 PPID | 未杀进程，未请求 | 0 |

每组内串行，三组并行，每次独立 Bubblewrap、tmux、临时 HOME 与 PID 命名空间。下面的 PID 只在对应记录内有效。时间是离散采样的观测值，并非精确的回收时刻。

| 运行 | CLI | 包装器 | Python | stdin / stdout inode | 包装器信号至最后 Z 采样 ms | 杀孤儿后首次采样 ms |
|---|---:|---:|---:|---|---:|---:|
| SIGKILL-1 | 19 | 83 | 86 | 59096 / 59097 | 2013 | 401 |
| SIGKILL-2 | 19 | 96 | 98 | 62858 / 62859 | 2085 | 400 |
| SIGKILL-3 | 19 | 75 | 86 | 63989 / 63990 | 1915 | 401 |
| SIGTERM-1 | 19 | 86 | 88 | 59112 / 59113 | 2008 | 400 |
| SIGTERM-2 | 19 | 90 | 92 | 62867 / 62868 | 2031 | 401 |
| SIGTERM-3 | 19 | 83 | 90 | 63401 / 63402 | 2012 | 401 |
| normal-1 | 19 | 90 | 92 | 59089 / 59090 | — | — |
| normal-2 | 19 | 86 | 88 | 62634 / 62635 | — | — |
| normal-3 | 19 | 86 | 88 | 63733 / 63734 | — | — |

## 证据如何关联

以 SIGKILL-1 为例。CLI PID 19 直接启动 sh 包装器 83，Python 86 第一次返回 pid=86 ppid=83。终止 83 后，在信号后约 40、300、1000 毫秒及第二次调用返回时，包装器均为 Z、PPID 19。CLI 的 fd 链接仍包含 Python fd 0、1 的 pipe:[59096] 与 pipe:[59097]。第二次返回 pid=86 ppid=1。终止 86 后，同一 TUI 连续两次显示 fake/whoami 的 Transport closed，原日志只出现一次 start 和两次 tools/call。

每次保存原始 /proc stat、命令行、管道链接、信号目标和时间、fake.log 文本、tmux 屏幕、HTTP 请求体与 SSE。离线验证同时检查 PID 与启动时间、同一管道 inode、工具输出与 Responses call_id、屏幕和日志。原始 Python 日志没有 Responses call_id，跨层靠串行顺序和实际返回的 PID、PPID 交叉核对，不推断两类 ID 相等。没有插桩修改原脚本，未采集逐字节 MCP 报文。正常退出依次发送 /quit 和 Enter，在 CLI 消失后采样三次，最后一次至少约 1.2 秒。判定限于跟踪的进程树。

## 来源与实验差异

- [Issue #71611](https://github.com/openai/codex/issues/71611) 的完整正文、三个原样提取的代码块在 case71611/tui/original。原文中的 /path/to 路径按字面挂载。config.toml 原样复制。实际系统为 Debian 13、Linux 6.18.64 x86_64，原文为 Linux 7.0。
- [官方发行页](https://github.com/openai/codex/releases/tag/rust-v0.180.0) 的 codex-x86_64-unknown-linux-musl.tar.gz 在提取前按 GitHub 资产 SHA-256 核对。发行包为 5e71d014a798f154f0bf569f7b3b580b6506ddc3981fadbe8c7947c9bb8ea008，单个普通文件提取后为 046cfe6da4cb02263537141873d63f8a7b457062aabc4a47d99a08c37ccec51b。隔离探针和每次试验均返回 codex-cli 0.180.0。
- tmux 3.5a-3 通过 Debian trixie InRelease 签名、Packages.xz 和 deb 摘要链核验，仅解包使用。准备阶段获取发行材料、Issue 和 tmux，实验的每轮门禁均只见 lo，外部地址无路由，只使用 127.0.0.1:4731 的本地 Responses，未接入凭据或真实模型。
- 命令以 codex --disable daemon_auto_start --no-alt-screen 启动，追加的 -c 参数只选择本地模型与提供方。探针确认 daemon_auto_start 从 true 变为 false。每次由 tmux 发送 call fake whoami。模型脚本只针对该提示请求 whoami，回显 CLI 实际返回的工具输出。标题请求单独处理，未按信号或版本注入错误。pilot-title、pilot-zombie 为调试样本，分别记录早期额外调用和读取僵尸 fd 的权限错误，排除在正式统计之外。
- 当前报告只使用 case71611/tui/runs 中的 9 份记录。0.174.0 exec 对照单列在 case71611/0.174.0。#65857 沿用原独立判定逻辑。共用启动器、版本门禁和摘要工具，两个场景分别核验证据。

## Alpha 限制

不纳入本版支持范围。没有确认 Issue 夹具的再分发许可，公开包排除正文及三个原件、目标二进制、tmux 包和系统索引。上文路径与流程描述历史内部运行。公开包仅支持历史证据复核，执行 node lab/compare71611.mjs 0.180.0。原件缺失时新运行预检阻断。此状态不改变既有观测。
