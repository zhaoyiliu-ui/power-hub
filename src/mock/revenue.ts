import Mock from 'mockjs'

const revenueList = [
  { id: 1, name: '北京西单充电站', stationId: 'VXZ10001', city: '北京', totalChargers: 135, dailyIncome: 18250, dailyChange: -5.3, monthlyIncome: 21550, monthlyChange: 2.3, electricityRevenue: 7563, parkingRevenue: 2356, serviceRevenue: 5633, memberDeposit: 2698 },
  { id: 2, name: '上海陆家嘴充电站', stationId: 'VXZ10002', city: '上海', totalChargers: 125, dailyIncome: 21500, dailyChange: 2.5, monthlyIncome: 50000, monthlyChange: 2.4, electricityRevenue: 8000, parkingRevenue: 3000, serviceRevenue: 7000, memberDeposit: 3500 },
  { id: 3, name: '广州花城广场充电站', stationId: 'VXZ10003', city: '广州', totalChargers: 123, dailyIncome: 22000, dailyChange: 3, monthlyIncome: 52000, monthlyChange: 3.5, electricityRevenue: 8200, parkingRevenue: 3100, serviceRevenue: 7100, memberDeposit: 3600 },
  { id: 4, name: '深圳大梅沙充电站', stationId: 'VXZ10004', city: '深圳', totalChargers: 110, dailyIncome: 21000, dailyChange: -1.8, monthlyIncome: 49000, monthlyChange: -2.6, electricityRevenue: 7800, parkingRevenue: 2900, serviceRevenue: 6900, memberDeposit: 3400 },
  { id: 5, name: '成都天府广场充电站', stationId: 'VXZ10005', city: '成都', totalChargers: 125, dailyIncome: 22400, dailyChange: 3.5, monthlyIncome: 53000, monthlyChange: -0.1, electricityRevenue: 8300, parkingRevenue: 3200, serviceRevenue: 7200, memberDeposit: 3700 },
  { id: 6, name: '西安钟鼓楼充电站', stationId: 'VXZ10006', city: '西安', totalChargers: 115, dailyIncome: 21350, dailyChange: -2.2, monthlyIncome: 51000, monthlyChange: -0.8, electricityRevenue: 7900, parkingRevenue: 2950, serviceRevenue: 7050, memberDeposit: 3450 },
  { id: 7, name: '杭州西湖充电站', stationId: 'VXZ10007', city: '杭州', totalChargers: 104, dailyIncome: 20500, dailyChange: 1.5, monthlyIncome: 48000, monthlyChange: 0.7, electricityRevenue: 7600, parkingRevenue: 2800, serviceRevenue: 6800, memberDeposit: 3300 },
  { id: 8, name: '南京夫子庙充电站', stationId: 'VXZ10008', city: '南京', totalChargers: 129, dailyIncome: 22650, dailyChange: 4, monthlyIncome: 54000, monthlyChange: 6.2, electricityRevenue: 8400, parkingRevenue: 3250, serviceRevenue: 7250, memberDeposit: 3750 },
  { id: 9, name: '天津意大利风情区充电站', stationId: 'VXZ10009', city: '天津', totalChargers: 123, dailyIncome: 21850, dailyChange: -2.8, monthlyIncome: 51500, monthlyChange: -0.4, electricityRevenue: 8150, parkingRevenue: 3100, serviceRevenue: 7100, memberDeposit: 3500 },
  { id: 10, name: '青岛栈桥充电站', stationId: 'VXZ10010', city: '青岛', totalChargers: 123, dailyIncome: 21650, dailyChange: 2.7, monthlyIncome: 51000, monthlyChange: 3.4, electricityRevenue: 8100, parkingRevenue: 3050, serviceRevenue: 7050, memberDeposit: 3450 },
]

Mock.mock(/\/api\/revenue\/list/, 'get', () => ({
  code: 200, message: 'success', data: revenueList,
}))
