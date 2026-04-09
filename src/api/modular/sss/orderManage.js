import { axios } from '@/utils/request'

/**
 *分页查询
 */
export function sssOrderPage (parameter) {
  return axios({
    url: '/sssOrder/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function sssOrderList (parameter) {
  return axios({
    url: '/sssOrder/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 编辑
 */
export function sssOrderEdit (parameter) {
  return axios({
    url: '/sssOrder/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function sssOrderDelete (parameter) {
  return axios({
    url: '/sssOrder/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 批量审核订单
 */
export function sssOrderAudit (parameter) {
  return axios({
    url: '/sssOrder/audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function sssOrderImport(parameter) {
  return axios({
    url: '/SssOrder/Import',
    method: 'post',
    data: parameter,
    responseType: 'blob' // 重要：支持接收文件流
  })
}