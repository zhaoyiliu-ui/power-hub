import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface BillingTemplate {
  id: number; name: string; serviceFee: string; parkingFee: string; remark: string
  timeIntervals: { startTime: string; endTime: string; electricityFee: string; type: string }[]
  boundCities: string[]; status: boolean; createTime: string; updateTime: string
}

const defaults: BillingTemplate[] = [
  { id: 1, name: '北京标准费率', serviceFee: '0.80', parkingFee: '5.00', remark: '适用于北京市区内所有充电站，含峰谷电价', timeIntervals: [{ startTime: '08:00', endTime: '11:00', electricityFee: '1.20', type: 'peak' }, { startTime: '11:00', endTime: '14:00', electricityFee: '0.80', type: 'flat' }, { startTime: '14:00', endTime: '17:00', electricityFee: '1.20', type: 'peak' }, { startTime: '17:00', endTime: '21:00', electricityFee: '1.50', type: 'peak' }, { startTime: '21:00', endTime: '08:00', electricityFee: '0.50', type: 'valley' }], boundCities: ['北京总部'], status: true, createTime: '2026-04-01 10:30:00', updateTime: '2026-05-20 14:22:00' },
  { id: 2, name: '上海商业费率', serviceFee: '1.00', parkingFee: '8.00', remark: '适用于上海市商业区充电站', timeIntervals: [{ startTime: '06:00', endTime: '22:00', electricityFee: '1.30', type: 'peak' }, { startTime: '22:00', endTime: '06:00', electricityFee: '0.60', type: 'valley' }], boundCities: ['上海市'], status: true, createTime: '2026-04-15 09:00:00', updateTime: '2026-05-18 11:00:00' },
  { id: 3, name: '深圳快充专用', serviceFee: '0.60', parkingFee: '3.00', remark: '适用于深圳地区快充桩，服务费较低', timeIntervals: [{ startTime: '10:00', endTime: '12:00', electricityFee: '0.95', type: 'flat' }, { startTime: '12:00', endTime: '14:00', electricityFee: '0.65', type: 'valley' }, { startTime: '14:00', endTime: '17:00', electricityFee: '0.95', type: 'flat' }, { startTime: '17:00', endTime: '21:00', electricityFee: '1.35', type: 'peak' }, { startTime: '21:00', endTime: '10:00', electricityFee: '0.45', type: 'valley' }], boundCities: ['深圳总部'], status: true, createTime: '2026-05-01 08:00:00', updateTime: '2026-05-25 16:30:00' },
  { id: 4, name: '成都优惠费率', serviceFee: '0.50', parkingFee: '2.00', remark: '成都市优惠活动期间费率，服务费和停车费减半', timeIntervals: [{ startTime: '07:00', endTime: '23:00', electricityFee: '0.85', type: 'flat' }, { startTime: '23:00', endTime: '07:00', electricityFee: '0.40', type: 'valley' }], boundCities: ['成都市'], status: false, createTime: '2026-05-10 13:00:00', updateTime: '2026-05-10 13:00:00' },
]

let templates = loadData('billing', defaults)
let nextId = templates.reduce((max, t) => Math.max(max, t.id), 0) + 1
function save() { saveData('billing', templates) }

Mock.mock(/\/api\/billing\/templates/, 'get', () => ({ code: 200, message: 'success', data: templates }))
Mock.mock(/\/api\/billing\/templates/, 'post', (options: any) => {
  const body = JSON.parse(options.body)
  const tpl = { id: nextId++, ...body, createTime: new Date().toISOString().replace('T', ' ').slice(0, 19), updateTime: new Date().toISOString().replace('T', ' ').slice(0, 19) }
  templates.unshift(tpl); save(); return { code: 200, message: '创建成功', data: tpl }
})
Mock.mock(/\/api\/billing\/templates\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/billing\/templates\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = templates.findIndex(t => t.id === id)
  if (idx !== -1) { templates[idx] = { ...templates[idx], ...body, updateTime: new Date().toISOString().replace('T', ' ').slice(0, 19) }; save(); return { code: 200, message: '更新成功' } }
  return { code: 404, message: '未找到模板' }
})
Mock.mock(/\/api\/billing\/templates\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/billing\/templates\/(\d+)/)?.[1] || '0')
  templates = templates.filter(t => t.id !== id); save(); return { code: 200, message: '删除成功' }
})
