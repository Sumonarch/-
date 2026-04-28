import { axios } from '@/utils/request'

/**
 * 根据出库单ID获取物流跟踪记录
 */
export function wcsLogisticsTrackingGetByOutboundOrderId (parameter) {
  return axios({
    url: '/wcsLogisticsTracking/GetByOutboundOrderId',
    method: 'get',
    params: parameter
  })
}

/**
 * 添加物流跟踪记录
 */
export function wcsLogisticsTrackingAdd (parameter) {
  return axios({
    url: '/wcsLogisticsTracking/Add',
    method: 'post',
    data: parameter
  })
}

/**
 * 批量添加物流跟踪记录
 */
export function wcsLogisticsTrackingAddBatch (parameter) {
  return axios({
    url: '/wcsLogisticsTracking/AddBatch',
    method: 'post',
    data: parameter
  })
}
