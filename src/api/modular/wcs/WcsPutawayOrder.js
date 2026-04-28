import { axios } from '@/utils/request'

export function wcsPutawayOrderPage (parameter) {
  return axios({
    url: '/wcsPutawayOrder/page',
    method: 'get',
    params: parameter
  })
}

export function wcsPutawayOrderGetById (parameter) {
  return axios({
    url: '/wcsPutawayOrder/GetById',
    method: 'get',
    params: parameter
  })
}

export function wcsPutawayOrderGenerateOrderNo () {
  return axios({
    url: '/wcsPutawayOrder/GenerateOrderNo',
    method: 'get'
  })
}

/** 入库单各明细已上架累计，用于计算可上架余量 */
export function wcsPutawayOrderGetInboundPutawayRemain (parameter) {
  return axios({
    url: '/wcsPutawayOrder/GetInboundPutawayRemain',
    method: 'get',
    params: parameter
  })
}

/** 按箱入库单首张上架单的上架方式锁定（与后续上架单一致） */
export function wcsPutawayOrderGetInboundPutawayShelfModeLock (parameter) {
  return axios({
    url: '/wcsPutawayOrder/GetInboundPutawayShelfModeLock',
    method: 'get',
    params: parameter
  })
}

export function wcsPutawayOrderAdd (parameter) {
  return axios({
    url: '/wcsPutawayOrder/add',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderEdit (parameter) {
  return axios({
    url: '/wcsPutawayOrder/edit',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderDelete (parameter) {
  return axios({
    url: '/wcsPutawayOrder/delete',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderAuditPutaway (parameter) {
  return axios({
    url: '/wcsPutawayOrder/AuditPutaway',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderUnAuditPutaway (parameter) {
  return axios({
    url: '/wcsPutawayOrder/UnAuditPutaway',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderExecutePutawayWarehouse (parameter) {
  return axios({
    url: '/wcsPutawayOrder/ExecutePutawayWarehouse',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderRedispatchStackerTasks (parameter) {
  return axios({
    url: '/wcsPutawayOrder/RedispatchStackerTasks',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderBindPallet (parameter) {
  return axios({
    url: '/wcsPutawayOrder/BindPallet',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderUnbindPallet (parameter) {
  return axios({
    url: '/wcsPutawayOrder/UnbindPallet',
    method: 'post',
    data: parameter
  })
}

/** 待上架：改绑容器（与 PDA ReplacePallet 一致） */
export function wcsPutawayOrderReplacePallet (parameter) {
  return axios({
    url: '/wcsPutawayOrder/ReplacePallet',
    method: 'post',
    data: parameter
  })
}

export function wcsPutawayOrderGetIwmsPalletStatus (parameter) {
  return axios({
    url: '/wcsPutawayOrder/GetIwmsPalletStatus',
    method: 'get',
    params: parameter
  })
}
