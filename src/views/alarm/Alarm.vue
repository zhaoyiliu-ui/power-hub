<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Warning, Search, Refresh, View, CircleCheck, Download, Close, Bell, Clock } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getAlarmList, processAlarm, batchProcessAlarms, batchCloseAlarms, closeAlarm } from '@/api/alarm'

const loading = ref(true)
const alarms = ref<any[]>([])

onMounted(async () => {
  try {
    const res = await getAlarmList()
    alarms.value = res.data
  } finally {
    loading.value = false
  }
})

const searchKeyword = ref('')
const filterLevel = ref<string>('')
const filterStatus = ref<string>('')
const filterType = ref<string>('')
const dateRange = ref<[string, string]>(['', ''])
const levelOptions = ['严重', '重要', '一般']
const statusOptions = ['待处理', '处理中', '已处理']
const typeOptions = computed(() => [...new Set(alarms.value.map(a => a.type))])

const filteredAlarms = computed(() => {
  let list = alarms.value
  const kw = searchKeyword.value.trim()
  if (kw) list = list.filter(a => a.title.includes(kw) || a.location.includes(kw) || a.deviceId.includes(kw) || a.deviceName.includes(kw))
  if (filterLevel.value) list = list.filter(a => a.level === filterLevel.value)
  if (filterStatus.value) list = list.filter(a => a.status === filterStatus.value)
  if (filterType.value) list = list.filter(a => a.type === filterType.value)
  if (dateRange.value[0]) list = list.filter(a => a.time >= dateRange.value[0])
  if (dateRange.value[1]) list = list.filter(a => a.time <= dateRange.value[1] + ' 23:59:59')
  return list
})

const currentPage = ref(1)
const pageSize = ref(10)
const paginatedAlarms = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredAlarms.value.slice(start, start + pageSize.value)
})
const total = computed(() => filteredAlarms.value.length)

const selectedIds = ref<number[]>([])
const handleSelectionChange = (rows: any[]) => { selectedIds.value = rows.map(r => r.id) }

const stats = computed(() => {
  const all = alarms.value
  return {
    total: all.length,
    pending: all.filter(a => a.status === '待处理').length,
    processing: all.filter(a => a.status === '处理中').length,
    resolved: all.filter(a => a.status === '已处理').length,
    critical: all.filter(a => a.level === '严重' && a.status !== '已处理').length,
  }
})

const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => {
  searchKeyword.value = ''; filterLevel.value = ''; filterStatus.value = ''; filterType.value = ''
  dateRange.value = ['', '']; currentPage.value = 1
}

const detailVisible = ref(false)
const detailRow = ref<any>(null)
const openDetail = (alarm: any) => { detailRow.value = alarm; detailVisible.value = true }

const processVisible = ref(false)
const processRow = ref<any>(null)
const processNote = ref('')
const processHandler = ref('当前用户')
const openProcess = (alarm: any) => { processRow.value = alarm; processNote.value = ''; processHandler.value = '当前用户'; processVisible.value = true }

const confirmProcess = async () => {
  if (!processRow.value) return
  await processAlarm(processRow.value.id, { status: '处理中', handler: processHandler.value, handleNote: processNote.value })
  const alarm = alarms.value.find(a => a.id === processRow.value!.id)
  if (alarm) {
    alarm.status = '处理中'; alarm.handler = processHandler.value
    alarm.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19)
    alarm.handleNote = processNote.value
  }
  ElMessage.success('已标记为处理中')
  processVisible.value = false
}

const markResolved = async (alarm: any) => {
  await processAlarm(alarm.id, { status: '已处理', handler: alarm.handler || '当前用户' })
  alarm.status = '已处理'; alarm.handler = alarm.handler || '当前用户'
  alarm.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19)
  ElMessage.success('已标记为已处理')
}

const handleClose = (alarm: any) => {
  ElMessageBox.confirm(`确定关闭告警「${alarm.title}」吗？`, '关闭确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await closeAlarm(alarm.id)
      alarms.value = alarms.value.filter(a => a.id !== alarm.id)
      ElMessage.success('告警已关闭')
    }).catch(() => {})
}

