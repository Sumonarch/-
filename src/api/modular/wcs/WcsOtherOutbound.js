import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsOtherOutboundPage (parameter) {
  return axios({
    url: '/wcsOtherOutbound/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsOtherOutboundList (parameter) {
  return axios({
    url: '/wcsOtherOutbound/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsOtherOutboundDetail (parameter) {
  return axios({
    url: '/wcsOtherOutbound/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsOtherOutboundAdd (parameter) {
  return axios({
    url: '/wcsOtherOutbound/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsOtherOutboundEdit (parameter) {
  return axios({
    url: '/wcsOtherOutbound/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsOtherOutboundDelete (parameter) {
  return axios({
    url: '/wcsOtherOutbound/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsOtherOutboundImport (parameter) {
  return axios({
    url: '/wcsOtherOutbound/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsOtherOutboundExport (parameter) {
  return axios({
    url: '/wcsOtherOutbound/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsOtherOutboundExportSelected (parameter) {
  return axios({
    url: '/wcsOtherOutbound/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 生成单号
 */
export function wcsOtherOutboundGenerateOrderNo (parameter) {
  return axios({
    url: '/wcsOtherOutbound/GenerateOrderNo',
    method: 'get',
    params: parameter
  })
}

/**
 * 获取详情
 */
export function wcsOtherOutboundGetById (parameter) {
  return axios({
    url: '/wcsOtherOutbound/GetById',
    method: 'get',
    params: parameter
  })
}

/**
 * 审核
 */
export function wcsOtherOutboundAudit (parameter) {
  return axios({
    url: '/wcsOtherOutbound/Audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 反审核
 */
export function wcsOtherOutboundUnAudit (parameter) {
  return axios({
    url: '/wcsOtherOutbound/UnAudit',
    method: 'post',
    data: parameter
  })
}

/**
 * 部分出库：送回原库位（堆垛入库放货）
 */
export function wcsOtherOutboundDispatchReturnToSlot (parameter) {
  return axios({
    url: '/wcsOtherOutbound/DispatchReturnToSlot',
    method: 'post',
    data: parameter
  })
}

/**
 * 已审核出库单：重新下发堆垛任务
 */
export function wcsOtherOutboundRedispatchStackerTasks (parameter) {
  return axios({
    url: '/wcsOtherOutbound/RedispatchStackerTasks',
    method: 'post',
    data: parameter
  })
}
