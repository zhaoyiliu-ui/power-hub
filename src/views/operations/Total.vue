<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Search, Refresh, Plus, Edit, Delete, View } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { getBillingTemplates, createBillingTemplate, updateBillingTemplate, deleteBillingTemplate } from '@/api/billing'

const loading = ref(true)

const cities = ref([
  { id: 1, name: '北京总部', checked: false },
  { id: 2, name: '深圳总部', checked: false },
  { id: 3, name: '青岛市', checked: false },
  { id: 4, name: '武汉市', checked: false },
  { id: 5, name: '成都市', checked: false },
  { id: 6, name: '上海市', checked: false },
  { id: 7, name: '长沙市', checked: false },
])

const citySearchKeyword = ref('')
const filteredCities = computed(() => {
  const kw = citySearchKeyword.value.trim()
  if (!kw) return cities.value
  return cities.value.filter(c => c.name.includes(kw))
})

const templates = ref<any[]>([])
let nextId = 5

onMounted(async () => {
  try {
    const res = await getBillingTemplates()
    templates.value = res.data
    nextId = templates.value.length + 1
  } finally {
    loading.value = false
  }
})

const searchKeyword = ref('')
const filterStatus = ref<string>('')
// 左侧选中城市联动筛选
const selectedCityNames = computed(() => cities.value.filter(c => c.checked).map(c => c.name))

const filteredTemplates = computed(() => {
  let list = templates.value
  // 关键词搜索（不区分大小写）
  if (searchKeyword.value.trim()) {
    const kw = searchKeyword.value.trim().toLowerCase()
    list = list.filter(t => t.name.toLowerCase().includes(kw) || t.boundCities.some((c: string) => c.toLowerCase().includes(kw)) || t.remark.includes(kw))
  }
  // 状态筛选
  if (filterStatus.value !== '') {
    const enabled = filterStatus.value === 'enabled'
    list = list.filter(t => t.status === enabled)
  }
  // 城市筛选：选中城市后，只显示绑定了这些城市的模板
  if (selectedCityNames.value.length > 0) {
    list = list.filter(t => t.boundCities.some((c: string) => selectedCityNames.value.includes(c)))
  }
  return list
})

const currentPage = ref(1)
const pageSize = ref(10)
const paginatedTemplates = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredTemplates.value.slice(start, start + pageSize.value)
})
const total = computed(() => filteredTemplates.value.length)

const dialogVisible = ref(false)
const dialogTitle = ref('新建计费模板')
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const formData = reactive({
  name: '', serviceFee: '', parkingFee: '', remark: '',
  timeIntervals: [{ startTime: '', endTime: '', electricityFee: '', type: 'peak' }] as any[],
  boundCities: [] as string[],
})

const formRules: FormRules = {
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  serviceFee: [{ required: true, message: '请输入服务费', trigger: 'blur' }],
  parkingFee: [{ required: true, message: '请输入停车费', trigger: 'blur' }],
}

const peakTypeOptions = [
  { label: '峰时', value: 'peak' }, { label: '平时', value: 'flat' }, { label: '谷时', value: 'valley' },
]

const getPeakTypeTag = (type: string) => {
  const map: Record<string, string> = { peak: 'danger', flat: 'warning', valley: 'success' }
  return map[type] || 'info'
}
const getPeakTypeLabel = (type: string) => {
  const map: Record<string, string> = { peak: '峰时', flat: '平时', valley: '谷时' }
  return map[type] || type
}

const resetForm = () => {
  formData.name = ''; formData.serviceFee = ''; formData.parkingFee = ''; formData.remark = ''
  formData.timeIntervals = [{ startTime: '', endTime: '', electricityFee: '', type: 'peak' }]
  formData.boundCities = []
}

const handleCreate = () => { dialogTitle.value = '新建计费模板'; isEditing.value = false; editingId.value = null; resetForm(); dialogVisible.value = true }

