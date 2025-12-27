import store from '@/store'

export function actionToObject (json) {
  try {
    return JSON.parse(json)
  } catch (e) {
    console.log('err', e.message)
  }
  return []
}

/**
 * 控制按钮是否显示
 *
 * @author yubaoshan
 * @date 2020/06/27 02:34
 */
export function hasBtnPermission (permission) {
  const myBtns = store.getters.buttons
  const admintype = store.getters.admintype
  const userInfo = store.getters.userInfo
  // eslint-disable-next-line eqeqeq
  //超级管理员，全部返回，但是由于后端没有搞清楚权限问题，将账号都设为了超级管理员，所以由OperationLock来控制两个特殊的删除按钮显示
  if (admintype == '1'&&userInfo.OperationLock==false) {
     return true
  }
  return myBtns.indexOf(permission) > -1
}
