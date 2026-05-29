import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface Order {
  id: number; orderNo: string; deviceNo: string; station: string; date: string
  startTime: string; endTime: string; amount: number; payment: string; status: string
}

const defaults: Order[] = [
  { id: 1, orderNo: '407401', deviceNo: 'C227', station: '北京西单充电站', date: '2026-05-12', startTime: '08:00', endTime: '09:10', amount: 88.9, payment: '支付宝', status: '已完成' },
  { id: 2, orderNo: '407543', deviceNo: 'C227', station: '北京西单充电站', date: '2026-05-11', startTime: '10:30', endTime: '11:45', amount: 86.9, payment: '支付宝', status: '已完成' },
  { id: 3, orderNo: '035530', deviceNo: 'C227', station: '上海陆家嘴充电站', date: '2026-05-15', startTime: '14:00', endTime: '15:20', amount: 36.5, payment: '支付宝', status: '进行中' },
  { id: 4, orderNo: '609158', deviceNo: 'D158', station: '广州花城广场充电站', date: '2026-05-14', startTime: '09:00', endTime: '10:30', amount: 22.7, payment: '储值卡', status: '已完成' },
  { id: 5, orderNo: '268673', deviceNo: 'C227', station: '深圳大梅沙充电站', date: '2026-05-13', startTime: '16:00', endTime: '16:50', amount: 88.9, payment: '储值卡', status: '异常' },
  { id: 6, orderNo: '119780', deviceNo: 'B109', station: '成都天府广场充电站', date: '2026-05-15', startTime: '08:00', endTime: '09:00', amount: 22.7, payment: '微信', status: '进行中' },
  { id: 7, orderNo: '715661', deviceNo: 'C106', station: '西安钟鼓楼充电站', date: '2026-05-12', startTime: '11:00', endTime: '12:30', amount: 36.5, payment: '微信', status: '已完成' },
  { id: 8, orderNo: '839568', deviceNo: 'C227', station: '杭州西湖充电站', date: '2026-05-10', startTime: '07:30', endTime: '08:45', amount: 66.5, payment: '微信', status: '已完成' },
  { id: 9, orderNo: '107667', deviceNo: 'B109', station: '南京夫子庙充电站', date: '2026-05-15', startTime: '13:00', endTime: '14:20', amount: 22.7, payment: '支付宝', status: '异常' },
  { id: 10, orderNo: '118743', deviceNo: 'C106', station: '青岛栈桥充电站', date: '2026-05-09', startTime: '18:00', endTime: '19:10', amount: 22.7, payment: '支付宝', status: '已完成' },
  { id: 11, orderNo: '225891', deviceNo: 'D201', station: '天津意大利风情区充电站', date: '2026-05-15', startTime: '06:30', endTime: '07:40', amount: 55.3, payment: '微信', status: '已完成' },
  { id: 12, orderNo: '334562', deviceNo: 'A102', station: '北京西单充电站', date: '2026-05-14', startTime: '12:00', endTime: '13:15', amount: 41.8, payment: '支付宝', status: '进行中' },
  { id: 13, orderNo: '441289', deviceNo: 'B056', station: '上海陆家嘴充电站', date: '2026-05-13', startTime: '20:00', endTime: '21:30', amount: 73.2, payment: '储值卡', status: '已完成' },
  { id: 14, orderNo: '556734', deviceNo: 'D158', station: '广州花城广场充电站', date: '2026-05-12', startTime: '15:00', endTime: '16:00', amount: 19.5, payment: '支付宝', status: '异常' },
  { id: 15, orderNo: '663901', deviceNo: 'C106', station: '深圳大梅沙充电站', date: '2026-05-15', startTime: '09:00', endTime: '10:00', amount: 94.1, payment: '微信', status: '已完成' },
]

let orders = loadData('orders', defaults)
let nextId = orders.reduce((max, o) => Math.max(max, o.id), 0) + 1

function save() { saveData('orders', orders) }

Mock.mock(/\/api\/orders\/list/, 'get', () => ({ code: 200, message: 'success', data: orders }))
Mock.mock(/\/api\/orders\/\d+/, 'get', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/orders\/(\d+)/)?.[1] || '0')
  const order = orders.find(o => o.id === id)
  return order ? { code: 200, message: 'success', data: order } : { code: 404, message: '未找到该订单' }
})

Mock.mock(/\/api\/orders\/batch-delete/, 'post', (options: any) => {
  const { ids } = JSON.parse(options.body)
  orders = orders.filter(o => !ids.includes(o.id)); save()
  return { code: 200, message: '批量删除成功' }
})

Mock.mock(/\/api\/orders/, 'post', (options: any) => {
  const body = JSON.parse(options.body); const order = { id: nextId++, ...body }
  orders.unshift(order); save(); return { code: 200, message: 'success', data: order }
})

Mock.mock(/\/api\/orders\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/orders\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = orders.findIndex(o => o.id === id)
  if (idx !== -1) { orders[idx] = { ...orders[idx], ...body }; save(); return { code: 200, message: 'success' } }
  return { code: 404, message: '未找到该订单' }
})

Mock.mock(/\/api\/orders\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/orders\/(\d+)/)?.[1] || '0')
  orders = orders.filter(o => o.id !== id); save(); return { code: 200, message: '删除成功' }
})
