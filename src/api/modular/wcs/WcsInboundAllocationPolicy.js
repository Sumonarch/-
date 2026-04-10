import { axios } from '@/utils/request'

export function wcsInboundAllocationPolicyList (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/list',
    method: 'get',
    params: parameter
  })
}

export function wcsInboundAllocationPolicyPage (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/page',
    method: 'get',
    params: parameter
  })
}

export function wcsInboundAllocationPolicyGetById (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/getById',
    method: 'get',
    params: parameter
  })
}

export function wcsInboundAllocationPolicyAdd (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/add',
    method: 'post',
    data: parameter
  })
}

export function wcsInboundAllocationPolicyEdit (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/edit',
    method: 'post',
    data: parameter
  })
}

export function wcsInboundAllocationPolicyDelete (parameter) {
  return axios({
    url: '/wcsInboundAllocationPolicy/delete',
    method: 'post',
    data: parameter
  })
}