const batchProcess = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择报警'); return }
  const pendingIds = selectedIds.value.filter(id => { const a = alarms.value.find(x => x.id === id); return a && a.status === '待处理' })
  if (pendingIds.length === 0) { ElMessage.warning('所选报警中没有待处理项'); return }
  ElMessageBox.confirm(`确定批量处理 ${pendingIds.length} 条报警吗？`, '批量处理', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await batchProcessAlarms(pendingIds, '处理中', '当前用户')
      pendingIds.forEach(id => {
        const a = alarms.value.find(x => x.id === id)
        if (a) { a.status = '处理中'; a.handler = '当前用户'; a.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19) }
      })
      selectedIds.value = []
      ElMessage.success(`已批量处理 ${pendingIds.length} 条报警`)
    }).catch(() => {})
}

const batchResolve = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择报警'); return }
  ElMessageBox.confirm(`确定批量标记 ${selectedIds.value.length} 条报警为已处理吗？`, '批量完成', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await batchProcessAlarms(selectedIds.value, '已处理', '当前用户')
      selectedIds.value.forEach(id => {
        const a = alarms.value.find(x => x.id === id)
        if (a) { a.status = '已处理'; a.handler = a.handler || '当前用户'; a.handleTime = new Date().toISOString().replace('T', ' ').slice(0, 19) }
      })
      selectedIds.value = []
      ElMessage.success('批量操作完成')
    }).catch(() => {})
}

const batchClose = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择报警'); return }
  ElMessageBox.confirm(`确定关闭选中的 ${selectedIds.value.length} 条报警吗？`, '批量关闭', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await batchCloseAlarms(selectedIds.value)
      alarms.value = alarms.value.filter(a => !selectedIds.value.includes(a.id))
      selectedIds.value = []
      ElMessage.success('批量关闭成功')
    }).catch(() => {})
}

