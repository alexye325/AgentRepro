# 本轮环境判定

宿主直跑仍禁止。stage/isolation.txt 和每次 .gate 证明本轮子环境门禁通过。见 RUN-LINUX.md。下文为原全局预检。

---

# 本地预检 · BLOCKED

node preflight.js 仅启动本地合成 Node 服务。预检输出为 preflight-output.json，退出码 2 表示未达到真实执行准入条件。预检不会安装、定位执行或启动真实 CLI。

| 检查 | 结果 |
|---|---|
| matrix | PASS |
| isolatedVersionDirectories | BLOCKED |
| targetDigestFormat | BLOCKED |
| runtime | PASS |
| loopbackResponses | PASS |
| networkIsolation | NOT VERIFIED |
| integrity-normal | PASS |
| workspace-normal | PASS |
| environment-normal | PASS |
| reaped-normal | PASS |
| mcp | PASS |
| rawCapture | PASS |
| syntheticReport | PASS |
| expected-normal | PASS |
| integrity-invalid | PASS |
| workspace-invalid | PASS |
| environment-invalid | PASS |
| reaped-invalid | PASS |
| expected-invalid | PASS |
| integrity-timeout | PASS |
| workspace-timeout | PASS |
| environment-timeout | PASS |
| reaped-timeout | PASS |
| expected-timeout | PASS |
| separateRuns | PASS |
| realReporting | BLOCKED |
| targetBinaryAndSharing | BLOCKED |

回环响应探针只绑定 127.0.0.1，实际端口 39709，关闭后复连被拒绝。该探针只覆盖本地模拟服务。未修改网络设置，未对公网发起请求，不能证明环境已限制出站。环境变量白名单仅对子进程启动时实际观测的空键集成立。进程关闭后以信号 0 检查 PID 已消失。

准入条件包括可审计的版本来源与独立目录、逐文件摘要核对、共享设置的官方依据与生效证据、明确的出站隔离、REAL 与 SYNTHETIC 分离的采集和报告验收、独立审查及另行授权。仅提供摘要字符串无法证明二进制已核验。当前缺少真实执行器，预检会保留阻塞。
