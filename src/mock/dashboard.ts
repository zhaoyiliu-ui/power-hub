import Mock from 'mockjs'

const Random = Mock.Random

// 今日设备运行状态
const deviceStatus = {
  updateTime: '2026年05月29日',
  charger: { used: 2263, total: 3398, abnormal: 9, change: -5.2 },
  cabinet: { used: 655, total: 1233, abnormal: 22, change: 3.8 },
  station: { used: 72, total: 95, abnormal: 47, change: -12.6 },
}

// 营收统计表
const revenueRank = [
  { rank: 1, city: '深圳', amount: 662337, change: 12.5, changeType: 'up' },
  { rank: 2, city: '长沙', amount: 565221, change: 8.3, changeType: 'up' },
  { rank: 3, city: '上海', amount: 323234, change: -3.6, changeType: 'down' },
  { rank: 4, city: '广州', amount: 287650, change: 15.2, changeType: 'up' },
  { rank: 5, city: '佛山', amount: 192255, change: -5.8, changeType: 'down' },
  { rank: 6, city: '成都', amount: 165890, change: 21.4, changeType: 'up' },
  { rank: 7, city: '杭州', amount: 138420, change: -2.1, changeType: 'down' },
  { rank: 8, city: '武汉', amount: 95600, change: 18.7, changeType: 'up' },
]

// 故障报警
const alarmList = [
  { date: '2026/05/29', title: '北京西单充电站 3号桩电流过载', type: 'error' },
  { date: '2026/05/29', title: '深圳大梅沙充电站 电压波动告警', type: 'error' },
  { date: '2026/05/29', title: '成都天府广场充电站 枪温过高', type: 'warning' },
  { date: '2026/05/28', title: '广州花城广场充电站 通讯中断', type: 'warning' },
  { date: '2026/05/28', title: '武汉光谷充电站 电源模块故障', type: 'error' },
]

// 电量统计图表数据
const energyChart = {
  xAxis: ['13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'],
  series: [
    { name: '充电量', data: [20, 50, 30, 70, 60, 80, 40, 60, 50] },
    { name: '充电时长', data: [40, 60, 50, 80, 70, 90, 60, 70, 80] },
    { name: '充电概率', data: [30, 40, 60, 50, 70, 20, 30, 40, 60] },
  ],
}

// 能源占比饼图
const energyPie = [
  { value: 1048, name: '充电桩' },
  { value: 735, name: '充电柜' },
  { value: 580, name: '充电站' },
]

// 设备总览雷达图
const deviceRadar = [
  { name: '闲置数', max: 100, value: 35 },
  { name: '报废数', max: 100, value: 12 },
  { name: '更换数', max: 100, value: 28 },
  { name: '维修数', max: 100, value: 45 },
  { name: '故障数', max: 100, value: 22 },
  { name: '使用数', max: 100, value: 78 },
]

Mock.mock(/\/api\/dashboard\/device-status/, 'get', () => ({
  code: 200, message: 'success', data: deviceStatus,
}))

Mock.mock(/\/api\/dashboard\/revenue-rank/, 'get', () => ({
  code: 200, message: 'success', data: revenueRank,
}))

Mock.mock(/\/api\/dashboard\/alarm-list/, 'get', () => ({
  code: 200, message: 'success', data: alarmList,
}))

Mock.mock(/\/api\/dashboard\/energy-chart/, 'get', () => ({
  code: 200, message: 'success', data: energyChart,
}))

Mock.mock(/\/api\/dashboard\/energy-pie/, 'get', () => ({
  code: 200, message: 'success', data: energyPie,
}))

Mock.mock(/\/api\/dashboard\/device-radar/, 'get', () => ({
  code: 200, message: 'success', data: deviceRadar,
}))

// 各时段充电量柱状图
const hourlyVolume = {
  xAxis: ['00:00', '02:00', '04:00', '06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'],
  series: [
    { name: '快充', data: [120, 80, 50, 180, 350, 420, 380, 450, 520, 480, 300, 200] },
    { name: '慢充', data: [200, 150, 100, 220, 280, 310, 290, 320, 350, 340, 260, 180] },
  ],
}

Mock.mock(/\/api\/dashboard\/hourly-volume/, 'get', () => ({
  code: 200, message: 'success', data: hourlyVolume,
}))
