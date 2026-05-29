import { get, post, put, del } from '@/utils/https'

export function getAlarmList() { return get('/api/alarms/list') }
export function processAlarm(id: number, data: { status?: string; handler?: string; handleNote?: string }) {
  return put(`/api/alarms/${id}/process`, data)
}
export function batchProcessAlarms(ids: number[], status?: string, handler?: string) {
  return post('/api/alarms/batch-process', { ids, status, handler })
}
export function batchCloseAlarms(ids: number[]) { return post('/api/alarms/batch-close', { ids }) }
export function closeAlarm(id: number) { return del(`/api/alarms/${id}`) }
