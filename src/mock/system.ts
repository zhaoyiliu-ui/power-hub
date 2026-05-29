import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface SystemUser {
  id: number; account: string; name: string; phone: string; email: string
  department: string; position: string; role: string; status: string
  lastLogin: string; createTime: string
}

const defaultUsers: SystemUser[] = [
  { id: 1, account: 'admin', name: '雷君', phone: '138****8888', email: 'admin@powerport.com', department: '技术部', position: '系统管理员', role: '超级管理员', status: '正常', lastLogin: '2026-05-29 16:30:00', createTime: '2024-01-01 08:00:00' },
  { id: 2, account: 'wangxh', name: '王小虎', phone: '186****5692', email: 'wangxh@powerport.com', department: '运营部', position: '运营专员', role: '运营专员', status: '正常', lastLogin: '2026-05-29 14:20:00', createTime: '2024-03-15 10:00:00' },
  { id: 3, account: 'zhangw', name: '张伟', phone: '139****1234', email: 'zhangw@powerport.com', department: '技术部', position: '技术工程师', role: '管理员', status: '正常', lastLogin: '2026-05-29 09:15:00', createTime: '2024-06-01 09:00:00' },
  { id: 4, account: 'lina', name: '李娜', phone: '186****7890', email: 'lina@powerport.com', department: '市场部', position: '市场专员', role: '普通用户', status: '正常', lastLogin: '2026-05-28 11:00:00', createTime: '2025-01-20 14:00:00' },
  { id: 5, account: 'wangq', name: '王强', phone: '158****4567', email: 'wangq@powerport.com', department: '运营部', position: '运营专员', role: '运营专员', status: '禁用', lastLogin: '2026-04-15 08:30:00', createTime: '2025-02-10 10:30:00' },
  { id: 6, account: 'zhaol', name: '赵丽', phone: '177****8901', email: 'zhaol@powerport.com', department: '财务部', position: '财务主管', role: '管理员', status: '正常', lastLogin: '2026-05-29 15:45:00', createTime: '2025-04-01 09:00:00' },
  { id: 7, account: 'chenm', name: '陈明', phone: '133****5678', email: 'chenm@powerport.com', department: '维修部', position: '维修工程师', role: '维修工程师', status: '正常', lastLogin: '2026-05-29 10:20:00', createTime: '2025-06-15 13:00:00' },
  { id: 8, account: 'liuy', name: '刘洋', phone: '152****2345', email: 'liuy@powerport.com', department: '市场部', position: '市场专员', role: '普通用户', status: '禁用', lastLogin: '2026-03-20 16:00:00', createTime: '2025-08-01 11:00:00' },
  { id: 9, account: 'zhouj', name: '周杰', phone: '189****6789', email: 'zhouj@powerport.com', department: '技术部', position: '技术工程师', role: '管理员', status: '正常', lastLogin: '2026-05-29 08:00:00', createTime: '2025-10-12 10:00:00' },
  { id: 10, account: 'wum', name: '吴敏', phone: '131****3456', email: 'wum@powerport.com', department: '运营部', position: '运营专员', role: '运营专员', status: '正常', lastLogin: '2026-05-28 17:30:00', createTime: '2026-01-05 14:00:00' },
  { id: 11, account: 'sunl', name: '孙磊', phone: '156****0123', email: 'sunl@powerport.com', department: '技术部', position: '系统管理员', role: '超级管理员', status: '正常', lastLogin: '2026-05-29 07:45:00', createTime: '2024-02-01 08:00:00' },
  { id: 12, account: 'hexx', name: '何雪', phone: '185****8901', email: 'hexx@powerport.com', department: '财务部', position: '财务主管', role: '普通用户', status: '正常', lastLogin: '2026-05-28 09:00:00', createTime: '2026-03-20 15:00:00' },
]

const allPermissions = ['dashboard:view', 'station:view', 'station:manage', 'orders:view', 'orders:manage', 'orders:export', 'billing:view', 'billing:manage', 'alarm:view', 'alarm:manage', 'member:view', 'member:manage', 'promotion:view', 'promotion:manage', 'system:view', 'system:manage', 'map:view']

