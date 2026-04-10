import { axios } from '@/utils/request'

/** 仓储运营大屏聚合数据 */
export function wcsWarehouseScreenData (parameter) {
  return axios({
    url: '/WcsWarehouseScreen/ScreenData',
    method: 'get',
    params: parameter || {}
  })
}
