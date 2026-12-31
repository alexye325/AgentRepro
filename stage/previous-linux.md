# Linux 真实实验环境预检

**BLOCKED**

本轮仅运行 SYNTHETIC 探针。未启动 Codex、访问公网、安装软件或更改系统网络与安全配置。项目 d3a3e28092bb1aa429b8c58676b9344cc6d317bd 保持干净。预检独立目录 /workspace/linux-preflight，未创建真实运行记录。原始系统时间按环境返回保存，未对外校时。

## 系统与目标

Debian GNU/Linux 13 (trixie)，内核 Linux 6.18.64，x86_64，Node.js v24.22.3。PATH 中存在 /opt/codex/bin/codex，静态链接的 x86-64 ELF，320253624 字节。SHA-256 为 b8c20a7af7f4608bd02dea61981fa42de10e49101ae19bfa9bff1ed6bc400ec0。

二进制中可见 cli0.172.0-alpha.2 和 codex-mcp-client/0.172.0-alpha.2，提示可能为预发布构建。静态字符串不能确认 CLI 对外版本。未执行 --version，亦无可信发布摘要可供比对。见 inventory.txt、static.txt、markers.txt、candidates.txt。versions.txt 为空，表示严格字符串模式未命中。

| 正式版本 | 项目版本目录 | 可核验二进制及摘要 |
|---|---|---|
| 0.172.0 | 缺失 | 未确认，不能将预发布标记视作正式版 |
| 0.173.0 | 缺失 | 搜索范围内未找到 |
| 0.174.0 | 缺失 | 搜索范围内未找到 |

inventory.sh 列出检查范围。未检查凭据文件或打开浏览器资料。版本隔离未通过。项目根目录检查见 inventory.txt；独立探针以副本 matrix.json 检查，未改动原项目。

## 本地实测

- home-test.txt 显示新 HOME 和临时配置可用，子进程仅收到 HOME、CODEX_HOME、XDG_CONFIG_HOME、TMPDIR，退出后目录删除。MCP 子进程另以空环境启动。此方法可阻止环境变量继承，不保证同一系统用户无法读取其他目录。
- service-output.json 显示模拟 Responses 在 127.0.0.1:37245 响应，关闭后复连被拒。MCP 通过 stdio 工作，无需监听端口。正常样例观察到 stdout 106 字节和 stderr 120 字节，进程正常退出。正常、非法帧、超时记录均通过摘要链验证。首次独立运行缺少相对路径 matrix.json，保留 first-attempt 原始输出，复制项目原矩阵后重测，退出码 2 表示准入阻塞。
- exit-check.json 确认异常退出码 17、直接子进程已消失、临时目录已清理。超时样例 SIGKILL 后 PID 消失。只验证本轮直接子进程，不证明任意孙进程或脱离会话的进程全部可回收。原始文件在 synthetic-evidence 下。

## 网络与解除阻塞条件

network-policy.json 来自 Cloud 环境状态的网络策略字段。unrestricted 且 enforced，当前平台策略未强制阻断公网。回环绑定只能限制本地监听。命令存在和 seccomp 开启均不能证明出站阻断。本轮没有探测公网或更改命名空间、防火墙。其他隔离机制可行性未核实。

1. 后续经授权提供三个正式版的独立只读目录及可信发布摘要，核对二进制、版本绑定和共享开关实际支持情况。
2. 换用已强制禁外网且允许回环的隔离环境，取得策略生效证据。隔离用户文件与凭据挂载，再核验 HOME 和最小环境。
3. 补齐进程树级回收及真实记录隔离，验证异常孙进程清理与 REAL 报告，另行审查后再决定是否启动真实 CLI。本轮阻塞项不构成配置修改或执行授权。
