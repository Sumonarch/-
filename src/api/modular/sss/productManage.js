import { axios } from '@/utils/request'

/**
 * 清除错误信息
 */
export function sssProductClearError (parameter) {
  return axios({
    url: '/sssProduct/clearError',
    method: 'post',
    data: parameter
  })
}

/**
 *分页查询
 */
export function sssProductPage (parameter) {
  return axios({
    url: '/sssProduct/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function sssProductList (parameter) {
  return axios({
    url: '/sssProduct/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 编辑
 */
export function sssProductEdit (parameter) {
  return axios({
    url: '/sssProduct/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function sssProductDelete (parameter) {
  return axios({
    url: '/sssProduct/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function sssProductImport(parameter) {
  return axios({
    url: '/sssProduct/Import',
    method: 'post',
    data: parameter,
    responseType: 'blob' // 重要：支持接收文件流
  })
}

/**
 * 导出
 */
export function sssProductExport(parameter) {
  return axios({
    url: '/sssProduct/Export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function sssProductExportSelected(parameter) {
  return axios({
    url: '/sssProduct/ExportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}