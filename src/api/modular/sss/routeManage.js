import { axios } from '@/utils/request'

/**
 *分页查询
 */
export function sssRoutePage (parameter) {
  return axios({
    url: '/sssRoute/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function sssRouteList (parameter) {
  return axios({
    url: '/sssRoute/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 编辑
 */
export function sssRouteEdit (parameter) {
  return axios({
    url: '/sssRoute/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function sssRouteDelete (parameter) {
  return axios({
    url: '/sssRoute/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function sssRouteImport(parameter) {
  return axios({
    url: '/SssRoute/Import',
    method: 'post',
    data: parameter,
    responseType: 'blob' // 重要：支持接收文件流
  })
}

/**
 * 导出
 */
export function sssRouteExport(parameter) {
  return axios({
    url: '/SssRoute/Export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function sssRouteExportSelected(parameter) {
  return axios({
    url: '/SssRoute/ExportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}