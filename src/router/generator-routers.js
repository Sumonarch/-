
import { BasicLayout, BlankLayout, PageView, RouteView, Iframe } from '@/layouts'

// 前端路由表
const constantRouterComponents = {
  // 基础页面 layout 必须引入
  BasicLayout: BasicLayout,
  BlankLayout: BlankLayout,
  RouteView: RouteView,
  PageView: PageView,
  Iframe: Iframe,
  '403': () => import('@/views/system/exception/403'),
  '404': () => import('@/views/system/exception/404'),
  '500': () => import('@/views/system/exception/500'),

  // account
  'AccountCenter': () => import('@/views/system/account/center/Index'),
  'AccountSettings': () => import('@/views/system/account/settings/Index'),
  'BaseSettings': () => import('@/views/system/account/settings/BaseSetting'),
  'SecuritySettings': () => import('@/views/system/account/settings/Security'),
  'CustomSettings': () => import('@/views/system/account/settings/Custom'),
  'BindingSettings': () => import('@/views/system/account/settings/Binding'),
  'NotificationSettings': () => import('@/views/system/account/settings/Notification'),

  // 默认首页
  'Console': () => import('@/views/system/index/welcome'),

  // 堆垛机任务（与动态菜单 component 字段一致，优先走预加载）
  'wcs/StackerCraneTask/index': () => import('@/views/wcs/StackerCraneTask/index.vue'),
  'wcs/StackerCraneSettings/index': () => import('@/views/wcs/StackerCraneSettings/index.vue'),
  'wcs/WcsMessageQueue/index': () => import('@/views/wcs/WcsMessageQueue/index.vue'),
  'wcs/WcsMaterialStockFlow/index': () => import('@/views/wcs/WcsMaterialStockFlow/index.vue'),
  'wcs/WcsInboundAllocationPolicy/index': () => import('@/views/wcs/WcsInboundAllocationPolicy/index.vue'),
  'wcs/WcsPutawayOrder/index': () => import('@/views/wcs/WcsPutawayOrder/index.vue'),
  'wcs/WcsPutWallPort/index': () => import('@/views/wcs/WcsPutWallPort/index.vue'),
  'wcs/WcsPallet/index': () => import('@/views/wcs/WcsPallet/index.vue'),
  'wcs/WcsSowingWallOutboundWave/index': () => import('../views/wcs/WcsSowingWallOutboundWave/index.vue'),
  'dashboard/BigScreen/index': () => import('@/views/dashboard/BigScreen/index.vue')
}

/**
 * 将部分固定子菜单挂到后台目录菜单下（以 meta.title 匹配：库存管理、入库管理、基础资料、出库管理）。
 * 未匹配时保持为根级，不阻断登录。
 */
/**
 * IWMS：入/出库已合并为统一主表，播种墙为流程步骤而非独立业务菜单。
 * 隐藏后台仍配置的「播种墙入/出库」菜单项，并把「其它入/出库」显示为「入库单/出库单」。
 */
function normalizeIwmsUnifiedStockMenus (flatList) {
  if (!Array.isArray(flatList) || flatList.length === 0) return
  const norm = (c) => String(c || '').replace(/\\/g, '/')
  flatList.forEach((item) => {
    const comp = norm(item.component)
    const title = item.meta && item.meta.title != null ? String(item.meta.title) : ''

    if (comp.includes('WcsSowingWallInbound') || /播种墙.*入库/.test(title)) {
      item.hidden = true
      if (item.meta) item.meta.show = false
      return
    }
    if (comp.includes('WcsSowingWallOutbound') || /播种墙.*出库/.test(title)) {
      item.hidden = true
      if (item.meta) item.meta.show = false
      return
    }
    if (comp.includes('WcsOtherInbound') && item.meta) {
      if (item.meta.title === '其它入库' || item.meta.title === '其他入库') {
        item.meta.title = '入库单'
      }
    }
    if (comp.includes('WcsOtherOutbound') && item.meta) {
      if (item.meta.title === '其它出库' || item.meta.title === '其他出库') {
        item.meta.title = '出库单'
      }
    }
  })
}

