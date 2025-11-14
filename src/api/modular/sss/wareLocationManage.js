import { axios } from '@/utils/request'

/**
 * 清除错误信息
 */
export function sssWareLocationClearError (parameter) {
  return axios({
    url: '/sssWareLocation/clearError',
    method: 'post',
    data: parameter
  })
}

/**
 *分页查询
 */
export function sssWareLocationPage (parameter) {
  return axios({
    url: '/sssWareLocation/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function sssWareLocationList (parameter) {
  return axios({
    url: '/sssWareLocation/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 删除
 */
export function sssWareLocationDelete (parameter) {
  return axios({
    url: '/sssWareLocation/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function sssWareLocationImport(parameter) {
  return axios({
    url: '/sssWareLocation/Import',
    method: 'post',
    data: parameter,
    responseType: 'blob' // 重要：支持接收文件流
  })
}

/**
 * 导出
 */
export function sssWareLocationExport(parameter) {
  return axios({
    url: '/sssWareLocation/Export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function sssWareLocationExportSelected(parameter) {
  return axios({
    url: '/sssWareLocation/ExportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 编辑
 */
export function sssWareLocationEdit (parameter) {
  return axios({
    url: '/sssWareLocation/edit',
    method: 'post',
    data: parameter
  })
}