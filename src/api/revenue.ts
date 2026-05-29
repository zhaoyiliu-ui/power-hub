import { get } from '@/utils/https'

export function getRevenueList() {
  return get('/api/revenue/list')
}