function assignWcsStaticMenuParents (flatList) {
  const parentTitleByKey = {
    wcsLogisticsStockFlow: '库存管理',
    wcsInboundAllocationPolicy: '入库管理',
    wcsPutawayOrder: '入库管理',
    wcsPutWallPort: '基础资料',
    wcsPallet: '基础资料',
    wcsSowingWallOutboundWave: '出库管理'
  }
  const findIdByMenuTitle = (title) => {
    const m = flatList.find((x) => x && x.meta && x.meta.title === title)
    return m && m.id != null ? m.id : null
  }
  const cache = Object.create(null)
  const resolve = (t) => {
    if (cache[t] === undefined) cache[t] = findIdByMenuTitle(t)
    return cache[t]
  }
  flatList.forEach((item) => {
    const want = parentTitleByKey[item.key]
    if (!want) return
    const pid = resolve(want)
    if (pid) item.pid = pid
  })
}

/** 无需在后台菜单配置的固定页面，登录生成路由时自动并入 */
const staticExtraMenus = [
  {
    id: 999990,
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'warehouseBigScreen',
    name: 'warehouseBigScreen',
    path: '/big-screen',
    component: 'dashboard/BigScreen/index',
    meta: { title: '仓储运营大屏', icon: 'laptop', show: true }
  },
  {
    id: 'static-wcs-stacker-group',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsStackerQueueGroup',
    name: 'wcsStackerQueueGroup',
    path: '/wcs-stacker',
    component: 'RouteView',
    redirect: '/wcs/stackerCraneTask',
    meta: { title: '堆垛与队列', icon: 'cluster', show: true }
  },
  {
    id: 999991,
    pid: 'static-wcs-stacker-group',
    key: 'stackerCraneTask',
    name: 'stackerCraneTask',
    path: '/wcs/stackerCraneTask',
    component: 'wcs/StackerCraneTask/index',
    meta: { title: '堆垛机任务', icon: 'deployment-unit', show: true }
  },
  {
    id: 999992,
    pid: 'static-wcs-stacker-group',
    key: 'wcsMessageQueue',
    name: 'wcsMessageQueue',
    path: '/wcs/message-queue',
    component: 'wcs/WcsMessageQueue/index',
    meta: { title: '消息队列', icon: 'ordered-list', show: true }
  },
  {
    id: 999993,
    pid: 'static-wcs-stacker-group',
    key: 'stackerCraneSettings',
    name: 'stackerCraneSettings',
    path: '/wcs/stacker-crane-settings',
    component: 'wcs/StackerCraneSettings/index',
    meta: { title: '堆垛机与队列策略', icon: 'setting', show: true }
  },
  {
    id: 'static-wcs-stock-flow',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsLogisticsStockFlow',
    name: 'wcsLogisticsStockFlow',
    path: '/logistics-wcs/stock-flow',
    component: 'wcs/WcsMaterialStockFlow/index',
    meta: { title: '库存流水', icon: 'unordered-list', show: true }
  },
  {
    id: 'static-wcs-inbound-allocation-policy',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsInboundAllocationPolicy',
    name: 'wcsInboundAllocationPolicy',
    path: '/logistics-wcs/inbound-allocation-policy',
    component: 'wcs/WcsInboundAllocationPolicy/index',
    meta: { title: '入库分配策略', icon: 'control', show: true }
  },
  {
    id: 'static-wcs-putaway-order',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsPutawayOrder',
    name: 'wcsPutawayOrder',
    path: '/logistics-wcs/putaway-order',
    component: 'wcs/WcsPutawayOrder/index',
    meta: { title: '上架单', icon: 'inbox', show: true }
  },
  {
    id: 'static-wcs-put-wall-port',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsPutWallPort',
    name: 'wcsPutWallPort',
    path: '/logistics-wcs/put-wall-port',
    component: 'wcs/WcsPutWallPort/index',
    meta: { title: '播种墙格口', icon: 'appstore', show: true }
  },
  {
    id: 'static-wcs-pallet',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsPallet',
    name: 'wcsPallet',
    path: '/logistics-wcs/pallet',
    component: 'wcs/WcsPallet/index',
    meta: { title: 'IWMS容器', icon: 'block', show: true }
  },
  {
    id: 'static-wcs-sowing-outbound-wave',
    pid: '00000000-0000-0000-0000-000000000000',
    key: 'wcsSowingWallOutboundWave',
    name: 'wcsSowingWallOutboundWave',
    path: '/logistics-wcs/sowing-outbound-waves',
    component: 'wcs/WcsSowingWallOutboundWave/index',
    meta: { title: '播种出库波次', icon: 'cluster', show: true }
  }
]