const handleEdit = (row: any) => {
  dialogTitle.value = '编辑计费模板'; isEditing.value = true; editingId.value = row.id
  formData.name = row.name; formData.serviceFee = row.serviceFee; formData.parkingFee = row.parkingFee
  formData.remark = row.remark; formData.timeIntervals = row.timeIntervals.map((t: any) => ({ ...t }))
  formData.boundCities = [...row.boundCities]; dialogVisible.value = true
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm(`确定删除计费模板「${row.name}」吗？`, '删除确认', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await deleteBillingTemplate(row.id)
      templates.value = templates.value.filter(t => t.id !== row.id)
      ElMessage.success('模板已删除')
    }).catch(() => {})
}

const handleToggleStatus = async (row: any) => {
  row.status = !row.status
  await updateBillingTemplate(row.id, { status: row.status })
  ElMessage.success(row.status ? '模板已启用' : '模板已禁用')
}

const addTimeInterval = () => { formData.timeIntervals.push({ startTime: '', endTime: '', electricityFee: '', type: 'peak' }) }
const removeTimeInterval = (index: number) => {
  if (formData.timeIntervals.length <= 1) { ElMessage.warning('至少保留一个时间区间'); return }
  formData.timeIntervals.splice(index, 1)
}

const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    for (let i = 0; i < formData.timeIntervals.length; i++) {
      const t = formData.timeIntervals[i]!
      if (!t.startTime || !t.endTime || !t.electricityFee) { ElMessage.warning(`时间区间${i + 1}的字段不能为空`); return }
    }
    if (formData.boundCities.length === 0) { ElMessage.warning('请至少选择一个绑定城市'); return }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
    if (isEditing.value && editingId.value !== null) {
      await updateBillingTemplate(editingId.value, { ...formData, updateTime: now })
      const target = templates.value.find(t => t.id === editingId.value)
      if (target) {
        target.name = formData.name; target.serviceFee = formData.serviceFee; target.parkingFee = formData.parkingFee
        target.remark = formData.remark; target.timeIntervals = formData.timeIntervals.map(t => ({ ...t }))
        target.boundCities = [...formData.boundCities]; target.updateTime = now
      }
      ElMessage.success('模板更新成功')
    } else {
      const res = await createBillingTemplate({ ...formData, status: true })
      templates.value.push(res.data || { id: nextId++, ...formData, status: true, createTime: now, updateTime: now })
      ElMessage.success('模板创建成功')
    }
    dialogVisible.value = false
  })
}

const onCityCheckChange = (cityName: string, checked: boolean) => {
  if (checked) { if (!formData.boundCities.includes(cityName)) formData.boundCities.push(cityName) }
  else { formData.boundCities = formData.boundCities.filter(c => c !== cityName) }
}
const cityCheckedState = (cityName: string) => formData.boundCities.includes(cityName)
const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => { searchKeyword.value = ''; filterStatus.value = ''; currentPage.value = 1 }
const handlePageChange = (page: number) => { currentPage.value = page }
const handleSizeChange = () => { currentPage.value = 1 }

// ---- 详情弹窗 ----
const detailVisible = ref(false)
const detailRow = ref<any>(null)
const handleViewDetail = (row: any) => { detailRow.value = row; detailVisible.value = true }
</script>

