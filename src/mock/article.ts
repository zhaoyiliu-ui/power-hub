import Mock from 'mockjs'
import { loadData, saveData } from './storage'

interface Article {
  id: number; title: string; type: string; importance: string; channels: string[]
  author: string; content: string; summary: string; cover: string; viewCount: number
  contactPhone: string; contactPerson: string; publishTime: string; updateTime: string; status: string
}

const defaults: Article[] = [
  { id: 1, title: '2026年度充电站加盟招商公告', type: '招商类', importance: '一级', channels: ['站内信', '公众号', '官网'], author: '市场部', content: '为积极响应国家新能源政策，动力港现面向全国招募充电站加盟合作伙伴。我们提供一站式建站方案，包括设备采购、场地勘察、运营培训等全方位支持。加盟热线：400-888-6666。', summary: '面向全国招募充电站加盟合作伙伴，提供一站式建站方案。', cover: '', viewCount: 3256, contactPhone: '400-888-6666', contactPerson: '王经理', publishTime: '2026-05-01 09:00:00', updateTime: '2026-05-20 14:30:00', status: '已发布' },
  { id: 2, title: '北京朝阳区新建充电站招商项目', type: '招商类', importance: '一级', channels: ['站内信', '小程序', '官网'], author: '招商部', content: '北京朝阳区核心地段新建大型充电站项目招商。地理位置优越，日均车流量超5000辆，预计配置120个充电桩位。投资回报周期约2.5年，欢迎有意向的投资者洽谈合作。', summary: '北京朝阳区核心地段新建大型充电站，120个桩位，回收周期约2.5年。', cover: '', viewCount: 2189, contactPhone: '010-8888-9999', contactPerson: '赵总监', publishTime: '2026-04-25 10:00:00', updateTime: '2026-05-19 16:00:00', status: '已发布' },
  { id: 3, title: '深圳新能源充电设施补贴政策解读', type: '公告类', importance: '二级', channels: ['站内信', '公众号'], author: '政策研究室', content: '根据深圳市最新发布的新能源充电设施补贴政策，新建充电站可享受最高30%的建设补贴，运营补贴按充电量每度0.2元计算。详细政策文件可咨询当地发改委。', summary: '深圳新建充电站最高享30%建设补贴，运营补贴0.2元/度。', cover: '', viewCount: 4567, contactPhone: '0755-6666-7777', contactPerson: '政策顾问', publishTime: '2026-05-15 08:30:00', updateTime: '2026-05-15 08:30:00', status: '已发布' },
  { id: 4, title: '充电桩设备供应商招募通知', type: '广告类', importance: '二级', channels: ['站内信', '官网'], author: '采购部', content: '动力港现面向社会公开招募充电桩设备供应商。要求：具备CCC认证，年产能≥5000台，提供3年以上质保服务。报名截止日期：2026年6月30日。', summary: '公开招募充电桩设备供应商，要求CCC认证，年产能≥5000台。', cover: '', viewCount: 1532, contactPhone: '021-3333-4444', contactPerson: '采购经理', publishTime: '2026-05-10 11:00:00', updateTime: '2026-05-18 09:00:00', status: '已发布' },
  { id: 5, title: '成都天府新区充电站合作开发方案', type: '招商类', importance: '一级', channels: ['站内信', '公众号', '小程序', '官网'], author: '招商部', content: '成都天府新区规划建设5座大型充电站，总面积约20000平方米。本项目采用合资开发模式，我方提供场地和技术，合作方提供资金，收益按投资比例分成。', summary: '成都天府新区5座大型充电站合资开发，总面积20000㎡。', cover: '', viewCount: 1890, contactPhone: '028-9999-8888', contactPerson: '陈经理', publishTime: '2026-05-08 14:00:00', updateTime: '2026-05-22 10:00:00', status: '已发布' },
  { id: 6, title: '关于调整充电服务费标准的预通知', type: '提示类', importance: '三级', channels: ['站内信'], author: '运营部', content: '因电力成本调整，自2026年7月1日起，部分站点充电服务费将有微调。具体调整幅度详见后续正式通知，请各加盟站点做好相关准备。', summary: '7月1日起部分站点服务费将微调，请各加盟站点做好准备。', cover: '', viewCount: 892, contactPhone: '', contactPerson: '运营部', publishTime: '2026-05-20 16:00:00', updateTime: '2026-05-20 16:00:00', status: '已发布' },
  { id: 7, title: '动力港2026下半年招商规划（内部）', type: '招商类', importance: '二级', channels: ['站内信'], author: '市场部', content: '2026年下半年公司计划在全国新增50座充电站，重点布局长三角和珠三角地区。优先考虑与商业地产开发商合作，利用现有停车场资源，降低建设成本。', summary: '下半年计划新增50座充电站，重点布局长三角和珠三角。', cover: '', viewCount: 567, contactPhone: '', contactPerson: '市场总监', publishTime: '', updateTime: '2026-05-25 09:00:00', status: '草稿' },
  { id: 8, title: '武汉光谷充电站招商项目评估报告', type: '招商类', importance: '二级', channels: [], author: '投资分析部', content: '武汉光谷区域充电站项目可行性分析：区域新能源汽车保有量年增长35%，现有充电设施覆盖率仅40%。建议优先建设快充桩，预期投资回收期3年，内部收益率约18%。', summary: '武汉光谷项目可行性分析，回收期3年，IRR约18%。', cover: '', viewCount: 345, contactPhone: '027-5555-6666', contactPerson: '分析师李工', publishTime: '', updateTime: '2026-05-28 10:00:00', status: '草稿' },
  { id: 9, title: '充电站日常运营维护指南（2026版）', type: '日常类', importance: '四级', channels: ['站内信', '小程序'], author: '技术支持部', content: '本指南涵盖充电站日常巡检流程、设备保养周期、故障应急处理方案等内容。建议各站点运营人员每月进行一次完整巡检，确保设备正常运行。', summary: '涵盖日常巡检、设备保养、故障应急处理等内容。', cover: '', viewCount: 1234, contactPhone: '', contactPerson: '技术支持', publishTime: '2026-04-01 08:00:00', updateTime: '2026-05-12 15:00:00', status: '已发布' },
  { id: 10, title: '广州花城广场充电站异常情况通报', type: '告警类', importance: '一级', channels: ['站内信', '公众号'], author: '安监部', content: '5月29日广州花城广场充电站3号桩发生通信故障，技术人员已在现场排查处理。预计今日18:00前恢复。期间请用户使用其他充电桩，给您带来的不便敬请谅解。', summary: '广州花城广场3号桩通信故障，预计18:00前恢复。', cover: '', viewCount: 2678, contactPhone: '020-7777-8888', contactPerson: '值班工程师', publishTime: '2026-05-29 10:00:00', updateTime: '2026-05-29 11:30:00', status: '已发布' },
  { id: 11, title: '杭州西湖区充电站商业合作邀请函', type: '广告类', importance: '三级', channels: ['公众号', '小程序', 'H5'], author: '市场部', content: '杭州西湖区计划新增3座智能充电站，现邀请商业合作伙伴共同开发。合作方式灵活，可采取租赁场地、合资建设或品牌加盟等多种模式。', summary: '杭州西湖区3座智能充电站招商，多种合作模式可选。', cover: '', viewCount: 1456, contactPhone: '0571-8888-7777', contactPerson: '钱经理', publishTime: '2026-05-18 09:00:00', updateTime: '2026-05-18 09:00:00', status: '已发布' },
  { id: 12, title: '动力港会员体系4.0升级公告', type: '公告类', importance: '二级', channels: ['站内信', '公众号', '小程序', 'H5', '官网'], author: '产品部', content: '动力港会员体系将于6月1日起升级至4.0版本。新增钻石会员等级，积分兑换规则优化，年度消费满5000元自动升级。详情请登录APP查看。', summary: '会员体系6月1日升级4.0，新增钻石等级，消费满5000自动升级。', cover: '', viewCount: 5123, contactPhone: '', contactPerson: '产品经理', publishTime: '2026-05-25 07:00:00', updateTime: '2026-05-25 07:00:00', status: '已发布' },
]

