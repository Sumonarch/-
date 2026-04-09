import { axios } from '@/utils/request'

/**
 * 物料库存流水分页
 */
export function wcsMaterialStockFlowPage (parameter) {
  return axios({
    url: '/wcsMaterialStockFlow/page',
    method: 'get',
    params: parameter
  })
}