const defaultRoles = [
  { id: 1, name: '超级管理员', description: '拥有系统所有权限', userCount: 2, permissions: [...allPermissions], createTime: '2024-01-01 08:00:00' },
  { id: 2, name: '管理员', description: '除系统设置外的所有权限', userCount: 3, permissions: allPermissions.filter(p => !p.startsWith('system:')), createTime: '2024-01-01 08:00:00' },
  { id: 3, name: '运营专员', description: '运营相关模块权限', userCount: 3, permissions: ['dashboard:view', 'station:view', 'orders:view', 'orders:manage', 'orders:export', 'billing:view', 'alarm:view', 'member:view', 'map:view'], createTime: '2024-03-15 10:00:00' },
  { id: 4, name: '普通用户', description: '基础查看权限', userCount: 3, permissions: ['dashboard:view', 'station:view', 'orders:view', 'map:view'], createTime: '2025-01-20 14:00:00' },
  { id: 5, name: '维修工程师', description: '充电桩管理及报警处理权限', userCount: 1, permissions: ['station:view', 'station:manage', 'alarm:view', 'alarm:manage', 'map:view'], createTime: '2025-06-15 13:00:00' },
]

let users = loadData('system_users', defaultUsers)
let roles = loadData('system_roles', defaultRoles)
let nextUserId = users.reduce((max, u) => Math.max(max, u.id), 0) + 1
let nextRoleId = roles.reduce((max, r) => Math.max(max, r.id), 0) + 1

function saveUsers() { saveData('system_users', users) }
function saveRoles() { saveData('system_roles', roles) }

// ---- 用户 API ----
Mock.mock(/\/api\/system\/users/, 'get', () => ({ code: 200, message: 'success', data: users }))
Mock.mock(/\/api\/system\/users/, 'post', (options: any) => {
  const body = JSON.parse(options.body)
  const user = { id: nextUserId++, status: '正常', lastLogin: '', createTime: new Date().toISOString().replace('T', ' ').slice(0, 19), ...body }
  users.push(user); saveUsers(); return { code: 200, message: '创建成功', data: user }
})
Mock.mock(/\/api\/system\/users\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/system\/users\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = users.findIndex(u => u.id === id)
  if (idx !== -1) { users[idx] = { ...users[idx], ...body }; saveUsers(); return { code: 200, message: '更新成功' } }
  return { code: 404, message: '未找到用户' }
})
Mock.mock(/\/api\/system\/users\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/system\/users\/(\d+)/)?.[1] || '0')
  users = users.filter(u => u.id !== id); saveUsers(); return { code: 200, message: '删除成功' }
})

// ---- 角色 API ----
Mock.mock(/\/api\/system\/roles/, 'get', () => ({ code: 200, message: 'success', data: roles }))
Mock.mock(/\/api\/system\/roles/, 'post', (options: any) => {
  const body = JSON.parse(options.body)
  const role = { id: nextRoleId++, userCount: 0, createTime: new Date().toISOString().replace('T', ' ').slice(0, 19), ...body }
  roles.push(role); saveRoles(); return { code: 200, message: '创建成功', data: role }
})
Mock.mock(/\/api\/system\/roles\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/system\/roles\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = roles.findIndex(r => r.id === id)
  if (idx !== -1) { roles[idx] = { ...roles[idx], ...body }; saveRoles(); return { code: 200, message: '更新成功' } }
  return { code: 404, message: '未找到角色' }
})
Mock.mock(/\/api\/system\/roles\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/system\/roles\/(\d+)/)?.[1] || '0')
  roles = roles.filter(r => r.id !== id); saveRoles(); return { code: 200, message: '删除成功' }
})

Mock.mock(/\/api\/system\/permissions/, 'get', () => ({ code: 200, message: 'success', data: allPermissions }))
Mock.mock(/\/api\/system\/config/, 'get', () => ({ code: 200, message: 'success', data: { siteName: '动力港充电运营管理平台', adminPhone: '400-888-6666', adminEmail: 'admin@powerport.com', recordRetentionDays: 365, sessionTimeout: 30, loginAttempts: 5, enableSmsNotify: true, enableEmailNotify: true, maintenanceMode: false, mqttBroker: 'mqtt.powerport.com:1883', apiBaseUrl: 'https://api.powerport.com' } }))
Mock.mock(/\/api\/system\/config/, 'put', (options: any) => ({ code: 200, message: '配置已保存', data: JSON.parse(options.body) }))
