import { get } from '@/utils/https'

export function getChargerList() {
  return get('/api/chargers/list')
}

export function getChargerStations() {
  return get('/api/chargers/stations')
}
