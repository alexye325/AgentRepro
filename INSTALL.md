# 安装和运行

## 只看历史结果

解包后按 README 操作，使用 Node 24.22.3 复核发布结果。项目根目录无 npm 运行依赖。无需执行 npm install。完整回归使用 `node --test`，请使用干净副本，测试会刷新 cases/synthetic 的合成记录。公开包不含 #71611 再分发许可尚未确认的原件，因此仅跳过其原件一致性测试。

## 复跑 #65857

已验证平台为 Linux x86-64、Node 24.22.3、Bubblewrap 0.12.0。需要 Bash、tar、gzip、GNU coreutils、grep、Linux 用户命名空间、Debian 兼容的动态库路径和可用的 /usr/bin/bwrap。在线准备另需 curl。建议预留 3 GiB 可用磁盘空间。安装到空目录，勿使用个人项目或带有私有配置的工作区。

1. 先核对 SHA256SUMS。仓库源码工作副本没有发行包清单时，从可信来源核对代码与 stage/fetch.txt。Node 24 必须在 PATH 中。
2. 离线安装时，将官方 @openai/codex 三个 Linux x64 npm 发布包分别放在 targets/0.172.0/bin.tgz、targets/0.173.0/bin.tgz、targets/0.174.0/bin.tgz。缺少文件时 fetch.sh 会在准备阶段从 registry.npmjs.org 下载。SDK 的三个依赖压缩包已经随附，sdk-install.mjs 缺缓存时也会访问 npm。离线运行前请确认缓存齐全。
3. 在根目录使用 Bash 执行以下命令。任一步失败均应停止。CLI 包在提取前核验固定 SHA-512，提取后核验 SHA-256。SDK 使用锁文件完整性校验，未运行安装脚本。

```bash
set -euo pipefail
node lab/sdk-install.mjs
bash lab/fetch.sh
bash lab/isolate.sh probe
mkdir qa
node lab/run.mjs --sdk qa/runs >qa/run.log
node lab/sdk-compare.mjs qa
```

输出目录须为新目录，重复运行时同步更换 qa 路径。不要省略 --sdk。正式矩阵为四组各三次。每次新建进程、独立 HOME、PID 和网络命名空间，模型只监听隔离环境的 127.0.0.1。门禁失败时不要禁用隔离或改用宿主运行。

4. 检查 qa/runs 下每次的 .gate 与 .json、qa/results.json 和 qa/comparison.md。导出单次记录可运行 `node lab/sdk-export.mjs qa/runs/sdk-4.json inspect-rerun`。退出码 0 和 done 只表示会话完成。判断依据是 RPC 关联、实际工具输出、关闭警告及同一进程的帧证据。

原 SDK 12 次主试验与 2 次补测位于 sdk-case/。stage/ 是先前手写服务对照。acceptance/ 是本次发布复跑。请勿将新记录覆盖到任何历史目录。运行日志可能含绝对路径与本地会话标识，外发前应重新审查。
