import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsInventoryPage (parameter) {
  return axios({
    url: '/wcsInventory/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsInventoryList (parameter) {
  return axios({
    url: '/wcsInventory/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 按物料汇总全库剩余库存（键为物料 Id 字符串）
 */
export function wcsInventoryMaterialStockTotals (parameter) {
  return axios({
    url: '/wcsInventory/MaterialStockTotals',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsInventoryDetail (parameter) {
  return axios({
    url: '/wcsInventory/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 导出
 */
export function wcsInventoryExport (parameter) {
  return axios({
    url: '/wcsInventory/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsInventoryExportSelected (parameter) {
  return axios({
    url: '/wcsInventory/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}
