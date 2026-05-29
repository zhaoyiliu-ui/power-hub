import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface Station {
  id: number; name: string; stationId: string; city: string; fastCharge: number
  slowCharge: number; status: string; charging: number; fault: number; manager: string; phone: string
}

const defaults: Station[] = [
  { id: 1, name: '北京西单充电站', stationId: 'VXZ10001', city: '北京', fastCharge: 95, slowCharge: 40, status: '空闲中', charging: 10, fault: 1, manager: '张伟', phone: '17876554801' },
  { id: 2, name: '上海陆家嘴充电站', stationId: 'VXZ10002', city: '上海', fastCharge: 90, slowCharge: 35, status: '使用中', charging: 20, fault: 2, manager: '李娜', phone: '17876554802' },
  { id: 3, name: '广州花城广场充电站', stationId: 'VXZ10003', city: '广州', fastCharge: 85, slowCharge: 38, status: '使用中', charging: 5, fault: 0, manager: '王强', phone: '17876554803' },
  { id: 4, name: '深圳大梅沙充电站', stationId: 'VXZ10004', city: '深圳', fastCharge: 80, slowCharge: 30, status: '空闲中', charging: 15, fault: 1, manager: '赵敏', phone: '17876554804' },
  { id: 5, name: '成都天府广场充电站', stationId: 'VXZ10005', city: '成都', fastCharge: 88, slowCharge: 37, status: '待维修', charging: 12, fault: 2, manager: '李晓华', phone: '17876554805' },
  { id: 6, name: '西安钟鼓楼充电站', stationId: 'VXZ10006', city: '西安', fastCharge: 82, slowCharge: 33, status: '维护中', charging: 8, fault: 0, manager: '刘伟', phone: '17876554806' },
  { id: 7, name: '杭州西湖充电站', stationId: 'VXZ10007', city: '杭州', fastCharge: 75, slowCharge: 29, status: '空闲中', charging: 18, fault: 3, manager: '陈芳', phone: '17876554807' },
  { id: 8, name: '南京夫子庙充电站', stationId: 'VXZ10008', city: '南京', fastCharge: 89, slowCharge: 40, status: '使用中', charging: 22, fault: 1, manager: '黄伟', phone: '17876554808' },
  { id: 9, name: '天津意大利风情区充电站', stationId: 'VXZ10009', city: '天津', fastCharge: 87, slowCharge: 36, status: '使用中', charging: 6, fault: 0, manager: '吴敏', phone: '17876554809' },
  { id: 10, name: '青岛栈桥充电站', stationId: 'VXZ10010', city: '青岛', fastCharge: 91, slowCharge: 32, status: '空闲中', charging: 25, fault: 1, manager: '杨杰', phone: '17876554810' },
]

let stations = loadData('stations', defaults)
let nextId = stations.reduce((max, s) => Math.max(max, s.id), 0) + 1

Mock.mock(/\/api\/stations\/statistics/, 'get', () => ({
  code: 200, message: 'success',
  data: {
    totalCharge: stations.reduce((s, st) => s + (st.fastCharge + st.slowCharge) * 1500, 0),
    totalCount: stations.reduce((s, st) => s + st.charging + st.fault * 3 + 50, 0),
    serviceArea: stations.length,
    totalRevenue: 5622178,
  },
}))

Mock.mock(/\/api\/stations\/list/, 'get', () => ({ code: 200, message: 'success', data: stations }))

Mock.mock(/\/api\/stations\/\d+/, 'put', (options: any) => {
  const url = options.url; const id = parseInt(url.match(/\/api\/stations\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = stations.findIndex(s => s.id === id)
  if (idx !== -1) { stations[idx] = { ...stations[idx], ...body }; saveData('stations', stations); return { code: 200, message: '编辑成功' } }
  return { code: 404, message: '未找到该站点' }
})

Mock.mock(/\/api\/stations/, 'post', (options: any) => {
  const body = JSON.parse(options.body); const station = { id: nextId++, ...body }
  stations.unshift(station); saveData('stations', stations)
  return { code: 200, message: '新增成功', data: station }
})

Mock.mock(/\/api\/stations\/\d+/, 'delete', (options: any) => {
  const url = options.url; const id = parseInt(url.match(/\/api\/stations\/(\d+)/)?.[1] || '0')
  stations = stations.filter(s => s.id !== id); saveData('stations', stations)
  return { code: 200, message: '删除成功' }
})
