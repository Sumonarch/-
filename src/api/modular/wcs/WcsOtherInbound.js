import { axios } from '@/utils/request'

/**
 * 分页查询
 */
export function wcsOtherInboundPage (parameter) {
  return axios({
    url: '/wcsOtherInbound/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 列表
 */
export function wcsOtherInboundList (parameter) {
  return axios({
    url: '/wcsOtherInbound/list',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function wcsOtherInboundDetail (parameter) {
  return axios({
    url: '/wcsOtherInbound/detail',
    method: 'post',
    data: parameter
  })
}

/**
 * 新增
 */
export function wcsOtherInboundAdd (parameter) {
  return axios({
    url: '/wcsOtherInbound/add',
    method: 'post',
    data: parameter
  })
}

/**
 * 编辑
 */
export function wcsOtherInboundEdit (parameter) {
  return axios({
    url: '/wcsOtherInbound/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function wcsOtherInboundDelete (parameter) {
  return axios({
    url: '/wcsOtherInbound/delete',
    method: 'post',
    data: parameter
  })
}

/**
 * 导入
 */
export function wcsOtherInboundImport (parameter) {
  return axios({
    url: '/wcsOtherInbound/import',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出
 */
export function wcsOtherInboundExport (parameter) {
  return axios({
    url: '/wcsOtherInbound/export',
    method: 'get',
    params: parameter,
    responseType: 'blob'
  })
}

/**
 * 导出选中
 */
export function wcsOtherInboundExportSelected (parameter) {
  return axios({
    url: '/wcsOtherInbound/exportSelected',
    method: 'post',
    data: parameter,
    responseType: 'blob'
  })
}

/**
 * 生成单号
 */
export function wcsOtherInboundGenerateOrderNo (parameter) {
  return axios({
    url: '/wcsOtherInbound/GenerateOrderNo',
    method: 'get',
    params: parameter
  })
}

/**
 * 获取详情
 */
export function wcsOtherInboundGetById (parameter) {
  return axios({
    url: '/wcsOtherInbound/GetById',
    method: 'get',
    params: parameter
  })
}

/** 按入库单号拉取主单及明细 */
export function wcsOtherInboundGetByOrderNo (parameter) {
  return axios({
    url: '/wcsOtherInbound/GetByOrderNo',
    method: 'get',
    params: parameter
  })
}

/**
 * 审核
 */
export function wcsOtherInboundAudit (parameter) {
  return axios({
    url: '/wcsOtherInbound/Audit',
    method: 'post',
    data: parameter
  })
}

/**
 * 反审核
 */
export function wcsOtherInboundUnAudit (parameter) {
  return axios({
    url: '/wcsOtherInbound/UnAudit',
    method: 'post',
    data: parameter
  })
}

/**
 * 批量审核（Body: [ { id }, ... ]）
 */
export function wcsOtherInboundBatchAudit (parameter) {
  return axios({
    url: '/wcsOtherInbound/BatchAudit',
    method: 'post',
    data: parameter
  })
}

/**
 * 已审核入库单：重新下发堆垛任务
 */
export function wcsOtherInboundRedispatchStackerTasks (parameter) {
  return axios({
    url: '/wcsOtherInbound/RedispatchStackerTasks',
    method: 'post',
    data: parameter
  })
}

/**
 * 已审核：执行入库（写入消息队列「其它入库·执行入库堆垛」，由后台或手动调度时再向堆垛机下发；成功后单据变为已入库）
 */
export function wcsOtherInboundExecuteWarehouseInbound (parameter) {
  return axios({
    url: '/wcsOtherInbound/ExecuteWarehouseInbound',
    method: 'post',
    data: parameter
  })
}
