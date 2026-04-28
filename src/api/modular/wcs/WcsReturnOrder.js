import { axios } from '@/utils/request'

/**
 * 分页查询退货单
 */
export function wcsReturnOrderPage (parameter) {
  return axios({
    url: '/wcsReturnOrder/Page',
    method: 'get',
    params: parameter
  })
}

/**
 * 获取退货单列表
 */
export function wcsReturnOrderList (parameter) {
  return axios({
    url: '/wcsReturnOrder/List',
    method: 'get',
    params: parameter
  })
}

/**
 * 根据ID获取退货单详情
 */
export function wcsReturnOrderGetById (parameter) {
  return axios({
    url: '/wcsReturnOrder/GetById',
    method: 'get',
    params: parameter
  })
}

/**
 * 新增退货单
 */
export function wcsReturnOrderAdd (parameter) {
  return axios({
    url: '/wcsReturnOrder/Add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑退货单
 */
export function wcsReturnOrderEdit (parameter) {
  return axios({
    url: '/wcsReturnOrder/Edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除退货单
 */
export function wcsReturnOrderDelete (parameter) {
  return axios({
    url: '/wcsReturnOrder/Delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 审核退货单
 */
export function wcsReturnOrderAudit (parameter) {
  return axios({
    url: '/wcsReturnOrder/Audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 完成退货单（入库）
 */
export function wcsReturnOrderComplete (parameter) {
  return axios({
    url: '/wcsReturnOrder/Complete',
    method: 'post',
    data: parameter
  })
}
