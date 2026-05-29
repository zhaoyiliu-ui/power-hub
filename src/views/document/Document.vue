<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Search, Refresh, Plus, Edit, Delete, Download, View, Promotion, Reading, DataLine, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { getArticleList, createArticle, updateArticle, deleteArticle } from '@/api/article'

const loading = ref(true)
const articles = ref<any[]>([])
let nextId = 13

const articleTypesList = ['招商类', '广告类', '公告类', '提示类', '日常类', '告警类', '其他']
const importanceLevels = ['一级', '二级', '三级', '四级']
const channelOptions = ['站内信', '公众号', '小程序', 'H5', '官网']

onMounted(async () => {
  try {
    const res = await getArticleList()
    articles.value = res.data
    nextId = articles.value.length + 1
  } finally {
    loading.value = false
  }
})

const filterType = ref('全部')
const filterImportance = ref('全部')
const filterChannel = ref('全部')
const filterStatus = ref('')
const searchKeyword = ref('')

const filteredArticles = computed(() => {
  let list = articles.value
  if (filterType.value !== '全部') list = list.filter(a => a.type === filterType.value)
  if (filterImportance.value !== '全部') list = list.filter(a => a.importance === filterImportance.value)
  if (filterChannel.value !== '全部') list = list.filter(a => a.channels.includes(filterChannel.value))
  if (filterStatus.value) list = list.filter(a => a.status === filterStatus.value)
  if (searchKeyword.value.trim()) {
    const kw = searchKeyword.value.trim()
    list = list.filter(a => a.title.includes(kw) || a.summary.includes(kw) || a.author.includes(kw))
  }
  return list
})

const stats = computed(() => ({
  total: articles.value.length,
  published: articles.value.filter(a => a.status === '已发布').length,
  draft: articles.value.filter(a => a.status === '草稿').length,
  totalViews: articles.value.filter(a => a.status === '已发布').reduce((s, a) => s + a.viewCount, 0),
  invited: articles.value.filter(a => a.type === '招商类').length,
}))

const selectType = (type: string) => { filterType.value = type }
const selectImportance = (level: string) => { filterImportance.value = level }
const selectChannel = (ch: string) => { filterChannel.value = ch }

const currentPage = ref(1)
const pageSize = ref(10)
const paginatedArticles = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredArticles.value.slice(start, start + pageSize.value)
})
const totalFiltered = computed(() => filteredArticles.value.length)
const handleSearch = () => { currentPage.value = 1 }
const handlePageChange = (page: number) => { currentPage.value = page }
const handleSizeChange = () => { currentPage.value = 1 }

const dialogVisible = ref(false)
const dialogTitle = ref('新建文章')
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const formData = reactive({ title: '', type: '招商类', importance: '三级', channels: [] as string[], author: '', content: '', summary: '', contactPhone: '', contactPerson: '' })
const formRules: FormRules = {
  title: [{ required: true, message: '请输入文章标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入文章内容', trigger: 'blur' }],
  summary: [{ required: true, message: '请输入文章摘要', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者/部门', trigger: 'blur' }],
}

const resetForm = () => { formData.title = ''; formData.type = '招商类'; formData.importance = '三级'; formData.channels = []; formData.author = ''; formData.content = ''; formData.summary = ''; formData.contactPhone = ''; formData.contactPerson = '' }
const handleCreate = () => { dialogTitle.value = '新建招商文章'; isEditing.value = false; editingId.value = null; resetForm(); dialogVisible.value = true }
const handleEdit = (row: any) => {
  dialogTitle.value = '编辑文章'; isEditing.value = true; editingId.value = row.id
  formData.title = row.title; formData.type = row.type; formData.importance = row.importance; formData.channels = [...row.channels]
  formData.author = row.author; formData.content = row.content; formData.summary = row.summary; formData.contactPhone = row.contactPhone; formData.contactPerson = row.contactPerson
  dialogVisible.value = true
}

const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    if (formData.channels.length === 0) { ElMessage.warning('请至少选择一个发布渠道'); return }
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
    if (isEditing.value && editingId.value !== null) {
      await updateArticle(editingId.value, { ...formData, updateTime: now })
      const target = articles.value.find(a => a.id === editingId.value)
      if (target) { Object.assign(target, formData); target.updateTime = now }
      ElMessage.success('文章已更新')
    } else {
      articles.value.unshift({ id: nextId++, ...formData, cover: '', viewCount: 0, publishTime: '', updateTime: now, status: '草稿' })
      ElMessage.success('文章创建成功（草稿状态）')
    }
    dialogVisible.value = false
  })
}

