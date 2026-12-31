import { analyze } from './event-analyzer.js'

export function verdict(spec, run) {
  const a = analyze(spec, run)
  const finish = (status, reason, recovery = null) => ({...a,status,reason,recovery})
  const evidence=a.integration
  const fault = evidence?.firstFault
  if (fault?.status === 'INVALID') {
    a.errors.push(fault.category)
    return finish('INVALID',fault.reason)
  }
  if (a.errors.length) return finish('INVALID','记录格式或关联冲突')
  // Integration replay already ranks timeout above inconclusive faults.
  if (fault) return finish(fault.status,fault.reason)
  if(evidence && (evidence.incomplete || !a.done || a.exit===null) && !a.timeout){
    a.missing.push("incomplete integration evidence")
    return finish("INCONCLUSIVE","缺少完整集成证据")
  }
  if (a.source==='COLLECTOR') return finish('INCONCLUSIVE','采集器来源未验证')
  if (a.timeoutUncertain) return finish('INCONCLUSIVE','超时关联证据不足')
  if (a.timeout) return finish('TIMEOUT','超时调用 '+a.timeoutCall)
  if (a.unlinked) return finish('INCONCLUSIVE','缺少关联标识')
  if (!a.done || a.exit === null) return finish('INCOMPLETE','事件链未结束')
  if (a.exit !== 0 || a.missing.length) return finish('INCONCLUSIVE','异常退出、异常事件或缺少调用')
  if (a.calls.some(c=>c.result === 'tool_error')) return finish('INCONCLUSIVE','普通工具错误，不能据此判定传输恢复')
  if (a.calls.every(c => c.result === 'ok'))
    return a.calls.some(c => c.limit) ? finish('LIMIT_HANDLED','超限警告对应的调用成功返回')
      : finish('OK','所有调用及输出提交均成功')
  const [first, second] = a.calls
  if (a.calls.length === 2 && first.connection === second.connection) {
    const same = first.instance === second.instance
    if (same && first.result === 'closed') {
      if (second.result === 'closed' && second.closeObservedAtReturn)
        return finish('CLOSED_CHAIN','同一实例两次报告关闭，第二次返回前已观测到连接关闭')
      a.missing.push('缺少可支持关闭链或重连恢复的独立生命周期证据')
      return finish('INCONCLUSIVE','closed 标签无法证明同一连接关闭或恢复')
    }
    if (['transport_error','closed'].includes(first.result) && second.result === 'ok')
      return finish('RECOVERED','首次传输失败后第二次成功',same ? 'SAME_CONNECTION' : 'RECONNECTED')
  }
  a.missing.push('无可确认的同一逻辑连接恢复或连续关闭证据')
  return finish('INCONCLUSIVE','失败序列无法归类')
}
