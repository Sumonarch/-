import { axios } from '@/utils/request'

export function wcsPutWallPortPage (parameter) {
  return axios({
    url: '/wcsPutWallPort/page',
    method: 'get',
    params: parameter
  })
}

export function wcsPutWallPortList (parameter) {
  return axios({
    url: '/wcsPutWallPort/list',
    method: 'get',
    params: parameter
  })
}

export function wcsPutWallPortListEmptyAvailable (parameter) {
  return axios({
    url: '/wcsPutWallPort/listEmptyAvailable',
    method: 'get',
    params: parameter || {}
  })
}

export function wcsPutWallPortGetById (id) {
  return axios({
    url: '/wcsPutWallPort/getById',
    method: 'get',
    params: { id }
  })
}

export function wcsPutWallPortAdd (parameter) {
  return axios({
    url: '/wcsPutWallPort/add',
    method: 'post',
    data: parameter
  })
}

export function wcsPutWallPortEdit (parameter) {
  return axios({
    url: '/wcsPutWallPort/edit',
    method: 'post',
    data: parameter
  })
}

export function wcsPutWallPortDelete (parameter) {
  return axios({
    url: '/wcsPutWallPort/delete',
    method: 'post',
    data: parameter
  })
}