const handlePublish = (row: any) => {
  const action = row.status === '已发布' ? '下线' : '发布'
  ElMessageBox.confirm(`确定${action}「${row.title}」吗？`, `${action}确认`, { confirmButtonText: `确定${action}`, cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
      row.status = row.status === '已发布' ? '草稿' : '已发布'
      row.publishTime = row.status === '已发布' ? now : ''
      await updateArticle(row.id, { status: row.status, publishTime: row.publishTime })
      ElMessage.success(`文章已${action}`)
    }).catch(() => {})
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm(`确定删除文章「${row.title}」吗？`, '删除确认', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => { await deleteArticle(row.id); articles.value = articles.value.filter(a => a.id !== row.id); ElMessage.success('文章已删除') }).catch(() => {})
}

const previewVisible = ref(false)
const previewArticle = ref<any>(null)
const handlePreview = (row: any) => { previewArticle.value = row; previewVisible.value = true }

const handleExport = () => {
  const headers = ['ID', '标题', '类型', '重要程度', '发布渠道', '作者', '阅读量', '联系人', '联系电话', '发布时间', '状态']
  const rows = filteredArticles.value.map(a => [a.id, a.title, a.type, a.importance, a.channels.join('/'), a.author, a.viewCount, a.contactPerson, a.contactPhone, a.publishTime, a.status])
  const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n')
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a'); link.href = url; link.download = `招商文章数据_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
  URL.revokeObjectURL(url); ElMessage.success('导出成功')
}

const getTypeTag = (type: string) => { const map: Record<string, string> = { '招商类': 'warning', '广告类': '', '公告类': 'primary', '提示类': 'success', '日常类': 'info', '告警类': 'danger', '其他': 'info' }; return map[type] || 'info' }
const getImportanceTag = (level: string) => { const map: Record<string, string> = { '一级': 'danger', '二级': 'warning', '三级': 'info', '四级': '' }; return map[level] || 'info' }
const getStatusType = (status: string) => status === '已发布' ? 'success' : 'info'
const getChannelTag = (ch: string) => { const map: Record<string, string> = { '站内信': '', '公众号': 'success', '小程序': 'primary', 'H5': 'warning', '官网': 'danger' }; return map[ch] || 'info' }
</script>

