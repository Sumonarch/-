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

/** 开始播种（已审核 → 播种中） */
export function wcsSowingWallOutboundStartSowing (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/StartSowing',
    method: 'post',
    data: parameter
  })
}

/** 确认出库（播种完成 → 已出库） */
export function wcsSowingWallOutboundCompleteOutbound (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/CompleteOutbound',
    method: 'post',
    data: parameter
  })
}

/** 按物料查待播格口 */
export function wcsSowingWallOutboundGetSowingHints (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/GetSowingHints',
    method: 'get',
    params: parameter
  })
}

/** 按物料亮格口灯 */
export function wcsSowingWallOutboundLightSowingPorts (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/LightSowingPorts',
    method: 'post',
    data: parameter
  })
}

/** 确认投放数量 */
export function wcsSowingWallOutboundConfirmSow (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/ConfirmSow',
    method: 'post',
    data: parameter
  })
}

/** 生成播种出库波次（多单同一波次号） */
export function wcsSowingWallOutboundCreateWave (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/CreateWave',
    method: 'post',
    data: parameter
  })
}

/** 按每波单据数上限将勾选拆成多个波次（每段独立波次号） */
export function wcsSowingWallOutboundBatchCreateWaves (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/BatchCreateWaves',
    method: 'post',
    data: parameter
  })
}

/** 将待处理且无波次的出库单加入已有波次 */
export function wcsSowingWallOutboundAddToWave (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/AddToWave',
    method: 'post',
    data: parameter
  })
}

/** 待处理出库单移出波次（Body: [{ id }] 或批量） */
export function wcsSowingWallOutboundRemoveFromWave (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/RemoveFromWave',
    method: 'post',
    data: parameter
  })
}

/** 按波次获取汇总拣货单 */
export function wcsSowingWallOutboundPickingListByWave (waveCode) {
  return axios({
    url: '/wcsSowingWallOutbound/PickingListByWave',
    method: 'get',
    params: { waveCode }
  })
}

/** 播种出库波次汇总分页 */
export function wcsSowingWallOutboundWaveSummaryPage (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/WaveSummaryPage',
    method: 'get',
    params: parameter
  })
}

/** 删除播种出库波次（波次内单据须全部为待处理） */
export function wcsSowingWallOutboundDeleteWave (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/DeleteWave',
    method: 'post',
    data: parameter
  })
}

/** 登记汇总拣货单已打印 */
export function wcsSowingWallOutboundRecordPickingListPrinted (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/RecordPickingListPrinted',
    method: 'post',
    data: parameter
  })
}

/** 确认波次总拣完成（班前后交接） */
export function wcsSowingWallOutboundConfirmWavePickingCompleted (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/ConfirmWavePickingCompleted',
    method: 'post',
    data: parameter
  })
}

/** 波次运作详情：出库单 + 汇总拣货 */
export function wcsSowingWallOutboundWaveOperationalDetail (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/WaveOperationalDetail',
    method: 'get',
    params: parameter
  })
}

/** 自动组波建议 */
export function wcsSowingWallOutboundAutoWaveSuggestions (parameter) {
  return axios({
    url: '/wcsSowingWallOutbound/AutoWaveSuggestions',
    method: 'post',
    data: parameter || {}
  })
}
