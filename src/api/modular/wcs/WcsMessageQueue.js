import { axios } from '@/utils/request'

/**
 * 消息队列分页
 */
export function wcsMessageQueuePage (parameter) {
  return axios({
    url: '/wcsMessageQueue/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 立即尝试调度下一条待执行消息（与后台定时器同逻辑）
 */
export function wcsMessageQueueProcessNextNow () {
  return axios({
    url: '/wcsMessageQueue/ProcessNextNow',
    method: 'post',
    data: {},
    headers: { 'Content-Type': 'application/json' }
  })
}

/** 队列概况：待执行/执行中/失败、最老等待、最近完成与失败时间 */
export function wcsMessageQueueStats () {
  return axios({
    url: '/wcsMessageQueue/Stats',
    method: 'get'
  })
}

/** 将失败行重新入队 */
export function wcsMessageQueueRetryFailed (id) {
  return axios({
    url: '/wcsMessageQueue/RetryFailed',
    method: 'post',
    params: { id }
  })
}