<template>
  <div class="document-container" v-loading="loading">
    <el-row :gutter="16" class="stats-row">
      <el-col :span="4">
        <el-card shadow="always" class="stat-card stat-articles"><div class="stat-content"><div class="stat-icon"><el-icon :size="28"><Reading /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.total }}</div><div class="stat-label">文章总数</div></div></div></el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="always" class="stat-card stat-published"><div class="stat-content"><div class="stat-icon"><el-icon :size="28"><CircleCheck /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.published }}<span class="stat-sub"> / {{ stats.draft }} 草稿</span></div><div class="stat-label">已发布 / 草稿</div></div></div></el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="always" class="stat-card stat-views"><div class="stat-content"><div class="stat-icon"><el-icon :size="28"><DataLine /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.totalViews.toLocaleString() }}</div><div class="stat-label">总阅读量</div></div></div></el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="always" class="stat-card stat-invite"><div class="stat-content"><div class="stat-icon"><el-icon :size="28"><Promotion /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.invited }}<span class="stat-sub"> 篇</span></div><div class="stat-label">招商类文章</div></div></div></el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="always" class="stat-card stat-export"><div class="stat-content"><el-button type="primary" @click="handleExport" style="width: 100%"><el-icon><Download /></el-icon> 导出数据</el-button></div></el-card>
      </el-col>
    </el-row>
    <el-card shadow="always" class="search-card">
      <el-row :gutter="14" align="middle">
        <el-col :span="5"><el-input v-model="searchKeyword" placeholder="搜索标题/摘要/作者" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="3"><el-select v-model="filterStatus" placeholder="发布状态" clearable @change="handleSearch"><el-option label="已发布" value="已发布" /><el-option label="草稿" value="草稿" /></el-select></el-col>
        <el-col :span="4">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="() => { searchKeyword = ''; filterStatus = ''; filterType = '全部'; filterImportance = '全部'; filterChannel = '全部'; currentPage = 1 }"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-col>
        <el-col :span="12" style="text-align: right"><el-button type="primary" @click="handleCreate"><el-icon><Plus /></el-icon> 新建文章</el-button></el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="filter-card">
      <div class="filter-row"><span class="filter-label">文章类型</span><div class="filter-buttons"><el-button v-for="t in ['全部', ...articleTypesList]" :key="t" :type="filterType === t ? 'primary' : 'default'" size="small" plain @click="selectType(t)">{{ t }}</el-button></div></div>
      <div class="filter-row"><span class="filter-label">重要程度</span><div class="filter-buttons"><el-button v-for="l in ['全部', ...importanceLevels]" :key="l" :type="filterImportance === l ? 'primary' : 'default'" size="small" plain @click="selectImportance(l)">{{ l }}</el-button></div></div>
      <div class="filter-row"><span class="filter-label">发布渠道</span><div class="filter-buttons"><el-button v-for="ch in ['全部', ...channelOptions]" :key="ch" :type="filterChannel === ch ? 'primary' : 'default'" size="small" plain @click="selectChannel(ch)">{{ ch }}</el-button></div></div>
    </el-card>
    <el-card shadow="always" class="table-card">
      <el-table :data="paginatedArticles" border stripe>
        <el-table-column prop="id" label="ID" width="50" align="center" />
        <el-table-column prop="title" label="文章标题" min-width="200" show-overflow-tooltip><template #default="scope"><span class="article-title" @click="handlePreview(scope.row)">{{ scope.row.title }}</span></template></el-table-column>
        <el-table-column label="类型" width="90" align="center"><template #default="scope"><el-tag :type="getTypeTag(scope.row.type)" size="small">{{ scope.row.type }}</el-tag></template></el-table-column>
        <el-table-column label="级别" width="75" align="center"><template #default="scope"><el-tag :type="getImportanceTag(scope.row.importance)" size="small" effect="dark">{{ scope.row.importance }}</el-tag></template></el-table-column>
        <el-table-column label="发布渠道" width="150">
          <template #default="scope">
            <el-tag v-for="ch in scope.row.channels" :key="ch" :type="getChannelTag(ch)" size="small" style="margin: 1px 2px">{{ ch }}</el-tag>
            <span v-if="scope.row.channels.length === 0" style="color: #c0c4cc">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="author" label="作者" width="90" />
        <el-table-column label="阅读量" width="85" align="right"><template #default="scope"><span class="view-count">{{ scope.row.viewCount.toLocaleString() }}</span></template></el-table-column>
        <el-table-column label="状态" width="85" align="center"><template #default="scope"><el-tag :type="getStatusType(scope.row.status)" size="small">{{ scope.row.status }}</el-tag></template></el-table-column>
        <el-table-column label="发布时间" width="155" show-overflow-tooltip>
          <template #default="scope"><span v-if="scope.row.publishTime" class="time-text">{{ scope.row.publishTime }}</span><span v-else style="color: #c0c4cc">未发布</span></template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right" align="center">
          <template #default="scope">
            <el-button size="small" type="primary" link @click="handlePreview(scope.row)"><el-icon><View /></el-icon> 预览</el-button>
            <el-button size="small" link @click="handlePublish(scope.row)">{{ scope.row.status === '已发布' ? '下线' : '发布' }}</el-button>
            <el-button size="small" link @click="handleEdit(scope.row)"><el-icon><Edit /></el-icon></el-button>
            <el-button size="small" type="danger" link @click="handleDelete(scope.row)"><el-icon><Delete /></el-icon></el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="paginatedArticles.length === 0" description="暂无匹配的文章" />
      <div class="pagination">
        <span class="total-info">共 {{ totalFiltered }} 条</span>
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="totalFiltered" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="780px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <el-row :gutter="20">
          <el-col :span="16"><el-form-item label="文章标题" prop="title"><el-input v-model="formData.title" placeholder="请输入文章标题" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="作者" prop="author"><el-input v-model="formData.author" placeholder="部门/姓名" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8"><el-form-item label="文章类型"><el-select v-model="formData.type" style="width: 100%"><el-option v-for="t in articleTypesList" :key="t" :label="t" :value="t" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="重要程度"><el-select v-model="formData.importance" style="width: 100%"><el-option v-for="l in importanceLevels" :key="l" :label="l" :value="l" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="发布渠道" required><el-select v-model="formData.channels" multiple placeholder="选择渠道" style="width: 100%"><el-option v-for="ch in channelOptions" :key="ch" :label="ch" :value="ch" /></el-select></el-form-item></el-col>
        </el-row>
        <el-form-item label="文章摘要" prop="summary"><el-input v-model="formData.summary" type="textarea" :rows="2" placeholder="请填写文章摘要，用于列表展示" /></el-form-item>
        <el-form-item label="正文内容" prop="content"><el-input v-model="formData.content" type="textarea" :rows="10" placeholder="请输入文章正文内容..." /></el-form-item>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="联系人"><el-input v-model="formData.contactPerson" placeholder="招商联系人（选填）" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话"><el-input v-model="formData.contactPhone" placeholder="联系电话（选填）" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="handleSubmit">保存</el-button></template>
    </el-dialog>

    <el-dialog v-model="previewVisible" title="文章预览" width="700px">
      <div v-if="previewArticle" class="article-preview">
        <h1 class="preview-title">{{ previewArticle.title }}</h1>
        <div class="preview-meta">
          <el-tag :type="getTypeTag(previewArticle.type)" size="small">{{ previewArticle.type }}</el-tag>
          <el-tag :type="getImportanceTag(previewArticle.importance)" size="small" effect="dark">{{ previewArticle.importance }}</el-tag>
          <span class="meta-item">{{ previewArticle.author }}</span>
          <span class="meta-item">{{ previewArticle.publishTime || '未发布' }}</span>
          <span class="meta-item">阅读 {{ previewArticle.viewCount }}</span>
        </div>
        <el-divider />
        <div class="preview-summary"><strong>摘要：</strong>{{ previewArticle.summary }}</div>
        <div class="preview-content">{{ previewArticle.content }}</div>
        <el-divider />
        <div class="preview-channels"><span class="channel-label">发布渠道：</span><el-tag v-for="ch in previewArticle.channels" :key="ch" :type="getChannelTag(ch)" size="small" style="margin-right: 6px">{{ ch }}</el-tag><span v-if="previewArticle.channels.length === 0" style="color: #c0c4cc">未设置</span></div>
        <div v-if="previewArticle.contactPerson" class="preview-contact"><span>招商联系：{{ previewArticle.contactPerson }}</span><span v-if="previewArticle.contactPhone" style="margin-left: 16px">电话：{{ previewArticle.contactPhone }}</span></div>
      </div>
      <template #footer><el-button @click="previewVisible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.document-container { padding: 20px; }
