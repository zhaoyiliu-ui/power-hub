import { get, post, put, del } from '@/utils/https'

export function getStationStatistics() { return get('/api/stations/statistics') }
export function getStationList() { return get('/api/stations/list') }
export function createStation(data: any) { return post('/api/stations', data) }
export function updateStation(id: number, data: any) { return put(`/api/stations/${id}`, data) }
export function deleteStation(id: number) { return del(`/api/stations/${id}`) }
