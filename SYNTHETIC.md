# Phase 3.1 · SYNTHETIC 集成复核

## A · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

无
## B · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 8388607 · responseFrameBytes 8388608 · SHA-256 72f4c9888098516812d0e5c8c0ab84f084d331234247dc56db070b0bff4af5e5

#### 无效运行记录

无
## C · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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

#### 无效运行记录

无
## D · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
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

#### 无效运行记录

无
## E · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 512073 · responseFrameBytes 512074 · SHA-256 c0884207275d9aae2d1cc0418f2ec7945177d760f27b31ddf894888062c59415

#### 无效运行记录

无
## F · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 95dd6f04aa1d0a9139af12475bc01ecfe8cb803dbc7db25fc55488c3699e49b3

#### 无效运行记录

无
## G · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
普通工具错误，不能据此判定传输恢复

缺失证据或异常：无已识别项
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 return connection4 instance1 rpc5 tool_error tool
5 request requestId6 call_id3
6 response requestId6
7 connection_close instance1
8 exit 0
~~~
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 120 · responseFrameBytes 121 · SHA-256 b0fdca27849fb24ec119141c2038b8f4b243e39b8178f50fc6e02749b43e95cb

#### 无效运行记录

无
## H · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
PROCESS_FAILURE

缺失证据或异常：final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 connection_close instance1
5 exit 17
~~~
集成故障 PROCESS_FAILURE

#### 无效运行记录

无
## I · TIMEOUT

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · TIMEOUT
调用等待超时

缺失证据或异常：exit，final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 timeout call_id3 connection4 instance1 rpc5
~~~

#### 无效运行记录

无
## J · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
unmatched response

缺失证据或异常：exit，final response，expected return
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc4 · responseLineBytes 107 · responseFrameBytes 108 · SHA-256 219edb791c3f1d0cf5ce41eb85c0600bf9d34259f9cb8fae8d3e0ef864e09d7a

#### 无效运行记录

1
## K · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
duplicate response

缺失证据或异常：exit
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=- · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

1
## L · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
orphan response

缺失证据或异常：exit，final response，tool call，expected request，expected steps: 1
校验错误：#0 conflicting order or identifier，CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=- · responseLineBytes 81 · responseFrameBytes 82 · SHA-256 99ad6d1003c2ddb87ad80761fd00759de6cef7a4f0aa79c4b27da331d9cd5b60

#### 无效运行记录

1
## M · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 3
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
6 response requestId6 call_id7
7 call call_id7 connection4 instance1 rpc8
8 return connection4 instance1 rpc8 ok
9 request requestId9 call_id7
10 response requestId9 call_id10
11 call call_id10 connection4 instance1 rpc11
12 return connection4 instance1 rpc11 ok
13 request requestId12 call_id10
14 response requestId12
15 connection_close instance1
16 exit 0
~~~
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc
ACCEPTED_SUBSET · conn1 proc2 rpc4 expected=rpc4 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 f341bdd3cc8c23dbfcc053964f825ae951ee8a96a7983a968ae6b67169297a19
ACCEPTED_SUBSET · conn1 proc2 rpc5 expected=rpc5 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 660c2baf2650db59fd8d656f2020058eedaf2870374767ddd58f85c15e790329

#### 无效运行记录

无
## N · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
PROTOCOL_INVALID

缺失证据或异常：无已识别项
校验错误：PROTOCOL_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 PROTOCOL_INVALID
INVALID · conn1 proc2 - expected=rpc3 · responseLineBytes 17 · responseFrameBytes 18 · SHA-256 6a47c31b7b7c3b9a1dbc960669f4674ce088c8fc9d9a4f7e9fcc3f6a81f7b86c
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

1
## auditA · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
PROTOCOL_INVALID

缺失证据或异常：无已识别项
校验错误：PROTOCOL_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 PROTOCOL_INVALID
INVALID · conn1 proc2 - expected=rpc3 · responseLineBytes 17 · responseFrameBytes 18 · SHA-256 6a47c31b7b7c3b9a1dbc960669f4674ce088c8fc9d9a4f7e9fcc3f6a81f7b86c
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

1
## auditB · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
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
LINE_LIMIT · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 8388681 · responseFrameBytes 8388682 · SHA-256 不可用

#### 无效运行记录

无
## auditC · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
unmatched response

缺失证据或异常：exit，final response，expected return
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc4 · responseLineBytes 107 · responseFrameBytes 108 · SHA-256 219edb791c3f1d0cf5ce41eb85c0600bf9d34259f9cb8fae8d3e0ef864e09d7a

