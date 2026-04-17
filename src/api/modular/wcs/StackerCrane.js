import { axios } from '@/utils/request'

/** 最近下发任务（数据库持久化） */
export function stackerCraneTaskList (parameter) {
  return axios({
    url: '/StackerCrane/TaskList',
    method: 'get',
    params: parameter
  })
}

/** 人工将仍为待反馈/执行中的任务标为已完成 */
export function stackerCraneManualComplete (data) {
  return axios({
    url: '/StackerCrane/ManualCompleteTask',
    method: 'post',
    data
  })
}

/** PLC 状态区 0～3 */
export function stackerCraneReadState () {
  return axios({
    url: '/StackerCrane/ReadState',
    method: 'get'
  })
}

/** 仅建 TCP/Modbus，不读寄存器；后端已 AllowAnonymous，可不登录联调网络 */
export function stackerCranePing () {
  return axios({
    url: '/StackerCrane/Ping',
    method: 'get'
  })
}

/** 断开并立即按配置重连 Modbus（重新对接堆垛机） */
export function stackerCraneReconnect () {
  return axios({
    url: '/StackerCrane/Reconnect',
    method: 'post'
  })
}

/**
 * 下发任务（寄存器 4～15），直接写 PLC
 * @param data 请求体，camelCase 与后端一致
 * @param params { applyRules?: boolean }
 */
export function stackerCraneWriteTask (data, params) {
  return axios({
    url: '/StackerCrane/WriteTask',
    method: 'post',
    data,
    params: { applyRules: true, ...params }
  })
}

/** 调度器设备状态：Idle / Running / Fault / Pause */
export function stackerCraneSchedulerDeviceState (parameter) {
  return axios({
    url: '/StackerCrane/SchedulerDeviceState',
    method: 'get',
    params: parameter || {}
  })
}

/** 调度暂停/恢复 */
export function stackerCraneSetSchedulerPause (pause) {
  return axios({
    url: '/StackerCrane/SetSchedulerPause',
    method: 'post',
    params: { pause }
  })
}

/** 清除调度故障锁 */
export function stackerCraneClearSchedulerFault () {
  return axios({
    url: '/StackerCrane/ClearSchedulerFault',
    method: 'post'
  })
}

/** 其它入/出库明细各一条：先入后出顺序批次 */
export function stackerCraneDispatchSequentialInboundThenOutbound (data) {
  return axios({
    url: '/StackerCrane/DispatchSequentialInboundThenOutbound',
    method: 'post',
    data
  })
}