let articles = loadData('articles', defaults)
let nextId = articles.reduce((max, a) => Math.max(max, a.id), 0) + 1
function save() { saveData('articles', articles) }

Mock.mock(/\/api\/articles\/list/, 'get', () => ({ code: 200, message: 'success', data: articles }))
Mock.mock(/\/api\/articles/, 'post', (options: any) => {
  const body = JSON.parse(options.body)
  const article = { id: nextId++, cover: '', viewCount: 0, publishTime: '', status: '草稿', updateTime: new Date().toISOString().replace('T', ' ').slice(0, 19), ...body }
  articles.unshift(article); save(); return { code: 200, message: '创建成功', data: article }
})
Mock.mock(/\/api\/articles\/\d+/, 'put', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/articles\/(\d+)/)?.[1] || '0')
  const body = JSON.parse(options.body); const idx = articles.findIndex(a => a.id === id)
  if (idx !== -1) { articles[idx] = { ...articles[idx], ...body, updateTime: new Date().toISOString().replace('T', ' ').slice(0, 19) }; save(); return { code: 200, message: '更新成功' } }
  return { code: 404, message: '未找到该文章' }
})
Mock.mock(/\/api\/articles\/\d+/, 'delete', (options: any) => {
  const id = parseInt(options.url.match(/\/api\/articles\/(\d+)/)?.[1] || '0')
  articles = articles.filter(a => a.id !== id); save(); return { code: 200, message: '删除成功' }
})
