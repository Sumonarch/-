import { axios } from '@/utils/request'

/**
 *分页查询
 */
export function sssBatchPage (parameter) {
  return axios({
    url: '/sssBatch/page',
    method: 'get',
    params: parameter
  })
}

/**
 * 详情
 */
export function sssBatchDetail (parameter) {
  return axios({
    url: '/sssBatch/detail',
     method: 'post',  
    data: parameter
  })
}

/**
 * 编辑
 */
export function sssBatchEdit (parameter) {
  return axios({
    url: '/sssBatch/edit',
    method: 'post',
    data: parameter
  })
}

/**
 * 删除
 */
export function sssBatchDelete (parameter) {
  return axios({
    url: '/sssBatch/delete',
    method: 'post',
    data: parameter
  })
}

/**
 *打印功能
 */
export function getPrintData (parameter) {
  return axios({
    url: '/sssBatch/printData',
    method: 'get',
    params: parameter
  })
}

/**
 * 导出选中
 */
// export function sssBatchExport(parameter) {
//   return axios({
//     url: '/sssBatch/Export',
//     method: 'post',
//     data: parameter,
//     responseType: 'blob'
//   })
// }