// 前端未找到页面路由（固定不用改）、原来为 /404
const notFoundRouter = {
  path: '*', redirect: '/welcome', hidden: true
}
// 个人中心页面
const userAccount = [
  // account
  {
    'name': 'account',
    'pid': '00000000-0000-0000-0000-000000000000',
    'id': 10028,
    'meta': {
      'title': '个人页',
      'icon': 'user',
      'show': false
    },
    'redirect': '/account/center',
    'component': 'RouteView'
  },
  {
    'name': 'center',
    'pid': 10028,
    'id': 10029,
    'meta': {
      'title': '个人中心',
      'show': false
    },
    'component': 'AccountCenter'
  },
  // 特殊三级菜单
  {
    'name': 'settings',
    'pid': '10028',
    'id': '10030',
    'meta': {
      'title': '个人设置',
      'hideHeader': true,
      'hideChildren': true,
      'show': false
    },
    'redirect': '/account/settings/base',
    'component': 'AccountSettings'
  },
  {
    'name': 'BaseSettings',
    'path': '/account/settings/base',
    'pid': 10030,
    'id': 10031,
    'meta': {
      'title': '基本设置',
      'show': false
    },
    'component': 'BaseSettings'
  },
  {
    'name': 'SecuritySettings',
    'path': '/account/settings/security',
    'pid': 10030,
    'id': 10032,
    'meta': {
      'title': '安全设置',
      'show': false
    },
    'component': 'SecuritySettings'
  },
  {
    'name': 'CustomSettings',
    'path': '/account/settings/custom',
    'pid': 10030,
    'id': 10033,
    'meta': {
      'title': '个性化设置',
      'show': false
    },
    'component': 'CustomSettings'
  },
  {
    'name': 'BindingSettings',
    'path': '/account/settings/binding',
    'pid': 10030,
    'id': 10034,
    'meta': {
      'title': '账户绑定',
      'show': false
    },
    'component': 'BindingSettings'
  },
  {
    'name': 'NotificationSettings',
    'path': '/account/settings/notification',
    'pid': 10030,
    'id': 10034,
    'meta': {
      'title': '新消息通知',
      'show': false
    },
    'component': 'NotificationSettings'
  },
  {
    'name': 'Console',
    'path': '/welcome',
    'pid': '00000000-0000-0000-0000-000000000000',
    'id': 183183,
    'meta': {
      'title': '首页',
      'show': false
    },
    'component': 'Console'
  }

]

// 根级菜单
const rootRouter = {
  key: '',
  name: 'MenuIndex.vue',
  path: '',
  component: 'BasicLayout',
  redirect: '/welcome',
  meta: {
    title: '首页'
  },
  children: []
}

/**
 * 动态生成菜单
 * @param data
 * @returns {Promise<Router>}
 */
