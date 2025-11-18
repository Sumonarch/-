import { axios } from '@/utils/request'

/**
 * 列表
 */
export function sssOrderStagingList () {
  return axios({
    url: '/sssOrderStaging/list',
    method: 'get',
  })
}

/**
 * 生成波次
 */
export function sssOrderStagingCreateBatch (parameter) {
  return axios({
    url: '/sssOrderStaging/createBatch',
    method: 'post',
    data: parameter
  })
}