<template>
  <div class="total-container" v-loading="loading">
    <el-row :gutter="20">
      <el-col :span="5">
        <el-card shadow="always" class="left-card">
          <template #header>
            <div class="left-card-header"><span class="left-card-title">城市筛选</span><el-tag v-if="selectedCityNames.length" size="small" type="primary">{{ selectedCityNames.length }}个已选</el-tag></div>
          </template>
          <div class="city-search-box"><el-input v-model="citySearchKeyword" placeholder="搜索城市" clearable size="small"><template #prefix><el-icon><Search /></el-icon></template></el-input></div>
          <div class="city-list">
            <el-checkbox v-for="city in filteredCities" :key="city.id" v-model="city.checked" class="city-checkbox-item">{{ city.name }}</el-checkbox>
          </div>
          <el-divider style="margin: 12px 0" />
          <div class="city-summary">
            <span class="summary-label">已选城市：</span>
            <span v-if="selectedCityNames.length === 0" class="summary-none">全部城市</span>
            <el-tag v-for="city in cities.filter(c => c.checked)" :key="city.id" size="small" closable style="margin: 2px 4px 2px 0" @close="city.checked = false">{{ city.name }}</el-tag>
          </div>
          <div class="city-filter-hint" v-if="selectedCityNames.length">当前筛选 {{ total }} 个模板</div>
          <el-divider style="margin: 14px 0" />
          <div class="template-stats">
            <div class="stat-item"><span class="stat-num">{{ templates.length }}</span><span class="stat-desc">模板总数</span></div>
            <div class="stat-item"><span class="stat-num on">{{ templates.filter((t: any) => t.status).length }}</span><span class="stat-desc">已启用</span></div>
            <div class="stat-item"><span class="stat-num off">{{ templates.filter((t: any) => !t.status).length }}</span><span class="stat-desc">已禁用</span></div>
            <div class="stat-item"><span class="stat-num city">{{ [...new Set(templates.flatMap((t: any) => t.boundCities))].length }}</span><span class="stat-desc">覆盖城市</span></div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="19">
        <el-card shadow="always" class="main-card">
          <el-row :gutter="15" align="middle" class="search-row">
            <el-col :span="5"><el-input v-model="searchKeyword" placeholder="模板名称/绑定城市" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
            <el-col :span="3"><el-select v-model="filterStatus" placeholder="状态" clearable @change="handleSearch"><el-option label="已启用" value="enabled" /><el-option label="已禁用" value="disabled" /></el-select></el-col>
            <el-col :span="4">
              <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
              <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
            </el-col>
            <el-col :span="12" style="text-align: right"><el-button type="primary" @click="handleCreate"><el-icon><Plus /></el-icon> 新建模板</el-button></el-col>
          </el-row>
          <el-table :data="paginatedTemplates" border stripe class="template-table">
            <el-table-column prop="id" label="ID" width="55" align="center" />
            <el-table-column prop="name" label="模板名称" width="150" show-overflow-tooltip />
            <el-table-column label="峰谷时段" min-width="280" show-overflow-tooltip>
              <template #default="scope">
                <div class="intervals-cell">
                  <el-tag v-for="(inv, idx) in scope.row.timeIntervals" :key="idx" :type="getPeakTypeTag(inv.type)" size="small" effect="dark" style="margin: 2px 3px 2px 0">
                    {{ inv.startTime }}-{{ inv.endTime }} ¥{{ inv.electricityFee }}
                  </el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="服务费(元/kWh)" width="110" align="center"><template #default="scope">¥{{ scope.row.serviceFee }}</template></el-table-column>
            <el-table-column label="停车费(元/时)" width="110" align="center"><template #default="scope">¥{{ scope.row.parkingFee }}</template></el-table-column>
            <el-table-column prop="remark" label="备注" min-width="150" show-overflow-tooltip />
            <el-table-column label="绑定城市" width="150">
              <template #default="scope">
                <el-tag v-for="city in scope.row.boundCities" :key="city" size="small" type="success" style="margin: 1px 2px; cursor: pointer" @click="searchKeyword = city; handleSearch()">{{ city }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="85" align="center">
              <template #default="scope">
                <el-switch :model-value="scope.row.status" active-color="#13ce66" inactive-color="#ff4949" @change="handleToggleStatus(scope.row)" />
              </template>
            </el-table-column>
            <el-table-column label="更新时间" width="155" show-overflow-tooltip><template #default="scope"><span class="time-text">{{ scope.row.updateTime }}</span></template></el-table-column>
            <el-table-column label="操作" width="190" fixed="right" align="center">
              <template #default="scope">
                <el-button size="small" type="primary" link @click="handleViewDetail(scope.row)"><el-icon><View /></el-icon></el-button>
                <el-button size="small" type="primary" link @click="handleEdit(scope.row)"><el-icon><Edit /></el-icon></el-button>
                <el-button size="small" type="danger" link @click="handleDelete(scope.row)"><el-icon><Delete /></el-icon></el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="paginatedTemplates.length === 0" description="暂无匹配的计费模板" />
          <div class="pagination">
            <span class="total-info">共 {{ total }} 条</span>
            <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="750px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="110px">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="模板名称" prop="name"><el-input v-model="formData.name" placeholder="请输入模板名称" /></el-form-item></el-col>
          <el-col :span="12">
            <el-form-item label="绑定城市" required>
              <div class="city-bind-group">
                <el-checkbox v-for="city in cities" :key="city.id" :model-value="cityCheckedState(city.name)" size="small" style="margin-right: 8px" @change="(val: boolean) => onCityCheckChange(city.name, val)">{{ city.name }}</el-checkbox>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
        <el-divider content-position="left">峰谷时段电价</el-divider>
        <div v-for="(interval, index) in formData.timeIntervals" :key="index" class="interval-row">
          <el-row :gutter="12" align="middle">
            <el-col :span="1"><span class="interval-index">{{ index + 1 }}</span></el-col>
            <el-col :span="4"><el-form-item label-width="0"><el-time-picker v-model="(interval as any).startTime" placeholder="开始" format="HH:mm" value-format="HH:mm" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="1" style="text-align: center"><span class="interval-sep">—</span></el-col>
            <el-col :span="4"><el-form-item label-width="0"><el-time-picker v-model="(interval as any).endTime" placeholder="结束" format="HH:mm" value-format="HH:mm" style="width: 100%" /></el-form-item></el-col>
            <el-col :span="3"><el-form-item label-width="0"><el-select v-model="(interval as any).type" placeholder="类型" style="width: 100%"><el-option v-for="opt in peakTypeOptions" :key="opt.value" :label="opt.label" :value="opt.value" /></el-select></el-form-item></el-col>
            <el-col :span="4"><el-form-item label-width="0"><el-input v-model="(interval as any).electricityFee" placeholder="电价(元)"><template #append>元/kWh</template></el-input></el-form-item></el-col>
            <el-col :span="2"><el-button size="small" type="danger" plain circle @click="removeTimeInterval(index)"><el-icon><Delete /></el-icon></el-button></el-col>
          </el-row>
        </div>
        <el-button type="primary" dashed style="width: 100%; margin-top: 5px" @click="addTimeInterval"><el-icon><Plus /></el-icon> 添加时段</el-button>
        <el-divider content-position="left">其他费用</el-divider>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="服务费" prop="serviceFee"><el-input v-model="formData.serviceFee" placeholder="请输入服务费"><template #append>元/kWh</template></el-input></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="停车费" prop="parkingFee"><el-input v-model="formData.parkingFee" placeholder="请输入停车费"><template #append>元/时</template></el-input></el-form-item></el-col>
        </el-row>
        <el-form-item label="备注说明"><el-input v-model="formData.remark" type="textarea" :rows="2" placeholder="选填备注信息" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="handleSubmit">保存</el-button></template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="计费模板详情" width="650px" :close-on-click-modal="false">
      <template v-if="detailRow">
        <el-descriptions :column="2" border class="mb16">
          <el-descriptions-item label="模板名称" :span="2">{{ detailRow.name }}</el-descriptions-item>
          <el-descriptions-item label="服务费">¥{{ detailRow.serviceFee }} /kWh</el-descriptions-item>
          <el-descriptions-item label="停车费">¥{{ detailRow.parkingFee }} /时</el-descriptions-item>
          <el-descriptions-item label="状态" :span="2">
            <el-tag :type="detailRow.status ? 'success' : 'danger'">{{ detailRow.status ? '已启用' : '已禁用' }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ detailRow.createTime }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ detailRow.updateTime }}</el-descriptions-item>
          <el-descriptions-item label="绑定城市" :span="2">
            <el-tag v-for="city in detailRow.boundCities" :key="city" size="small" type="success" style="margin-right: 6px">{{ city }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">{{ detailRow.remark || '—' }}</el-descriptions-item>
        </el-descriptions>
        <el-divider content-position="left">峰谷时段电价明细</el-divider>
        <el-table :data="detailRow.timeIntervals" border size="small" max-height="320">
          <el-table-column type="index" label="#" width="50" align="center" />
          <el-table-column label="时间段" width="180">
            <template #default="scope">{{ scope.row.startTime }} — {{ scope.row.endTime }}</template>
          </el-table-column>
          <el-table-column label="类型" width="80" align="center">
            <template #default="scope"><el-tag :type="getPeakTypeTag(scope.row.type)" size="small">{{ getPeakTypeLabel(scope.row.type) }}</el-tag></template>
          </el-table-column>
          <el-table-column label="电价" align="right">
            <template #default="scope"><strong>¥{{ scope.row.electricityFee }}</strong> /kWh</template>
          </el-table-column>
        </el-table>
      </template>
      <template #footer><el-button @click="detailVisible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.total-container { padding: 20px; }
.total-container > .el-row { align-items: stretch; }
.total-container > .el-row > .el-col { display: flex; }
.total-container > .el-row > .el-col > .el-card { flex: 1; display: flex; flex-direction: column; }
.total-container > .el-row > .el-col > .el-card > :deep(.el-card__body) { flex: 1; }
.left-card-header { display: flex; justify-content: space-between; align-items: center; }
.left-card-title { font-size: 16px; font-weight: 600; color: #303133; }
.city-search-box { margin-bottom: 12px; }
.city-list { display: flex; flex-direction: column; gap: 10px; padding: 4px 0; flex: 1; overflow-y: auto; max-height: 280px; }
.city-checkbox-item { height: 32px; line-height: 32px; padding: 0 8px; border-radius: 4px; transition: background-color 0.2s; }
.city-checkbox-item:hover { background-color: #f5f7fa; }
.city-summary { min-height: 24px; }
.summary-label { font-size: 13px; color: #909399; }
.summary-none { font-size: 13px; color: #c0c4cc; }
.city-filter-hint { font-size: 12px; color: var(--primary-color); margin-top: 8px; }

/* 模板统计 */
.template-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 4px 0; }
.stat-item { text-align: center; padding: 10px 6px; background: #fafafa; border-radius: 8px; }
.stat-num { display: block; font-size: 22px; font-weight: 700; color: #303133; }
.stat-num.on { color: #67c23a; }
.stat-num.off { color: #f56c6c; }
.stat-num.city { color: #409eff; }
.stat-desc { font-size: 11px; color: #909399; margin-top: 2px; }

.main-card { min-height: 0; }
.search-row { margin-bottom: 18px; }
.template-table { margin-bottom: 10px; }
.intervals-cell { display: flex; flex-wrap: wrap; align-items: center; }
.time-text { font-size: 12px; color: #909399; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 12px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
.interval-row { margin-bottom: 8px; padding: 10px 12px; background: #fafafa; border-radius: 6px; border: 1px solid #f0f0f0; }
.interval-index { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 50%; background: #409eff; color: #fff; font-size: 12px; font-weight: 600; }
.interval-sep { color: #909399; font-size: 14px; }
.city-bind-group { display: flex; flex-wrap: wrap; align-items: center; min-height: 32px; padding: 4px 0; }
.mb16 { margin-bottom: 16px; }
</style>
