# AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

## SYNTHETIC · 记录 1 · OK
所有调用及输出提交均成功

缺失证据或异常：无已识别项
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 return connection4 instance1 rpc5 ok
5 request requestId6 call_id3
6 response requestId6
7 connection_close instance1
8 exit 0
~~~
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 8388608 · responseFrameBytes 8388609 · SHA-256 09989b809a9980434b2a6c0ffcd0d64c926cf9950660d1de50e5c173b891c889

## 无效运行记录

无
