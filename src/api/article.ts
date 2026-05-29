import { get, post, put, del } from '@/utils/https'

export function getArticleList() { return get('/api/articles/list') }
export function createArticle(data: any) { return post('/api/articles', data) }
export function updateArticle(id: number, data: any) { return put(`/api/articles/${id}`, data) }
export function deleteArticle(id: number) { return del(`/api/articles/${id}`) }
