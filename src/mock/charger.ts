import Mock from 'mockjs'

interface Charger {
  id: string
  stationId: string
  status: string
  voltage: string
  current: string
  power: string
  temperature: string
  progress: number
}

const chargers: Charger[] = [
  { id: 'CD1001', stationId: '1', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1002', stationId: '1', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '29°C', progress: 70 },
  { id: 'CD1003', stationId: '1', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1004', stationId: '2', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 70 },
  { id: 'CD1005', stationId: '2', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '30°C', progress: 70 },
  { id: 'CD1006', stationId: '2', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 85 },
  { id: 'CD1007', stationId: '2', status: '故障/离线', voltage: '0V', current: '0A', power: '0kW', temperature: '25°C', progress: 0 },
  { id: 'CD1008', stationId: '3', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 60 },
  { id: 'CD1009', stationId: '3', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1010', stationId: '3', status: '排队中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1011', stationId: '3', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1012', stationId: '3', status: '排队中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1013', stationId: '1', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1014', stationId: '2', status: '已预约', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1015', stationId: '2', status: '空闲中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 0 },
  { id: 'CD1016', stationId: '1', status: '充电中', voltage: '314V', current: '212.2A', power: '21kW', temperature: '32°C', progress: 55 },
  { id: 'CD1017', stationId: '3', status: '故障/离线', voltage: '0V', current: '0A', power: '0kW', temperature: '25°C', progress: 0 },
  { id: 'CD1018', stationId: '1', status: '故障/离线', voltage: '0V', current: '0A', power: '0kW', temperature: '25°C', progress: 0 },
  { id: 'CD1019', stationId: '3', status: '故障/离线', voltage: '0V', current: '0A', power: '0kW', temperature: '25°C', progress: 0 },
]

const stations = [
  { label: '全部站点', value: '' },
  { label: '北京西单充电站', value: '1' },
  { label: '上海陆家嘴充电站', value: '2' },
  { label: '广州花城广场充电站', value: '3' },
]

Mock.mock(/\/api\/chargers\/list/, 'get', () => ({
  code: 200, message: 'success', data: chargers,
}))

Mock.mock(/\/api\/chargers\/stations/, 'get', () => ({
  code: 200, message: 'success', data: stations,
}))
