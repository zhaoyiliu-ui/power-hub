import { get } from '@/utils/https'

export function getDashboardDeviceStatus() {
  return get('/api/dashboard/device-status')
}

export function getDashboardRevenueRank() {
  return get('/api/dashboard/revenue-rank')
}

export function getDashboardAlarmList() {
  return get('/api/dashboard/alarm-list')
}

export function getDashboardEnergyChart() {
  return get('/api/dashboard/energy-chart')
}

export function getDashboardEnergyPie() {
  return get('/api/dashboard/energy-pie')
}

export function getDashboardDeviceRadar() {
  return get('/api/dashboard/device-radar')
}

export function getDashboardHourlyVolume() {
  return get('/api/dashboard/hourly-volume')
}
