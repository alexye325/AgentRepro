# 离线证据复核

在项目根目录执行 node verify-all.js。逐个核验时运行 node verify.js synthetic-evidence/目录名 预先保管的摘要。六份记录的清单摘要及原始文件摘要见下表，另存于 verification-output.jsonl。使用相同 Linux x64 Node.js v24.22.3 复核，因为报告包含运行时信息。验证异常会非零退出。

每份目录包含 raw-stdout.bin、raw-stderr.bin、normalized-events.jsonl、manifest.json、manifest.sha256 和 report.md。manifest 保存运行配置、进程 UUID、PID、Node 路径及 SHA-256、脱敏参数、系统和架构、开始及结束时间、退出、信号、截止和清理记录。开始与结束为执行器包围调用的 UTC 时间。运行事件和文件均为 SYNTHETIC。原始样例有环境路径与 PID，脱敏报告不输出原文。

- plannedBytes 来自子进程生成帧的计划。submittedBytes 来自 stdout.write 返回后的提交计数，callbackBytes 仅计成功回调。子进程将三者通过 fd 3 分开报告。缺少遥测记 null，中断时可能只收到部分计数。不会以计划值补齐实测。
- observedStdoutBytes 和 observedStderrBytes 来自父进程持久化的实际 Buffer。行和帧长度来自读取器。超限处停止，完整帧不可见时不猜测剩余字节。收到的字节不等于其他客户端已消费的字节。
- 事件哈希为 SHA-256(JSON.stringify(event)) 的 UTF-8 十六进制。链以 64 个零开始，第 i 行哈希为 SHA-256(JSON.stringify([i,previous,eventSha256]))。manifest 记录末端、事件数、四个文件的长度与原始摘要，侧文件包含清单原始字节摘要。验证器检查顺序、链、帧切片、判定、审计及重生成报告。
- 在参考摘要独立保存的前提下，可检测交付后变化。若文件、链和全部参考摘要同时被替换，本地自校验不能证明来源。没有签名或外部可信时间戳，不能证明主机可信。状态 INVALID 或 TIMEOUT 与证据完整性通过可同时成立。

## probe-normal · 86b3ab6c-7f21-470a-abb6-7be5800c48c9

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 106 | a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc |
| raw-stderr.bin | 120 | b550bbf682f372f9e56af5aac1372bb076ed5e540ab4a3e2d863a856b10c709f |
| normalized-events.jsonl | 5010 | cacf28e0367f6c16adbed27646503680e3eca9e87737d5e478f924dc7cd27bff |
| report.md | 827 | 2c69a966fea45e78baa7782ac5782989bc60f14f42440711b56af7bd813d18f7 |
| manifest.json | 3240 | d60978eaa69579ad34d0e02a66755d4aaae3fee080bf5bb13727f5921776eee8 |

## probe-invalid · e4ca6f96-d562-4441-9064-94c23b4a109f

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 124 | 6d2f69045970b44a319afad95252cd094765b34c76790d1ee530b8eb89985e4a |
| raw-stderr.bin | 120 | b550bbf682f372f9e56af5aac1372bb076ed5e540ab4a3e2d863a856b10c709f |
| normalized-events.jsonl | 6168 | b044ad6b21a07f84177bd5fd65ff2f2ed30c28ba011ed05c3313dfd279d3c0ab |
| report.md | 796 | cb7a1c7349e8055e02925a54aa6614e3896f1251dddc2d1c58c322f267c1a6c9 |
| manifest.json | 4045 | a4e99bbe4841f3184e532efcf6211703d3034dadb7893cc098b3e90416cdeac5 |

## probe-timeout · 18403b5f-d7f8-4eb5-b789-98e753e90dfa

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 0 | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 |
| raw-stderr.bin | 16 | e55d91974b0b1e857472bcd94317957c50d43416dc70c3dcda81762800cb110b |
| normalized-events.jsonl | 3041 | 2ebc48e27e8b41da624a1e16cfd5251b55d5e830ff73be095426a3b597fef897 |
| report.md | 578 | a6eaa70314d97a0d02344fa899f106fee147733d7264fa9f294e450489f0d59c |
| manifest.json | 3220 | 0cb66c3c96ff10567b830c8c99cfbdcb1bd98a841cd511baf5ca18261607ab7e |

## line-8388607 · 9174f5a8-9961-420b-8dc7-87b1b60b8589

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 8388608 | 72f4c9888098516812d0e5c8c0ab84f084d331234247dc56db070b0bff4af5e5 |
| raw-stderr.bin | 124 | 88ff58d6aeba02544c73978e86f863e007f7a9e93d868253f218b5859cd3804a |
| normalized-events.jsonl | 8393520 | 3dd834864033b46265ee87abb3346e7c4957500fbd54febd32115b4720a2fda6 |
| report.md | 835 | 7de29e55150e1ef00c9cbfcb0604c0646f1c46d80797caf06572aa119c680582 |
| manifest.json | 3289 | 5994cfe056a4ca56904ac5baf74eae6c29c66e5a5cca3b3322732410e1f57792 |

## line-8388608 · 1697cb92-71b4-4aa7-8d9f-f95f4cec7162

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 8388609 | 09989b809a9980434b2a6c0ffcd0d64c926cf9950660d1de50e5c173b891c889 |
| raw-stderr.bin | 124 | 40fa9dc5b74f87b6a7a4b511da863cdc5c2761fde173eede17e1cf6b5a9472e5 |
| normalized-events.jsonl | 8393522 | 350f26d9b4bd11e237f9b9420ff9fe4e2955226bde327e4e252db80fe76cd288 |
| report.md | 835 | 0a1b673736db1128b107c16e325bc5e17ad85d3d3536023aaa634acb9d09fa9e |
| manifest.json | 3289 | 6d92c4ff5d2f1f54ea891fd153300766454e1b352b71b5e5e3d91f485adebf35 |

## line-8388609 · 9bdf1cdd-0286-4f28-9d6a-05fd45e33d81

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| raw-stdout.bin | 8388610 | 6c9c4c6d488efd4e934d04a6dd3be1b7a85d8b55552c2e2a88f77aeea115ca88 |
| raw-stderr.bin | 124 | 1234bf89f8aa7a36062feb7e3e66a3c4a48472b449a2631fc7cc90549cb7b4b2 |
| normalized-events.jsonl | 3880 | 0dc784c41e8ca5c20263f78a58ef506c3b497c4ba363dff7aa58ae8cb63d185a |
| report.md | 707 | a09edc75375e42a00ae33e96f35fa88803f70705ba07de1a0ceed42b353e64fa |
| manifest.json | 3234 | dd95df380987bd34d0c1a524f9344c053569400868e13cec393e2d758c9df85f |