.stats-row { margin-bottom: 16px; }
.stat-card { cursor: default; transition: transform 0.2s; }
.stat-card:hover { transform: translateY(-2px); }
.stat-content { display: flex; align-items: center; gap: 12px; }
.stat-icon { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 10px; color: #fff; flex-shrink: 0; }
.stat-articles .stat-icon { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.stat-published .stat-icon { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }
.stat-views .stat-icon { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
.stat-invite .stat-icon { background: linear-gradient(135deg, #fa8231 0%, #f7b731 100%); }
.stat-export .stat-content { justify-content: center; }
.stat-value { font-size: 20px; font-weight: 700; color: #303133; line-height: 1.2; }
.stat-sub { font-size: 12px; font-weight: 400; color: #909399; }
.stat-label { font-size: 12px; color: #909399; margin-top: 1px; }
.search-card { margin-bottom: 15px; }
.filter-card { margin-bottom: 15px; }
.table-card { padding-bottom: 10px; }
.filter-row { display: flex; align-items: flex-start; margin-bottom: 12px; }
.filter-row:last-child { margin-bottom: 0; }
.filter-label { width: 80px; line-height: 28px; color: #606266; font-size: 14px; flex-shrink: 0; }
.filter-buttons { display: flex; flex-wrap: wrap; gap: 8px; }
.article-title { color: #409eff; cursor: pointer; }
.article-title:hover { text-decoration: underline; }
.view-count { font-weight: 600; color: #303133; }
.time-text { font-size: 12px; color: #909399; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 12px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
.article-preview { padding: 10px 0; }
.preview-title { font-size: 22px; font-weight: 700; color: #303133; margin-bottom: 12px; line-height: 1.4; }
.preview-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.meta-item { font-size: 13px; color: #909399; }
.preview-summary { background: #f5f7fa; padding: 12px 16px; border-radius: 6px; font-size: 14px; color: #606266; line-height: 1.6; margin-bottom: 16px; }
.preview-content { font-size: 15px; color: #303133; line-height: 1.8; white-space: pre-wrap; min-height: 100px; }
.preview-channels { margin-bottom: 8px; }
.channel-label { font-size: 14px; color: #606266; margin-right: 8px; }
.preview-contact { margin-top: 8px; padding: 10px 14px; background: #ecf5ff; border-radius: 6px; font-size: 14px; color: #409eff; }
</style>
