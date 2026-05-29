import { get, post, put, del } from '@/utils/https'

export function getBillingTemplates() { return get('/api/billing/templates') }
export function createBillingTemplate(data: any) { return post('/api/billing/templates', data) }
export function updateBillingTemplate(id: number, data: any) { return put(`/api/billing/templates/${id}`, data) }
export function deleteBillingTemplate(id: number) { return del(`/api/billing/templates/${id}`) }