const handleExport = () => {
  const headers = ['序号', '告警标题', '告警类型', '所在站点', '设备编号', '设备名称', '告警级别', '当前状态', '告警时间', '处理人', '处理时间', '详情']
  const rows = filteredAlarms.value.map(a => [a.id, a.title, a.type, a.location, a.deviceId, a.deviceName, a.level, a.status, a.time, a.handler || '', a.handleTime || '', a.detail])
  const csvContent = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = `报警数据_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
  URL.revokeObjectURL(url); ElMessage.success('导出成功')
}

const getLevelType = (level: string) => { const map: Record<string, string> = { '严重': 'danger', '重要': 'warning', '一般': 'info' }; return map[level] || 'info' }
const getStatusType = (status: string) => { const map: Record<string, string> = { '待处理': 'danger', '处理中': 'warning', '已处理': 'success' }; return map[status] || 'info' }
const handlePageChange = (page: number) => { currentPage.value = page }
const handleSizeChange = () => { currentPage.value = 1 }

const activeStatTab = ref('all')
const quickFilter = (tab: string) => {
  activeStatTab.value = tab
  const map: Record<string, string> = { pending: '待处理', processing: '处理中', resolved: '已处理' }
  filterStatus.value = map[tab] || ''
  currentPage.value = 1
}
</script>

<template>
  <div class="alarm-container" v-loading="loading">
    <el-row :gutter="16" class="stat-row">
      <el-col :span="4">
        <div :class="['stat-card', { active: activeStatTab === 'all' }]" @click="quickFilter('all')">
          <div class="stat-icon total"><el-icon><Bell /></el-icon></div>
          <div class="stat-info"><div class="stat-num">{{ stats.total }}</div><div class="stat-label">全部报警</div></div>
        </div>
      </el-col>
      <el-col :span="4">
        <div :class="['stat-card', { active: activeStatTab === 'pending' }]" @click="quickFilter('pending')">
          <div class="stat-icon danger"><el-icon><Warning /></el-icon></div>
          <div class="stat-info"><div class="stat-num danger">{{ stats.pending }}</div><div class="stat-label">待处理</div></div>
        </div>
      </el-col>
      <el-col :span="4">
        <div :class="['stat-card', { active: activeStatTab === 'processing' }]" @click="quickFilter('processing')">
          <div class="stat-icon warning"><el-icon><Clock /></el-icon></div>
          <div class="stat-info"><div class="stat-num warning">{{ stats.processing }}</div><div class="stat-label">处理中</div></div>
        </div>
      </el-col>
      <el-col :span="4">
        <div :class="['stat-card', { active: activeStatTab === 'resolved' }]" @click="quickFilter('resolved')">
          <div class="stat-icon success"><el-icon><CircleCheck /></el-icon></div>
          <div class="stat-info"><div class="stat-num success">{{ stats.resolved }}</div><div class="stat-label">已处理</div></div>
        </div>
      </el-col>
      <el-col :span="8">
        <div class="stat-card critical-card">
          <div class="stat-icon danger"><el-icon><Warning /></el-icon></div>
          <div class="stat-info"><div class="stat-num danger">{{ stats.critical }}</div><div class="stat-label">未处理的严重告警</div></div>
        </div>
      </el-col>
    </el-row>
    <el-card shadow="always" class="filter-card">
      <el-row :gutter="12" align="middle">
        <el-col :span="5"><el-input v-model="searchKeyword" placeholder="搜索标题/站点/设备" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="2"><el-select v-model="filterLevel" placeholder="级别" clearable @change="handleSearch"><el-option v-for="lv in levelOptions" :key="lv" :label="lv" :value="lv" /></el-select></el-col>
        <el-col :span="2"><el-select v-model="filterStatus" placeholder="状态" clearable @change="handleSearch"><el-option v-for="st in statusOptions" :key="st" :label="st" :value="st" /></el-select></el-col>
        <el-col :span="3"><el-select v-model="filterType" placeholder="告警类型" clearable @change="handleSearch"><el-option v-for="tp in typeOptions" :key="tp" :label="tp" :value="tp" /></el-select></el-col>
        <el-col :span="5"><el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" format="YYYY-MM-DD" value-format="YYYY-MM-DD" style="width: 100%" @change="handleSearch" /></el-col>
        <el-col :span="7">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="action-card">
      <el-row justify="space-between" align="middle">
        <div class="action-left">
          <el-button type="warning" plain :disabled="selectedIds.length === 0" @click="batchProcess">批量处理<span v-if="selectedIds.length">({{ selectedIds.length }})</span></el-button>
          <el-button type="success" plain :disabled="selectedIds.length === 0" @click="batchResolve">批量标记完成</el-button>
          <el-button type="danger" plain :disabled="selectedIds.length === 0" @click="batchClose">批量关闭</el-button>
        </div>
        <div class="action-right"><el-button type="primary" plain :icon="Download" @click="handleExport">导出Excel</el-button></div>
      </el-row>
    </el-card>
    <el-card shadow="always" class="table-card">
      <el-table :data="paginatedAlarms" border stripe @selection-change="handleSelectionChange" :row-class-name="({ row }: { row: any }) => row.level === '严重' && row.status !== '已处理' ? 'critical-row' : ''">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="id" label="序号" width="55" align="center" />
        <el-table-column label="告警信息" min-width="220" show-overflow-tooltip>
          <template #default="scope">
            <div class="alarm-info-cell">
              <span class="alarm-title-text"><el-icon v-if="scope.row.level === '严重'" style="color: #f56c6c;"><Warning /></el-icon>{{ scope.row.title }}</span>
              <span class="alarm-subtext">{{ scope.row.type }} · {{ scope.row.deviceName }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="所在站点" width="150" show-overflow-tooltip />
        <el-table-column prop="deviceId" label="设备编号" width="100" />
        <el-table-column prop="level" label="告警级别" width="90" align="center">
          <template #default="scope"><el-tag :type="getLevelType(scope.row.level)" size="small" effect="dark">{{ scope.row.level }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="scope"><el-tag :type="getStatusType(scope.row.status)" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="time" label="告警时间" width="160" sortable />
        <el-table-column prop="handler" label="处理人" width="90" align="center">
          <template #default="scope"><span v-if="scope.row.handler">{{ scope.row.handler }}</span><span v-else class="text-muted">-</span></template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right" align="center">
          <template #default="scope">
            <el-button size="small" type="primary" link :icon="View" @click="openDetail(scope.row)">详情</el-button>
            <el-button v-if="scope.row.status === '待处理'" size="small" type="warning" link @click="openProcess(scope.row)">处理</el-button>
            <el-button v-if="scope.row.status === '处理中'" size="small" type="success" link :icon="CircleCheck" @click="markResolved(scope.row)">完成</el-button>
            <el-button size="small" type="danger" link :icon="Close" @click="handleClose(scope.row)">关闭</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="paginatedAlarms.length === 0" description="暂无报警记录" />
      <div class="pagination">
        <span class="total-info">共 {{ total }} 条</span>
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
      </div>
    </el-card>

    <el-dialog v-model="detailVisible" title="告警详情" width="600px">
      <el-descriptions v-if="detailRow" :column="2" border>
        <el-descriptions-item label="告警标题" :span="2">{{ detailRow.title }}</el-descriptions-item>
        <el-descriptions-item label="告警类型">{{ detailRow.type }}</el-descriptions-item>
        <el-descriptions-item label="告警级别"><el-tag :type="getLevelType(detailRow.level)" size="small" effect="dark">{{ detailRow.level }}</el-tag></el-descriptions-item>
        <el-descriptions-item label="所在站点">{{ detailRow.location }}</el-descriptions-item>
        <el-descriptions-item label="设备编号">{{ detailRow.deviceId }}</el-descriptions-item>
        <el-descriptions-item label="设备名称">{{ detailRow.deviceName }}</el-descriptions-item>
        <el-descriptions-item label="当前状态"><el-tag :type="getStatusType(detailRow.status)" size="small">{{ detailRow.status }}</el-tag></el-descriptions-item>
        <el-descriptions-item label="告警时间">{{ detailRow.time }}</el-descriptions-item>
        <el-descriptions-item label="处理人" v-if="detailRow.handler">{{ detailRow.handler }}</el-descriptions-item>
        <el-descriptions-item label="处理时间" v-if="detailRow.handleTime">{{ detailRow.handleTime }}</el-descriptions-item>
        <el-descriptions-item label="故障详情" :span="2"><div style="line-height: 1.6; white-space: pre-wrap;">{{ detailRow.detail }}</div></el-descriptions-item>
        <el-descriptions-item v-if="detailRow.handleNote" label="处理备注" :span="2">{{ detailRow.handleNote }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="detailRow?.status === '待处理'" type="warning" @click="detailVisible = false; openProcess(detailRow!)">处理</el-button>
        <el-button v-if="detailRow?.status === '处理中'" type="success" @click="markResolved(detailRow!); detailVisible = false">标记完成</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="processVisible" title="处理告警" width="500px">
      <el-form v-if="processRow" label-width="80px">
        <el-form-item label="告警标题"><span>{{ processRow.title }}</span></el-form-item>
        <el-form-item label="处理人"><el-input v-model="processHandler" placeholder="请输入处理人" /></el-form-item>
        <el-form-item label="处理备注"><el-input v-model="processNote" type="textarea" :rows="3" placeholder="请输入处理备注（可选）" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="processVisible = false">取消</el-button><el-button type="primary" @click="confirmProcess">确认处理</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.alarm-container { padding: 20px; }
.stat-row { margin-bottom: 16px; }
.stat-card { display: flex; align-items: center; gap: 14px; padding: 18px 16px; background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); cursor: pointer; transition: all 0.25s; border: 2px solid transparent; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 16px rgba(0,0,0,0.1); }
.stat-card.active { border-color: #409eff; background-color: #ecf5ff; }
.critical-card { cursor: default; background: linear-gradient(135deg, #fff5f5 0%, #fff 100%); border-left: 3px solid #f56c6c; }
.stat-icon { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
.stat-icon.total { background: #ecf5ff; color: #409eff; }
.stat-icon.danger { background: #fef0f0; color: #f56c6c; }
.stat-icon.warning { background: #fdf6ec; color: #e6a23c; }
.stat-icon.success { background: #f0f9eb; color: #67c23a; }
.stat-num { font-size: 26px; font-weight: 700; color: #303133; line-height: 1; }
.stat-num.danger { color: #f56c6c; }
.stat-num.warning { color: #e6a23c; }
.stat-num.success { color: #67c23a; }
.stat-label { font-size: 13px; color: #909399; margin-top: 4px; }
.filter-card { margin-bottom: 12px; }
.action-card { margin-bottom: 12px; }
.action-left { display: flex; gap: 8px; }
.action-right { display: flex; gap: 8px; }
.table-card { padding-bottom: 5px; }
.alarm-info-cell { display: flex; flex-direction: column; gap: 2px; }
.alarm-title-text { font-weight: 600; color: #303133; display: flex; align-items: center; gap: 4px; }
.alarm-subtext { font-size: 12px; color: #909399; }
.text-muted { color: #c0c4cc; }
:deep(.critical-row) { background-color: #fef0f0 !important; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 10px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
</style>
