import { axios } from '@/utils/request'

/**
 *分页查询
 */
export function sssPackingInfoPage (parameter) {
  return axios({
    url: '/sssPackingInfo/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 删除
 */
export function sssPackingInfoDelete (parameter) {
  return axios({
    url: '/sssPackingInfo/delete',
    method: 'post',
    data: parameter
  })
}