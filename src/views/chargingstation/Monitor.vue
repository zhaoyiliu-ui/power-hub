<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Search, Refresh, Plus, Edit, Delete, Setting } from '@element-plus/icons-vue'
import { useFormDraft } from '@/hooks/useFormDraft'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getStationStatistics, getStationList, createStation, updateStation, deleteStation } from '@/api/station'

const loading = ref(true)
const searchForm = ref({ keyword: '', status: 'all' })
const statistics = ref({ totalCharge: 0, totalCount: 0, serviceArea: 0, totalRevenue: 0 })
const chargingStations = ref<any[]>([])
let nextId = 11

const pagination = reactive({ currentPage: 1, pageSize: 10, total: 0 })

const statusColor: Record<string, string> = {
  '空闲中': 'success', '使用中': 'primary', '待维修': 'warning', '维护中': 'info',
}

onMounted(async () => {
  try {
    const [statRes, listRes] = await Promise.all([getStationStatistics(), getStationList()])
    statistics.value = statRes.data
    chargingStations.value = listRes.data
    nextId = chargingStations.value.length + 1
  } finally {
    loading.value = false
  }
})

const filteredStations = computed(() => {
  let list = chargingStations.value
  const { keyword, status } = searchForm.value
  if (keyword.trim()) {
    const kw = keyword.trim().toLowerCase()
    list = list.filter((item: any) =>
      item.name.includes(kw) || item.stationId.toLowerCase().includes(kw) || item.city.includes(kw)
    )
  }
  if (status !== 'all') list = list.filter((item: any) => item.status === status)
  return list
})

const paginatedStations = computed(() => {
  pagination.total = filteredStations.value.length
  const start = (pagination.currentPage - 1) * pagination.pageSize
  return filteredStations.value.slice(start, start + pagination.pageSize)
})

const handleSearch = () => { pagination.currentPage = 1 }
const handleReset = () => {
  searchForm.value = { keyword: '', status: 'all' }
  pagination.currentPage = 1
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formRef = ref<FormInstance>()
const isEdit = ref(false)
const editId = ref<number>(0)
const stationForm = reactive({ name: '', stationId: '', city: '', fastCharge: 0, slowCharge: 0, status: '空闲中', charging: 0, fault: 0, manager: '', phone: '' })

const formRules: FormRules = {
  name: [{ required: true, message: '请输入站点名称', trigger: 'blur' }],
  stationId: [{ required: true, message: '请输入站点ID', trigger: 'blur' }],
  city: [{ required: true, message: '请输入所属城市', trigger: 'blur' }],
  manager: [{ required: true, message: '请输入负责人', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }, { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }],
}

const resetForm = () => Object.assign(stationForm, { name: '', stationId: '', city: '', fastCharge: 0, slowCharge: 0, status: '空闲中', charging: 0, fault: 0, manager: '', phone: '' })

const handleAdd = () => { isEdit.value = false; dialogTitle.value = '新增充电站'; resetForm(); dialogVisible.value = true }

const handleEdit = (row: any) => {
  isEdit.value = true; editId.value = row.id; dialogTitle.value = '编辑充电站'
  Object.assign(stationForm, { name: row.name, stationId: row.stationId, city: row.city, fastCharge: row.fastCharge, slowCharge: row.slowCharge, status: row.status, charging: row.charging, fault: row.fault, manager: row.manager, phone: row.phone })
  dialogVisible.value = true
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try { await formRef.value.validate() } catch { return }
  if (isEdit.value) {
    await updateStation(editId.value, { ...stationForm })
    const idx = chargingStations.value.findIndex(item => item.id === editId.value)
    if (idx !== -1) Object.assign(chargingStations.value[idx]!, { ...stationForm })
    ElMessage.success('编辑成功')
  } else {
    const res = await createStation({ ...stationForm })
    chargingStations.value.unshift(res.data || { id: nextId++, ...stationForm })
    ElMessage.success('新增成功')
  }
  dialogVisible.value = false
  updateStats()
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm(`确定删除充电站「${row.name}」吗？`, '删除确认', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await deleteStation(row.id)
      chargingStations.value = chargingStations.value.filter(item => item.id !== row.id)
      ElMessage.success('已删除')
      updateStats()
    }).catch(() => {})
}

