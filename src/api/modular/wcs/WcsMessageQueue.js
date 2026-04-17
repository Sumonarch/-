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
