import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface Alarm {
  id: number; title: string; type: string; location: string; deviceId: string
  deviceName: string; level: string; status: string; time: string; detail: string
  handler?: string; handleTime?: string; handleNote?: string
}

const defaults: Alarm[] = [
  { id: 1, title: '电流过载告警', type: '电流异常', location: '北京西单充电站', deviceId: 'CD001', deviceName: '60kW直流快充桩', level: '严重', status: '待处理', time: '2026-05-29 09:32:24', detail: '充电桩A相电流突增至额定值1.5倍，持续超过30秒，已触发自动断电保护。' },
  { id: 2, title: '绝缘电阻过低告警', type: '绝缘故障', location: '上海陆家嘴充电站', deviceId: 'CD002', deviceName: '120kW直流快充桩', level: '重要', status: '处理中', time: '2026-05-29 08:01:05', detail: '直流母线对地绝缘电阻降至50kΩ以下，低于安全阈值100kΩ/V。', handler: '张工', handleTime: '2026-05-29 08:30:00' },
  { id: 3, title: '通信中断告警', type: '通信故障', location: '广州花城广场充电站', deviceId: 'CD003', deviceName: '30kW交流桩', level: '一般', status: '已处理', time: '2026-05-28 11:28:46', detail: '充电桩与中心平台通信超时，4G模块可能异常。', handler: '李工', handleTime: '2026-05-28 12:10:00', handleNote: '重启4G模块后恢复' },
  { id: 4, title: '电压波动告警', type: '电压异常', location: '深圳大梅沙充电站', deviceId: 'CD004', deviceName: '60kW直流快充桩', level: '严重', status: '待处理', time: '2026-05-29 07:50:12', detail: '电网电压波动超±15%，充电桩自动降功率运行，当前输出功率仅30kW。' },
  { id: 5, title: '充电枪温度过高', type: '温度异常', location: '成都天府广场充电站', deviceId: 'CD005', deviceName: '120kW直流快充桩', level: '重要', status: '处理中', time: '2026-05-29 06:15:09', detail: '2号充电枪接口温度达85℃，接近安全限值90℃，可能存在接触不良。', handler: '王工', handleTime: '2026-05-29 06:40:00' },
  { id: 6, title: '急停按钮被按下', type: '设备告警', location: '杭州西湖充电站', deviceId: 'CD006', deviceName: '60kW直流快充桩', level: '一般', status: '处理中', time: '2026-05-28 13:17:38', detail: '充电桩急停按钮被触发，已切断所有输出回路，需现场确认后复位。', handler: '赵工', handleTime: '2026-05-28 13:45:00' },
  { id: 7, title: '电源模块故障', type: '硬件故障', location: '武汉光谷充电站', deviceId: 'CD007', deviceName: '120kW直流快充桩', level: '严重', status: '待处理', time: '2026-05-29 05:26:35', detail: '3号电源模块输出异常，输出电压为0，模块故障指示灯亮，需更换模块。' },
  { id: 8, title: '充电桩开门告警', type: '安防告警', location: '南京夫子庙充电站', deviceId: 'CD008', deviceName: '30kW交流桩', level: '重要', status: '已处理', time: '2026-05-27 22:08:11', detail: '充电桩柜门被非授权打开，门禁传感器触发告警。', handler: '陈工', handleTime: '2026-05-27 22:25:00', handleNote: '运维人员正常巡检，已关闭柜门' },
  { id: 9, title: '漏电流告警', type: '漏电保护', location: '天津意大利风情区充电站', deviceId: 'CD009', deviceName: '60kW直流快充桩', level: '严重', status: '待处理', time: '2026-05-29 04:40:50', detail: 'B相漏电流检测值30mA，超过保护阈值，漏电保护器已动作。' },
  { id: 10, title: '电表通信异常', type: '通信故障', location: '青岛栈桥充电站', deviceId: 'CD010', deviceName: '120kW直流快充桩', level: '一般', status: '已处理', time: '2026-05-26 16:55:22', detail: '智能电表RS485通信中断，计量数据无法上传。', handler: '李工', handleTime: '2026-05-26 17:30:00', handleNote: '更换RS485转换器后恢复' },
  { id: 11, title: '防雷器故障告警', type: '安防告警', location: '西安钟鼓楼充电站', deviceId: 'CD011', deviceName: '60kW直流快充桩', level: '重要', status: '待处理', time: '2026-05-29 10:12:33', detail: 'SPD防雷模块状态窗口变为红色，防雷器已失效，雷雨季节需尽快更换。' },
  { id: 12, title: '充电连接异常', type: '充电故障', location: '长沙橘子洲充电站', deviceId: 'CD012', deviceName: '30kW交流桩', level: '一般', status: '处理中', time: '2026-05-29 11:20:05', detail: '车辆充电过程中CP信号异常，充电被中断，疑似车辆侧BMS通信问题。', handler: '周工', handleTime: '2026-05-29 11:35:00' },
]

let alarms = loadData('alarms', defaults)
let nextId = alarms.reduce((max, a) => Math.max(max, a.id), 0) + 1
function save() { saveData('alarms', alarms) }

Mock.mock(/\/api\/alarms\/list/, 'get', () => ({ code: 200, message: 'success', data: alarms }))
Mock.mock(/\/api\/alarms\/\d+\/process/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/alarms\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body)
  const alarm = alarms.find(a => a.id === id)
  if (alarm) { alarm.status = body.status || '处理中'; alarm.handler = body.handler; alarm.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19); alarm.handleNote = body.handleNote; save(); return { code: 200, message: '操作成功' } }
  return { code: 404, message: '未找到该报警' }
})
Mock.mock(/\/api\/alarms\/batch-process/, 'post', (options: any) => {
  const { ids, status, handler } = JSON.parse(options.body)
  ids.forEach((id: number) => { const alarm = alarms.find(a => a.id === id); if (alarm) { alarm.status = status || '处理中'; alarm.handler = handler || '当前用户'; alarm.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19) } })
  save(); return { code: 200, message: '批量处理成功' }
})
Mock.mock(/\/api\/alarms\/batch-close/, 'post', (options: any) => {
  const { ids } = JSON.parse(options.body)
  alarms = alarms.filter(a => !ids.includes(a.id)); save(); return { code: 200, message: '批量关闭成功' }
})
Mock.mock(/\/api\/alarms\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/alarms\/(\d+)/)?.[1] || '0')
  alarms = alarms.filter(a => a.id !== id); save(); return { code: 200, message: '关闭成功' }
})
