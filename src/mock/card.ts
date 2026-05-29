import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface MemberCard {
  id: number; cardNo: string; cardType: string; cardLevel: string; openDate: string
  holderName: string; phone: string; balance: number; totalRecharged: number
  validUntil: string; status: string; remark: string
}

const defaults: MemberCard[] = [
  { id: 1, cardNo: 'MK20240001', cardType: 'VIP卡', cardLevel: '钻石', openDate: '2025-01-15', holderName: '张伟', phone: '138****6789', balance: 5230.50, totalRecharged: 15000, validUntil: '2027-01-15', status: '正常', remark: '钻石会员，享8折优惠' },
  { id: 2, cardNo: 'MK20240002', cardType: '年卡', cardLevel: '金卡', openDate: '2025-03-20', holderName: '李娜', phone: '139****8901', balance: 2150.00, totalRecharged: 6000, validUntil: '2026-03-20', status: '正常', remark: '' },
  { id: 3, cardNo: 'MK20240003', cardType: '季卡', cardLevel: '银卡', openDate: '2026-01-10', holderName: '王强', phone: '137****2345', balance: 480.30, totalRecharged: 1200, validUntil: '2026-04-10', status: '正常', remark: '' },
  { id: 4, cardNo: 'MK20240004', cardType: 'VIP卡', cardLevel: '金卡', openDate: '2024-06-01', holderName: '赵丽', phone: '186****3456', balance: 8320.00, totalRecharged: 20000, validUntil: '2027-06-01', status: '正常', remark: '企业客户' },
  { id: 5, cardNo: 'MK20240005', cardType: '普通卡', cardLevel: '标准', openDate: '2025-11-05', holderName: '陈明', phone: '158****7890', balance: 125.80, totalRecharged: 500, validUntil: '2026-11-05', status: '正常', remark: '' },
  { id: 6, cardNo: 'MK20240006', cardType: '年卡', cardLevel: '银卡', openDate: '2025-07-18', holderName: '刘洋', phone: '177****0123', balance: 0.00, totalRecharged: 3000, validUntil: '2026-07-18', status: '冻结', remark: '账户异常，暂时冻结' },
  { id: 7, cardNo: 'MK20240007', cardType: 'VIP卡', cardLevel: '钻石', openDate: '2024-09-09', holderName: '周杰', phone: '133****4567', balance: 15600.00, totalRecharged: 50000, validUntil: '2028-09-09', status: '正常', remark: 'VIP专属客服' },
  { id: 8, cardNo: 'MK20240008', cardType: '季卡', cardLevel: '标准', openDate: '2026-02-28', holderName: '吴敏', phone: '152****8901', balance: 650.00, totalRecharged: 800, validUntil: '2026-05-28', status: '正常', remark: '' },
  { id: 9, cardNo: 'MK20240009', cardType: '普通卡', cardLevel: '标准', openDate: '2025-12-12', holderName: '郑爽', phone: '189****3456', balance: 0.00, totalRecharged: 200, validUntil: '2026-06-12', status: '已过期', remark: '有效期已过' },
  { id: 10, cardNo: 'MK20240010', cardType: '年卡', cardLevel: '金卡', openDate: '2025-04-22', holderName: '孙磊', phone: '156****7890', balance: 3200.00, totalRecharged: 8000, validUntil: '2026-04-22', status: '正常', remark: '' },
  { id: 11, cardNo: 'MK20240011', cardType: 'VIP卡', cardLevel: '金卡', openDate: '2024-11-08', holderName: '马超', phone: '131****2345', balance: 9800.00, totalRecharged: 25000, validUntil: '2027-11-08', status: '正常', remark: '集团客户' },
  { id: 12, cardNo: 'MK20240012', cardType: '普通卡', cardLevel: '标准', openDate: '2026-03-01', holderName: '黄丽', phone: '185****5678', balance: 300.00, totalRecharged: 300, validUntil: '2027-03-01', status: '正常', remark: '' },
  { id: 13, cardNo: 'MK20240013', cardType: '季卡', cardLevel: '银卡', openDate: '2025-08-14', holderName: '林峰', phone: '159****8901', balance: 780.00, totalRecharged: 2000, validUntil: '2026-08-14', status: '冻结', remark: '申请退卡中' },
  { id: 14, cardNo: 'MK20240014', cardType: '年卡', cardLevel: '银卡', openDate: '2025-05-30', holderName: '何雪', phone: '136****0123', balance: 1680.00, totalRecharged: 4000, validUntil: '2026-05-30', status: '正常', remark: '' },
  { id: 15, cardNo: 'MK20240015', cardType: '普通卡', cardLevel: '标准', openDate: '2026-04-10', holderName: '许鹏', phone: '173****6789', balance: 50.00, totalRecharged: 100, validUntil: '2027-04-10', status: '正常', remark: '新用户' },
]

let cards = loadData('cards', defaults)
let nextId = cards.reduce((max, c) => Math.max(max, c.id), 0) + 1
function save() { saveData('cards', cards) }

Mock.mock(/\/api\/cards\/list/, 'get', () => ({ code: 200, message: 'success', data: cards }))
Mock.mock(/\/api\/cards/, 'post', (options: any) => {
  const body = JSON.parse(options.body); const now = new Date().toISOString().slice(0, 10)
  const validUntil = new Date(); validUntil.setFullYear(validUntil.getFullYear() + 1)
  const cardNo = `MK${now.replace(/-/g, '')}${String(nextId).padStart(3, '0')}`
  const card = { id: nextId++, cardNo, openDate: now, validUntil: validUntil.toISOString().slice(0, 10), balance: 0, totalRecharged: 0, status: '正常', ...body }
  cards.unshift(card); save(); return { code: 200, message: '创建成功', data: card }
})
Mock.mock(/\/api\/cards\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/cards\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = cards.findIndex(c => c.id === id)
  if (idx !== -1) { cards[idx] = { ...cards[idx], ...body }; save(); return { code: 200, message: '更新成功' } }
  return { code: 404, message: '未找到该卡' }
})
Mock.mock(/\/api\/cards\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/cards\/(\d+)/)?.[1] || '0')
  cards = cards.filter(c => c.id !== id); save(); return { code: 200, message: '删除成功' }
})
Mock.mock(/\/api\/cards\/\d+\/recharge/, 'post', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/cards\/(\d+)\/recharge/)?.[1] || '0')
  const { amount } = JSON.parse(options.body)
  const card = cards.find(c => c.id === id)
  if (card) { card.balance += amount; card.totalRecharged += amount; save(); return { code: 200, message: '充值成功', data: card } }
  return { code: 404, message: '未找到该卡' }
})
Mock.mock(/\/api\/cards\/\d+\/consumption/, 'get', () => ({
  code: 200, message: 'success',
  data: [
    { id: 1, time: '2026-05-28 14:30:00', station: '北京西单充电站', amount: 88.90, type: '充电消费', balanceAfter: 5319.40 },
    { id: 2, time: '2026-05-25 09:15:00', station: '上海陆家嘴充电站', amount: 56.50, type: '充电消费', balanceAfter: 5375.90 },
    { id: 3, time: '2026-05-20 10:00:00', station: '系统充值', amount: 500.00, type: '余额充值', balanceAfter: 5615.90 },
  ],
}))
