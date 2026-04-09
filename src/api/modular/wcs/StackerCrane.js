import { axios } from '@/utils/request'

/** 最近下发任务（内存） */
export function stackerCraneTaskList (parameter) {
  return axios({
    url: '/StackerCrane/TaskList',
    method: 'get',
    params: parameter
  })
}

/** PLC 状态区 0～3 */
export function stackerCraneReadState () {
  return axios({
    url: '/StackerCrane/ReadState',
    method: 'get'
  })
}

/**
 * 下发任务（寄存器 4～15）
 * @param data 请求体，camelCase 与后端一致
 * @param params { applyRules?: boolean; bypassQueue?: boolean } UseQueue=true 时默认入 WCS 队列；bypassQueue=true 则直接写 PLC（应急/联调）
 */
export function stackerCraneWriteTask (data, params) {
  return axios({
    url: '/StackerCrane/WriteTask',
    method: 'post',
    data,
    params: { applyRules: true, ...params }
  })
}

/** WCS 任务队列快照（内存，每机独立） */
export function stackerCraneQueueSnapshot (parameter) {
  return axios({
    url: '/StackerCrane/QueueSnapshot',
    method: 'get',
    params: parameter || {}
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

/** 取消 Wait 状态队列项 */
export function stackerCraneCancelQueueItem (queueItemId) {
  return axios({
    url: '/StackerCrane/CancelQueueItem',
    method: 'post',
    params: { queueItemId }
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
