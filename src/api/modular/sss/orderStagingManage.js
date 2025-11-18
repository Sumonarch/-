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
