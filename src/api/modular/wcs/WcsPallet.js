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
