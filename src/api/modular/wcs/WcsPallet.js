import { axios } from '@/utils/request'

export function wcsPalletPage (parameter) {
  return axios({
    url: '/wcsPallet/page',
    method: 'get',
    params: parameter
  })
}

export function wcsPalletAdd (data) {
  return axios({
    url: '/wcsPallet/add',
    method: 'post',
    data
  })
}

/** 容器账面库存（多物料） */
export function wcsPalletInventoryByPallet (parameter) {
  return axios({
    url: '/wcsPallet/InventoryByPallet',
    method: 'get',
    params: parameter
  })
}