export const generatorDynamicRouter = (data) => {
  return new Promise((resolve, reject) => {
    const resNav = [...((data && data.antDesignmenus) || [])]
    staticExtraMenus.forEach((m) => {
      if (!resNav.some((x) => x.path === m.path || x.key === m.key)) {
        resNav.push(m)
      }
    })
    assignWcsStaticMenuParents(resNav)
    normalizeIwmsUnifiedStockMenus(resNav)
    const menuNav = []
    const childrenNav = []
    //      后端数据, 根级树数组,  根级 PID
    listToTree(resNav, childrenNav, '00000000-0000-0000-0000-000000000000')

    /**
     * 增加静态网页
     */
    listToTree(userAccount, childrenNav, '00000000-0000-0000-0000-000000000000')
    rootRouter.children = childrenNav
    menuNav.push(rootRouter)
    const routers = generator(menuNav)
    routers.push(notFoundRouter)
    resolve(routers)
  }).catch(err => {
    // reject('加载菜单失败')
    return Promise.reject(err)
  })
}

/**
 * 格式化树形结构数据 生成 vue-router 层级路由表
 *
 * @param routerMap
 * @param parent
 * @returns {*}
 */
export const generator = (routerMap, parent) => {
  return routerMap.map(item => {
    // eslint-disable-next-line no-unused-vars
    const { title, show, hideChildren, hiddenHeaderContent, target, icon, link } = item.meta || {}
    const currentRouter = {
      // 如果路由设置了 path，则作为默认 path，否则 路由地址 动态拼接生成如 /dashboard/workplace
      path: item.path || `${parent && parent.path || ''}/${item.key}`,
      // 路由名称，建议唯一
      name: item.name || item.key || '',
      // 该路由对应页面的 组件 :方案1
      // component: constantRouterComponents[item.component || item.key],
      // 该路由对应页面的 组件 :方案2 (动态加载)
      component: (constantRouterComponents[item.component || item.key]) || (() => import(`@/views/${item.component}`)),
      // meta: 页面标题, 菜单图标, 页面权限(供指令权限用，可去掉)
      meta: {
        title: title,
        icon: icon || undefined,
        hiddenHeaderContent: true, // 隐藏面包屑和页面标题
        target: target,
        link: link
      }
    }
    // 是否设置了隐藏菜单
    if (show === false) {
      currentRouter.hidden = true
    }
    // 是否设置了隐藏子菜单
    if (hideChildren) {
      currentRouter.hideChildrenInMenu = false
    }
    // 为了防止出现后端返回结果不规范，处理有可能出现拼接出两个 反斜杠
    if (!currentRouter.path.startsWith('http')) {
      currentRouter.path = currentRouter.path.replace('//', '/')
    }
    // 重定向
    item.redirect && (currentRouter.redirect = item.redirect)
    // 是否有子菜单，并递归处理
    if (item.children && item.children.length > 0) {
      // 去重子菜单，避免重复的路由
      const uniqueChildren = []
      const childPathMap = {}
      item.children.forEach(child => {
        const childPath = child.path || `${currentRouter.path}/${child.key}`
        if (!childPathMap[childPath]) {
          childPathMap[childPath] = true
          uniqueChildren.push(child)
        }
      })
      // Recursion
      currentRouter.children = generator(uniqueChildren, currentRouter)
    }
    return currentRouter
  })
}

/**
 * 数组转树形结构
 * @param list 源数组
 * @param tree 树
 * @param parentId 父ID
 */
const listToTree = (list, tree, parentId) => {
  const itemMap = {} // 用于去重
  list.forEach(item => {
    // 判断是否为父级菜单
    // eslint-disable-next-line eqeqeq
    if (item.pid == parentId) {
      // 去重，避免重复的菜单
      const itemKey = item.key || item.name || item.path
      if (!itemMap[itemKey]) {
        itemMap[itemKey] = true
        const child = {
          ...item,
          key: item.key || item.name,
          children: []
        }
        // 迭代 list， 找到当前菜单相符合的所有子菜单
        listToTree(list, child.children, item.id)
        // 删掉不存在 children 值的属性
        if (child.children.length <= 0) {
          delete child.children
        }
        // 加入到树中
        tree.push(child)
      }
    }
  })
}
