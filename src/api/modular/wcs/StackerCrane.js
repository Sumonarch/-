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
 * @param params { applyRules?: boolean }
 */
export function stackerCraneWriteTask (data, params) {
  return axios({
    url: '/StackerCrane/WriteTask',
    method: 'post',
    data,
    params: params || { applyRules: true }
  })
}
