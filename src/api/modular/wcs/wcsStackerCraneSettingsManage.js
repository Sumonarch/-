import { axios } from '@/utils/request'

/** 读取当前生效的堆垛机对接 + 消息队列策略（数据库覆盖 appsettings） */
export function wcsStackerCraneSettingsGet () {
  return axios({
    url: '/WcsStackerCraneSettings/Get',
    method: 'get'
  })
}

/** 保存设置并立即生效 */
export function wcsStackerCraneSettingsSave (data) {
  return axios({
    url: '/WcsStackerCraneSettings/Save',
    method: 'post',
    data
  })
}
