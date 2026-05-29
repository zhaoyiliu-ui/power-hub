import Mock from 'mockjs'
import { loadData, saveData } from './storage'

Mock.mock(/\/api\/personal\/info/, 'get', () => ({
  code: 200, message: 'success',
  data: { username: '雷君', nickname: '托尼', phone: '138****8888', email: 'admin@powerport.com', department: '技术部', position: '系统管理员', joinDate: '2024-01-01', address: '北京市朝阳区望京SOHO', bio: '专注充电运营领域，追求卓越', tags: ['技术', '管理', '充电', '产品'] },
}))
Mock.mock(/\/api\/personal\/info/, 'put', (options: any) => ({ code: 200, message: '保存成功', data: JSON.parse(options.body) }))
Mock.mock(/\/api\/personal\/change-password/, 'post', () => ({ code: 200, message: '密码修改成功' }))

const defaultNotifs = [
  { id: 1, title: '出差费用报销审批', type: '审批', time: '2026-05-29 16:30', read: false },
  { id: 2, title: '系统将于5月30日进行维护升级', type: '系统', time: '2026-05-29 14:00', read: false },
  { id: 3, title: '权限变更通知: 您已获得运营管理权限', type: '权限', time: '2026-05-28 10:20', read: false },
  { id: 4, title: '财务放款通知: 5月充电补贴已到账', type: '财务', time: '2026-05-27 09:00', read: true },
  { id: 5, title: '人员调动通知: 市场部张伟调入技术部', type: '人事', time: '2026-05-26 15:00', read: true },
  { id: 6, title: '账号安全提醒: 检测到异地登录', type: '安全', time: '2026-05-25 08:30', read: true },
  { id: 7, title: '新版本发布: 动力港APP v4.2已上线', type: '系统', time: '2026-05-24 11:00', read: true },
  { id: 8, title: '会议通知: 6月运营规划评审会', type: '通知', time: '2026-05-23 09:30', read: true },
]

let notifications = loadData('notifications', defaultNotifs)
function saveNotifs() { saveData('notifications', notifications) }

Mock.mock(/\/api\/personal\/notifications/, 'get', () => ({ code: 200, message: 'success', data: notifications }))
Mock.mock(/\/api\/personal\/notifications\/read-all/, 'put', () => {
  notifications.forEach(n => { n.read = true }); saveNotifs(); return { code: 200, message: '已全部标记为已读' }
})

Mock.mock(/\/api\/personal\/devices/, 'get', () => ({
  code: 200, message: 'success',
  data: [
    { id: 1, type: 'desktop', name: 'Windows PC - Chrome', ip: '192.168.1.100', location: '北京', time: '2026-05-29 16:30', current: true },
    { id: 2, type: 'mobile', name: 'iPhone 16 Pro - 动力港App', ip: '223.104.41.xxx', location: '北京', time: '2026-05-29 09:15', current: false },
    { id: 3, type: 'desktop', name: 'MacBook Pro - Safari', ip: '10.0.0.xxx', location: '北京', time: '2026-05-20 14:00', current: false },
  ],
}))
Mock.mock(/\/api\/personal\/devices\/\d+/, 'delete', () => ({ code: 200, message: '设备已移除' }))