#### 无效运行记录

1
## auditD · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
duplicate response

缺失证据或异常：exit
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=- · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

1
## auditE · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
orphan response

缺失证据或异常：exit，final response，tool call，expected request，expected steps: 1
校验错误：#0 conflicting order or identifier，CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=- · responseLineBytes 81 · responseFrameBytes 82 · SHA-256 99ad6d1003c2ddb87ad80761fd00759de6cef7a4f0aa79c4b27da331d9cd5b60

#### 无效运行记录

1
## auditF · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
UNSUPPORTED_MESSAGE

缺失证据或异常：final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 connection_close instance1
5 exit 0
~~~
集成故障 UNSUPPORTED_MESSAGE
OUT_OF_SCOPE · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 70 · responseFrameBytes 71 · SHA-256 bae77d046893556cfbda33e4e8dd0c783afa3ea8c69dc0bc62842e8ee44101f1

#### 无效运行记录

无
## auditG · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
UNSUPPORTED_MESSAGE

缺失证据或异常：final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 connection_close instance1
5 exit 0
~~~
集成故障 UNSUPPORTED_MESSAGE
OUT_OF_SCOPE · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 101 · responseFrameBytes 102 · SHA-256 a63d931dcc15cdb3b38bc22f5e8ea4e6681c5938ea30a6ad2a3c6cf0d019af5f

#### 无效运行记录

无
## auditH · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
IO_ERROR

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
集成故障 IO_ERROR

#### 无效运行记录

无
## auditI · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
SPAWN_ERROR

缺失证据或异常：exit，final response，tool call，expected request，expected steps: 1
校验错误：无
事件（标识符为本记录内别名）
~~~
~~~
集成故障 SPAWN_ERROR

#### 无效运行记录

无
## auditJ · TIMEOUT

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · TIMEOUT
WATCHDOG_TIMEOUT

缺失证据或异常：exit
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
~~~
集成故障 WATCHDOG_TIMEOUT
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

无
## auditK · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
unmatched response

缺失证据或异常：exit，final response，expected return
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
OUT_OF_SCOPE · conn1 proc2 rpc3 expected=rpc4 · responseLineBytes 103 · responseFrameBytes 104 · SHA-256 f29b2fe2c174996ec4156a63ddc64634e655cafe2fee0f690ff3324fc9fe2d5f

#### 无效运行记录

1
## auditL · INVALID

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INVALID
duplicate response

缺失证据或异常：exit，final response，expected return
校验错误：CORRELATION_INVALID
事件（标识符为本记录内别名）
~~~
无效记录，事件已隔离
~~~
集成故障 CORRELATION_INVALID
OUT_OF_SCOPE · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 101 · responseFrameBytes 102 · SHA-256 a63d931dcc15cdb3b38bc22f5e8ea4e6681c5938ea30a6ad2a3c6cf0d019af5f
OUT_OF_SCOPE · conn1 proc2 rpc3 expected=- · responseLineBytes 101 · responseFrameBytes 102 · SHA-256 a63d931dcc15cdb3b38bc22f5e8ea4e6681c5938ea30a6ad2a3c6cf0d019af5f

#### 无效运行记录

1
## auditM · OK

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · OK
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
OUT_OF_SCOPE · conn1 proc2 - expected=rpc3 · responseLineBytes 54 · responseFrameBytes 55 · SHA-256 883a6cf5c9ef985204b1312c393b79d87e3efb378272bbbaca6d2cecf13b5bdd
ACCEPTED_SUBSET · conn1 proc2 rpc3 expected=rpc3 · responseLineBytes 105 · responseFrameBytes 106 · SHA-256 a14f17711eec2742eee495319fd349321a7b8bc93f7a880a2c059197b7fa10fc

#### 无效运行记录

无
## auditN · INCONCLUSIVE

### AgentRepro · 脱敏报告

linux x64 v24.22.3
案例 C1 · synthetic-v1 · echo × 1
计划次数 1，收到记录 1
批次未通过完整性检查（集成样例无独立身份凭据）

#### SYNTHETIC · 记录 1 · INCONCLUSIVE
PROCESS_FAILURE

缺失证据或异常：final response，expected return
校验错误：无
事件（标识符为本记录内别名）
~~~
0 connection_open instance1
1 request requestId2
2 response requestId2 call_id3
3 call call_id3 connection4 instance1 rpc5
4 connection_close instance1
5 exit 17
~~~
集成故障 PROCESS_FAILURE

#### 无效运行记录

无
