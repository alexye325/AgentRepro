# AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

## SYNTHETIC · 记录 1 · INCONCLUSIVE
LINE_LIMIT

缺失证据或异常：exit，final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 connection_close instance1
~~~
集成故障 LINE_LIMIT
LINE_LIMIT · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 8388609 · responseFrameBytes 8388610 · SHA-256 不可用

## 无效运行记录

无
