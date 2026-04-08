import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsSowingWallOutboundPage (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsSowingWallOutboundList (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsSowingWallOutboundDetail (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsSowingWallOutboundAdd (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsSowingWallOutboundEdit (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsSowingWallOutboundDelete (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsSowingWallOutboundImport (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsSowingWallOutboundExport (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsSowingWallOutboundExportSelected (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 生成单号
 */
export function wcsSowingWallOutboundGenerateOrderNo (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/generateOrderNo',
    method: 'get',
    params: parameter
  })
}

/**
 * 获取详情
 */
export function wcsSowingWallOutboundGetById (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/GetById',
    method: 'get',
    params: parameter
  })
}

/**
 * 审核
 */
export function wcsSowingWallOutboundAudit (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/Audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 反审核
 */
export function wcsSowingWallOutboundUnAudit (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/UnAudit',
    method: 'post',
    data: parameter
  })
}
