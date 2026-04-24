import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsLocationPage (parameter) {
  return axios({
    url: '/wcsLocation/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsLocationList (parameter) {
  return axios({
    url: '/wcsLocation/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsLocationDetail (parameter) {
  return axios({
    url: '/wcsLocation/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsLocationAdd (parameter) {
  return axios({
    url: '/wcsLocation/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsLocationEdit (parameter) {
  return axios({
    url: '/wcsLocation/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsLocationDelete (parameter) {
  return axios({
    url: '/wcsLocation/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 批量修改库位状态 { ids: [], status: '空闲' }
 */
export function wcsLocationBatchUpdateStatus (parameter) {
  return axios({
    url: '/wcsLocation/BatchUpdateStatus',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsLocationImport (parameter) {
  return axios({
    url: '/wcsLocation/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsLocationExport (parameter) {
  return axios({
    url: '/wcsLocation/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsLocationExportSelected (parameter) {
  return axios({
    url: '/wcsLocation/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}
