# Linux 隔离实验与复核

## 只读复核

在解包根目录运行下列命令。无需目标二进制、网络或密钥。compare 会重生成结果表，请使用工作副本。lab/inspect.mjs 可查看单条压缩记录的摘要。

```sh
sha256sum -c SHA256SUMS
node --test tests/linux-review.test.js
node lab/compare.mjs
node lab/inspect.mjs stage/runs/plan-10.json
node verify-all.js
```

完整 node --test 还会执行原项目的子进程和回环合成测试，并刷新其样例。node example.js 用于原 28 份合成记录。根目录旧 preflight.js 评估整个 Cloud 实例，不能代替每次实验内的命名空间门禁。旧 Linux 结果存于 stage/previous-linux.md，历史源码差异和归档摘要见 stage/baseline.diff 与 baselines.txt。

## 条件和安全范围

此次真实实验依赖 Linux x86_64、Node v24.22.3、Bubblewrap 0.12.0、GNU timeout、sha256sum 和可用的非特权命名空间。仅在满足条件的 Cloud 工作副本运行。不能直接在宿主 shell 运行 targets 下的二进制。禁止把系统 HOME、认证文件、模型密钥、代理、容器套接字或其他目录挂入实验。

lab/isolate.sh 使用独立 PID、网络、挂载等命名空间，禁止嵌套 user namespace，清空环境，去掉 capabilities，启用父进程退出回收和外层 90 秒期限。只读挂入 Node、少量依赖库、项目 lab 和 src、校验过的单版本 CLI；/home、/work、/tmp 是本次独占内存文件系统。无宿主工作区写入挂载。结果由父进程经 stdout 接收。lab/gate.mjs 在调用 CLI 前核对 PID/网络命名空间、只读路径、无宿主常用目录、环境变量白名单、有效权限和 NoNewPrivs。仅有 lo 且无 IPv4 路由后，向文档测试地址进行无路由验证，必须 ENETUNREACH；127.0.0.1 必须成功请求且端口随后释放。每次结果保留在 .gate 文件。未更改宿主网络配置。此结论针对该隔离子进程，不代表 Cloud 全局断网，也不证明内核绝对安全。代码和校验文件须来自可信副本。

## 复跑矩阵

发行包不随源码分发。目标版本来自 npm 的 @openai/codex Linux x64 发行包，记录了注册表返回的 dist.integrity 与 ELF SHA-256。该校验保证与保存的制品一致，不构成独立供应链签名验证。预备步骤仅在允许访问官方 npm 注册表的机器上进行，不运行包脚本，不全局安装。也可将已校验的 ELF 手动放入 targets/版本/codex，离线复跑。

```sh
bash lab/fetch.sh
bash lab/isolate.sh probe
bash lab/isolate.sh 0.174.0 identify
node lab/run.mjs stage/recheck > stage/recheck-log.txt
node lab/compare.mjs stage/recheck
```

输出目录须不存在。不要覆盖 stage/fetch.txt 或正式记录。下载器只提取对应平台的 bin/codex，未打包附带工具或插件。每个实例用临时配置启动，网络服务固定回环随机端口。每次先读 --version 和 features list，后以 exec --json --ephemeral --skip-git-repo-check --sandbox read-only 运行，禁止审批，只有合成本地只读工具会被请求。模型名仅作本地路由占位，未使用真实服务。每次内部 45 秒，三路并发，固定计划顺序。若门禁或包摘要不匹配应停止，禁止降级成宿主直跑。

## 证据字段与范围

stage/runs/plan-N.json 中 stdout、stderr、files.trace、files.frames-*、api[].body 均以 gzip + Base64 保存，附原字节长度和 SHA-256。分别为 CLI 输出、错误、测试工具日志、发送前的 MCP 帧副本与实际本地 HTTP 请求正文。api[].sent 是模拟器发送的结构化工具调用或最终消息。未保存认证头。每个 CLI 记录摘要在 stage/run-log.txt，门禁和记录摘要也见 results.json。独立复核请先另存可信的归档摘要。压缩包内的摘要不能证明主机可信。

记录类别 REAL_CLI_LOCAL_FIXTURES。CLI 是真实发行版，工具与模型均为本地模拟。关联依据为会话、调用步骤、Responses call_id、MCP _meta.callId、实例 UUID 和 JSON-RPC id。判定要求父进程收到三次 CLI completed、API 回传对应文本标记、服务端请求唯一、帧及回调匹配、最终 turn.completed 与正常退出。只接受正文前缀或明确的 Truncated tool output 提示。CLI 错误、缺少消息、截断造成标记缺失均不能自动推断连接关闭。原同步 bounded reader 不在真实 CLI 数据路径中，旧判定器用于历史合成数据。专用审计器 lab/review.mjs 处理本轮独有的 CLI 事件格式。未直接观测内部 Rust 读缓冲、操作系统对端读取量或真实模型行为。
