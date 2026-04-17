import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsSowingWallInboundPage (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsSowingWallInboundList (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsSowingWallInboundDetail (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsSowingWallInboundAdd (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsSowingWallInboundEdit (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsSowingWallInboundDelete (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsSowingWallInboundImport (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsSowingWallInboundExport (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsSowingWallInboundExportSelected (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 生成单号
 */
export function wcsSowingWallInboundGenerateOrderNo (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/generateOrderNo',
    method: 'get',
    params: parameter
  })
}

/**
 * 获取详情
 */
export function wcsSowingWallInboundGetById (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/GetById',
    method: 'get',
    params: parameter
  })
}

/**
 * 审核
 */
export function wcsSowingWallInboundAudit (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/Audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 反审核
 */
export function wcsSowingWallInboundUnAudit (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/UnAudit',
    method: 'post',
    data: parameter
  })
}

/** 开始分拣（待处理 → 分拣中） */
export function wcsSowingWallInboundStartSorting (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/StartSorting',
    method: 'post',
    data: parameter
  })
}

/** 取消分拣（分拣中 → 待处理） */
export function wcsSowingWallInboundCancelSorting (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/CancelSorting',
    method: 'post',
    data: parameter
  })
}

/** PDA：按物料查待投格口 */
export function wcsSowingWallInboundGetSortingHints (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/GetSortingHints',
    method: 'get',
    params: parameter
  })
}

/** 按物料亮灯 */
export function wcsSowingWallInboundLightSortingPorts (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/LightSortingPorts',
    method: 'post',
    data: parameter
  })
}

/** 确认投放数量 */
export function wcsSowingWallInboundConfirmPut (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/ConfirmPut',
    method: 'post',
    data: parameter
  })
}

/**
 * 调用WebSocket
 */
export function wcsSowingWallInboundCallWebSocket (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/CallWebSocket',
    method: 'post',
    data: parameter
  })
}

/**
 * 获取没有货的库位
 */
export function wcsSowingWallInboundGetEmptyLocation (parameter) {
  return axios({
    url: '/wcsSowingWallInbound/GetEmptyLocation',
    method: 'get',
    params: parameter
  })
}
/**
 * 获取没有货的库位
 */
export function location_notify (parameter) {
  return axios({
    url: '/SeedingWall/location_notify',
    method: 'post',
    params: parameter
  })
}