const updateStats = () => {
  const list = chargingStations.value
  statistics.value.totalCharge = list.reduce((sum: number, s: any) => sum + (s.fastCharge + s.slowCharge) * 1500, 0)
  statistics.value.totalCount = list.reduce((sum: number, s: any) => sum + s.charging + s.fault * 3 + 50, 0)
  statistics.value.serviceArea = list.length
}

const handlePageChange = (page: number) => { pagination.currentPage = page }
const handleSizeChange = () => { pagination.currentPage = 1 }

// 列显隐控制
const colVisible = reactive({
  id: true, name: true, stationId: true, city: true,
  fastCharge: true, slowCharge: true, status: true,
  charging: true, fault: true, manager: true, phone: true,
})
const colDropdown = ref(false)
</script>

<template>
  <div class="monitor-container" v-loading="loading">
    <el-card class="search-card" shadow="always">
      <el-row :gutter="20" align="middle">
        <el-col :span="6"><el-input v-model="searchForm.keyword" placeholder="搜索站点名称 / 站点ID / 城市" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4"><el-select v-model="searchForm.status" placeholder="全部状态"><el-option label="全部状态" value="all" /><el-option label="空闲中" value="空闲中" /><el-option label="使用中" value="使用中" /><el-option label="待维修" value="待维修" /><el-option label="维护中" value="维护中" /></el-select></el-col>
        <el-col :span="4">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon>查询</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon>重置</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card class="stats-card" shadow="always">
      <el-row :gutter="30">
        <el-col :span="6" class="stat-item"><p class="stat-label">累计充电量(度)</p><p class="stat-value">{{ statistics.totalCharge.toLocaleString() }}</p></el-col>
        <el-col :span="6" class="stat-item"><p class="stat-label">累计充电次数(次)</p><p class="stat-value">{{ statistics.totalCount.toLocaleString() }}</p></el-col>
        <el-col :span="6" class="stat-item"><p class="stat-label">运营充电站(个)</p><p class="stat-value">{{ chargingStations.length }}</p></el-col>
        <el-col :span="6" class="stat-item"><p class="stat-label">累计效益(元)</p><p class="stat-value">{{ statistics.totalRevenue.toLocaleString() }}</p></el-col>
      </el-row>
    </el-card>
    <el-card shadow="always">
      <template #header>
        <div class="card-header-row">
          <el-button type="primary" @click="handleAdd"><el-icon><Plus /></el-icon>新增充电站</el-button>
          <el-dropdown trigger="click" @command="(key: string) => { (colVisible as any)[key] = !(colVisible as any)[key] }">
            <el-button><el-icon><Setting /></el-icon> 列设置</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="(_, key) in colVisible" :key="key" :command="key">
                  <el-icon v-if="(colVisible as any)[key]"><Check /></el-icon>
                  <el-icon v-else style="visibility:hidden"><Check /></el-icon>
                  {{ { id:'序号', name:'站点名称', stationId:'站点ID', city:'城市', fastCharge:'快充数', slowCharge:'慢充数', status:'状态', charging:'正在充电', fault:'故障数', manager:'负责人', phone:'电话' }[key] || key }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>
      <el-table :data="paginatedStations" border class="station-table" :header-row-style="{ background: '#f5f7fa' }">
        <el-table-column v-if="colVisible.id" prop="id" label="序号" width="60" align="center" />
        <el-table-column v-if="colVisible.name" prop="name" label="站点名称" min-width="140" show-overflow-tooltip />
        <el-table-column v-if="colVisible.stationId" prop="stationId" label="站点ID" width="110" />
        <el-table-column v-if="colVisible.city" prop="city" label="所属城市" width="90" />
        <el-table-column prop="fastCharge" label="快充数" width="80" align="center" />
        <el-table-column prop="slowCharge" label="慢充数" width="80" align="center" />
        <el-table-column prop="status" label="充电站状态" width="100" align="center">
          <template #default="scope"><el-tag :type="statusColor[scope.row.status] || 'default'" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="charging" label="正在充电" width="90" align="center">
          <template #default="scope"><span :class="{ 'charging-active': scope.row.charging > 15 }">{{ scope.row.charging }}</span></template>
        </el-table-column>
        <el-table-column prop="fault" label="故障数" width="80" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.fault > 0" type="danger" size="small">{{ scope.row.fault }}</el-tag>
            <span v-else class="fault-zero">0</span>
          </template>
        </el-table-column>
        <el-table-column prop="manager" label="站点负责人" width="100" />
        <el-table-column prop="phone" label="负责人电话" width="120" />
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" link @click="handleEdit(scope.row)"><el-icon><Edit /></el-icon>编辑</el-button>
            <el-button size="small" type="danger" link @click="handleDelete(scope.row)"><el-icon><Delete /></el-icon>删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="paginatedStations.length === 0" description="暂无匹配的充电站数据" />
      <div class="pagination-container" v-show="paginatedStations.length > 0">
        <div class="pagination-left"><span class="total-info">共 {{ pagination.total }} 条</span></div>
        <div class="pagination-right">
          <el-pagination v-model:current-page="pagination.currentPage" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
        </div>
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="720px" :close-on-click-modal="false" destroy-on-close>
      <el-form ref="formRef" :model="stationForm" :rules="formRules" label-width="90px" class="station-form">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="站点名称" prop="name"><el-input v-model="stationForm.name" placeholder="请输入站点名称" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="站点ID" prop="stationId"><el-input v-model="stationForm.stationId" placeholder="请输入站点ID" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8"><el-form-item label="所属城市" prop="city"><el-input v-model="stationForm.city" placeholder="请输入城市" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="运行状态" prop="status"><el-select v-model="stationForm.status" style="width: 100%"><el-option label="空闲中" value="空闲中" /><el-option label="使用中" value="使用中" /><el-option label="待维修" value="待维修" /><el-option label="维护中" value="维护中" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="正在充电" prop="charging"><el-input-number v-model="stationForm.charging" :min="0" controls-position="right" style="width: 100%" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="8"><el-form-item label="快充数" prop="fastCharge"><el-input-number v-model="stationForm.fastCharge" :min="0" controls-position="right" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="慢充数" prop="slowCharge"><el-input-number v-model="stationForm.slowCharge" :min="0" controls-position="right" style="width: 100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="故障数" prop="fault"><el-input-number v-model="stationForm.fault" :min="0" controls-position="right" style="width: 100%" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="负责人" prop="manager"><el-input v-model="stationForm.manager" placeholder="请输入负责人" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话" prop="phone"><el-input v-model="stationForm.phone" placeholder="请输入手机号" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="handleSubmit">确定</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.monitor-container { padding: 20px; }
.search-card { margin-bottom: 20px; }
.stats-card { margin-bottom: 20px; }
.stat-item { text-align: center; padding: 20px 0; border-right: 1px solid #ebeef5; }
.stat-item:last-child { border-right: none; }
.stat-label { font-size: 14px; color: #909399; margin-bottom: 8px; }
.stat-value { font-size: 28px; font-weight: bold; color: #303133; }
.card-header { display: flex; justify-content: flex-start; }
.card-header-row { display: flex; justify-content: space-between; align-items: center; }
.station-table { margin-bottom: 20px; }
.charging-active { color: #409eff; font-weight: bold; }
.fault-zero { color: #67c23a; }
.pagination-container { display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid #ebeef5; }
.pagination-left { display: flex; align-items: center; }
.total-info { font-size: 14px; color: #606266; }
.pagination-right { display: flex; align-items: center; }
.station-form :deep(.el-input-number) { width: 100%; }
</style>
