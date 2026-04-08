import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsMaterialPage (parameter) {
  return axios({
    url: '/wcsMaterial/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsMaterialList (parameter) {
  return axios({
    url: '/wcsMaterial/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsMaterialDetail (parameter) {
  return axios({
    url: '/wcsMaterial/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsMaterialAdd (parameter) {
  return axios({
    url: '/wcsMaterial/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsMaterialEdit (parameter) {
  return axios({
    url: '/wcsMaterial/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsMaterialDelete (parameter) {
  return axios({
    url: '/wcsMaterial/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsMaterialImport (parameter) {
  return axios({
    url: '/wcsMaterial/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsMaterialExport (parameter) {
  return axios({
    url: '/wcsMaterial/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsMaterialExportSelected (parameter) {
  return axios({
    url: '/wcsMaterial/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}
