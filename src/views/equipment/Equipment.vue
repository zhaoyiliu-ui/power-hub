<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { Search, Refresh, Plus, Edit, Delete, Download, Coin, Wallet, CreditCard, CircleCheck, CircleClose, View } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { getCardList, createCard, updateCard, deleteCard, rechargeCard, getCardConsumption } from '@/api/card'
import QRCode from 'qrcode'

const loading = ref(true)
const cards = ref<any[]>([])
let nextId = 16
const cardTypeOptions = ['普通卡', '季卡', '年卡', 'VIP卡']
const cardLevelOptions = ['标准', '银卡', '金卡', '钻石']

onMounted(async () => {
  try {
    const res = await getCardList()
    cards.value = res.data
    nextId = cards.value.length + 1
  } finally {
    loading.value = false
  }
})

const searchForm = reactive({ cardNo: '', phone: '', holderName: '', cardType: '', status: '' })
const filteredCards = computed(() => {
  let list = cards.value
  if (searchForm.cardNo.trim()) list = list.filter(c => c.cardNo.includes(searchForm.cardNo.trim()))
  if (searchForm.phone.trim()) list = list.filter(c => c.phone.includes(searchForm.phone.trim()))
  if (searchForm.holderName.trim()) list = list.filter(c => c.holderName.includes(searchForm.holderName.trim()))
  if (searchForm.cardType) list = list.filter(c => c.cardType === searchForm.cardType)
  if (searchForm.status) list = list.filter(c => c.status === searchForm.status)
  return list
})

const stats = computed(() => ({
  total: cards.value.length,
  active: cards.value.filter(c => c.status === '正常').length,
  frozen: cards.value.filter(c => c.status === '冻结').length,
  expired: cards.value.filter(c => c.status === '已过期').length,
  totalBalance: cards.value.reduce((sum, c) => sum + c.balance, 0),
}))

const currentPage = ref(1)
const pageSize = ref(10)
const paginatedCards = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredCards.value.slice(start, start + pageSize.value)
})
const total = computed(() => filteredCards.value.length)

const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => { searchForm.cardNo = ''; searchForm.phone = ''; searchForm.holderName = ''; searchForm.cardType = ''; searchForm.status = ''; currentPage.value = 1 }

const dialogVisible = ref(false)
const dialogTitle = ref('添加会员卡')
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const formRef = ref<FormInstance>()
const formData = reactive({ cardType: '普通卡', cardLevel: '标准', holderName: '', phone: '', remark: '' })
const formRules: FormRules = {
  holderName: [{ required: true, message: '请输入持有人姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }],
}

const resetForm = () => { formData.cardType = '普通卡'; formData.cardLevel = '标准'; formData.holderName = ''; formData.phone = ''; formData.remark = '' }
const handleCreate = () => { dialogTitle.value = '添加会员卡'; isEditing.value = false; editingId.value = null; resetForm(); dialogVisible.value = true }
const handleEdit = (row: any) => {
  dialogTitle.value = '编辑会员卡'; isEditing.value = true; editingId.value = row.id
  formData.cardType = row.cardType; formData.cardLevel = row.cardLevel; formData.holderName = row.holderName; formData.phone = row.phone; formData.remark = row.remark
  dialogVisible.value = true
}

const handleSubmit = () => {
  formRef.value?.validate(async (valid) => {
    if (!valid) return
    if (isEditing.value && editingId.value !== null) {
      await updateCard(editingId.value, { ...formData })
      const target = cards.value.find(c => c.id === editingId.value)
      if (target) Object.assign(target, formData)
      ElMessage.success('会员卡信息已更新')
    } else {
      const now = new Date().toISOString().slice(0, 10)
      const cardNo = `MK${now.replace(/-/g, '')}${String(nextId).padStart(3, '0')}`
      const validUntil = new Date(); validUntil.setFullYear(validUntil.getFullYear() + 1)
      cards.value.unshift({ id: nextId++, cardNo, openDate: now, validUntil: validUntil.toISOString().slice(0, 10), balance: 0, totalRecharged: 0, status: '正常', ...formData })
      ElMessage.success('会员卡创建成功')
    }
    dialogVisible.value = false
  })
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm(`确定删除「${row.holderName}」的会员卡(${row.cardNo})吗？`, '删除确认', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => { await deleteCard(row.id); cards.value = cards.value.filter(c => c.id !== row.id); ElMessage.success('会员卡已删除') }).catch(() => {})
}

const handleToggleStatus = (row: any) => {
  const action = row.status === '正常' ? '冻结' : '解冻'
  ElMessageBox.confirm(`确定${action}「${row.holderName}」的会员卡吗？`, `${action}确认`, { confirmButtonText: `确定${action}`, cancelButtonText: '取消', type: 'warning' })
    .then(async () => { row.status = row.status === '正常' ? '冻结' : '正常'; await updateCard(row.id, { status: row.status }); ElMessage.success(`会员卡已${action}`) }).catch(() => {})
}

const rechargeVisible = ref(false)
const rechargeRow = ref<any>(null)
const rechargeAmount = ref<number | null>(null)
const handleRecharge = (row: any) => { rechargeRow.value = row; rechargeAmount.value = null; rechargeVisible.value = true }
const submitRecharge = async () => {
  if (!rechargeAmount.value || rechargeAmount.value <= 0) { ElMessage.warning('请输入有效的充值金额'); return }
  if (rechargeRow.value) {
    await rechargeCard(rechargeRow.value.id, rechargeAmount.value)
    rechargeRow.value.balance += rechargeAmount.value; rechargeRow.value.totalRecharged += rechargeAmount.value
    ElMessage.success(`成功为「${rechargeRow.value.holderName}」充值 ¥${rechargeAmount.value.toFixed(2)}`)
  }
  rechargeVisible.value = false
}

const consumptionVisible = ref(false)
const consumptionRow = ref<any>(null)
const consumptionRecords = ref<any[]>([])
const qrCanvas = ref<HTMLCanvasElement>()
const handleViewConsumption = async (row: any) => {
  consumptionRow.value = row
  try {
    const res = await getCardConsumption(row.id)
    consumptionRecords.value = res.data
  } catch { consumptionRecords.value = [] }
  consumptionVisible.value = true
  await nextTick()
  if (qrCanvas.value) {
    QRCode.toCanvas(qrCanvas.value, row.cardNo, { width: 100, margin: 1 })
  }
}

const selectedIds = ref<number[]>([])
const handleSelectionChange = (rows: any[]) => { selectedIds.value = rows.map(r => r.id) }

const handleBatchFreeze = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择会员卡'); return }
  ElMessageBox.confirm(`确定批量冻结选中的 ${selectedIds.value.length} 张会员卡吗？`, '批量冻结', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(() => { cards.value.forEach(c => { if (selectedIds.value.includes(c.id) && c.status === '正常') c.status = '冻结' }); selectedIds.value = []; ElMessage.success('批量冻结成功') }).catch(() => {})
}

const handleBatchUnfreeze = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择会员卡'); return }
  ElMessageBox.confirm(`确定批量解冻选中的 ${selectedIds.value.length} 张会员卡吗？`, '批量解冻', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'info' })
    .then(() => { cards.value.forEach(c => { if (selectedIds.value.includes(c.id) && c.status === '冻结') c.status = '正常' }); selectedIds.value = []; ElMessage.success('批量解冻成功') }).catch(() => {})
}

const handleExport = () => {
  const headers = ['序号', '会员卡号', '卡类型', '卡等级', '开卡日期', '持有人', '手机号', '余额', '累计充值', '有效期至', '状态', '备注']
  const rows = filteredCards.value.map(c => [c.id, c.cardNo, c.cardType, c.cardLevel, c.openDate, c.holderName, c.phone, c.balance.toFixed(2), c.totalRecharged.toFixed(2), c.validUntil, c.status, c.remark])
  const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n')
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = `会员卡数据_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
  URL.revokeObjectURL(url); ElMessage.success('导出成功')
}

const getCardTypeTag = (type: string) => { const map: Record<string, string> = { 'VIP卡': 'warning', '年卡': 'primary', '季卡': 'success', '普通卡': 'info' }; return map[type] || 'info' }
const getStatusType = (status: string) => { const map: Record<string, string> = { '正常': 'success', '冻结': 'danger', '已过期': 'info' }; return map[status] || 'info' }
const getLevelTag = (level: string) => { const map: Record<string, string> = { '钻石': 'danger', '金卡': 'warning', '银卡': 'info', '标准': '' }; return map[level] || '' }
const formatMoney = (v: number) => v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const handlePageChange = (page: number) => { currentPage.value = page }
const handleSizeChange = () => { currentPage.value = 1 }
</script>

<template>
  <div class="member-card-container" v-loading="loading">
    <el-row :gutter="16" class="stats-row">
      <el-col :span="6">
        <el-card shadow="always" class="stat-card stat-total"><div class="stat-content"><div class="stat-icon"><el-icon :size="32"><CreditCard /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.total }}</div><div class="stat-label">会员卡总数</div></div></div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="always" class="stat-card stat-active"><div class="stat-content"><div class="stat-icon"><el-icon :size="32"><CircleCheck /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.active }}</div><div class="stat-label">正常使用中</div></div></div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="always" class="stat-card stat-frozen"><div class="stat-content"><div class="stat-icon"><el-icon :size="32"><CircleClose /></el-icon></div><div class="stat-info"><div class="stat-value">{{ stats.frozen + stats.expired }}</div><div class="stat-label">冻结/已过期</div></div></div></el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="always" class="stat-card stat-balance"><div class="stat-content"><div class="stat-icon"><el-icon :size="32"><Wallet /></el-icon></div><div class="stat-info"><div class="stat-value">¥{{ formatMoney(stats.totalBalance) }}</div><div class="stat-label">账户总余额</div></div></div></el-card>
      </el-col>
    </el-row>
    <el-card shadow="always" class="search-card">
      <el-row :gutter="16" align="middle">
        <el-col :span="4"><el-input v-model="searchForm.cardNo" placeholder="会员卡号" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4"><el-input v-model="searchForm.holderName" placeholder="持有人姓名" clearable @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4"><el-input v-model="searchForm.phone" placeholder="手机号" clearable @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="3"><el-select v-model="searchForm.cardType" placeholder="卡类型" clearable @change="handleSearch"><el-option v-for="t in cardTypeOptions" :key="t" :label="t" :value="t" /></el-select></el-col>
        <el-col :span="3"><el-select v-model="searchForm.status" placeholder="状态" clearable @change="handleSearch"><el-option label="正常" value="正常" /><el-option label="冻结" value="冻结" /><el-option label="已过期" value="已过期" /></el-select></el-col>
        <el-col :span="6">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="action-card">
      <el-row justify="space-between" align="middle">
        <el-col :span="16">
          <el-button type="primary" @click="handleCreate"><el-icon><Plus /></el-icon> 添加会员卡</el-button>
          <el-button type="warning" plain @click="handleBatchFreeze" :disabled="selectedIds.length === 0">批量冻结<span v-if="selectedIds.length > 0">({{ selectedIds.length }})</span></el-button>
          <el-button type="success" plain @click="handleBatchUnfreeze" :disabled="selectedIds.length === 0">批量解冻</el-button>
        </el-col>
        <el-col :span="8" style="text-align: right"><el-button type="primary" plain @click="handleExport"><el-icon><Download /></el-icon> 导出Excel</el-button></el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="table-card">
      <el-table :data="paginatedCards" border stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="序号" width="60" align="center" />
        <el-table-column prop="cardNo" label="会员卡号" min-width="140" />
        <el-table-column label="卡类型" width="100" align="center"><template #default="scope"><el-tag :type="getCardTypeTag(scope.row.cardType)" size="small">{{ scope.row.cardType }}</el-tag></template></el-table-column>
        <el-table-column label="等级" width="80" align="center">
          <template #default="scope"><el-tag v-if="getLevelTag(scope.row.cardLevel)" :type="getLevelTag(scope.row.cardLevel)" size="small" effect="dark">{{ scope.row.cardLevel }}</el-tag><span v-else style="color: #909399">{{ scope.row.cardLevel }}</span></template>
        </el-table-column>
        <el-table-column prop="openDate" label="开卡日期" width="110" />
        <el-table-column prop="holderName" label="持有人" min-width="80" />
        <el-table-column prop="phone" label="手机号" min-width="110" />
        <el-table-column label="余额(元)" min-width="110" align="right"><template #default="scope"><span :class="{ 'balance-zero': scope.row.balance === 0, 'balance-normal': scope.row.balance > 0 }">¥{{ formatMoney(scope.row.balance) }}</span></template></el-table-column>
        <el-table-column label="累计充值(元)" min-width="115" align="right"><template #default="scope">¥{{ formatMoney(scope.row.totalRecharged) }}</template></el-table-column>
        <el-table-column prop="validUntil" label="有效期至" width="110" />
        <el-table-column label="状态" width="90" align="center"><template #default="scope"><el-tag :type="getStatusType(scope.row.status)" size="small">{{ scope.row.status }}</el-tag></template></el-table-column>
        <el-table-column label="操作" min-width="220" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" link @click="handleViewConsumption(scope.row)"><el-icon><View /></el-icon> 消费</el-button>
            <el-button size="small" type="success" link @click="handleRecharge(scope.row)"><el-icon><Coin /></el-icon> 充值</el-button>
            <el-button size="small" type="warning" link @click="handleToggleStatus(scope.row)">{{ scope.row.status === '正常' ? '冻结' : '解冻' }}</el-button>
            <el-button size="small" link @click="handleEdit(scope.row)"><el-icon><Edit /></el-icon></el-button>
            <el-button size="small" type="danger" link @click="handleDelete(scope.row)"><el-icon><Delete /></el-icon></el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="paginatedCards.length === 0" description="暂无匹配的会员卡" />
      <div class="pagination">
        <span class="total-info">共 {{ total }} 条</span>
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" :close-on-click-modal="false">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="卡类型"><el-select v-model="formData.cardType" style="width: 100%"><el-option v-for="t in cardTypeOptions" :key="t" :label="t" :value="t" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="卡等级"><el-select v-model="formData.cardLevel" style="width: 100%"><el-option v-for="l in cardLevelOptions" :key="l" :label="l" :value="l" /></el-select></el-form-item></el-col>
        </el-row>
        <el-form-item label="持有人姓名" prop="holderName"><el-input v-model="formData.holderName" placeholder="请输入姓名" /></el-form-item>
        <el-form-item label="手机号" prop="phone"><el-input v-model="formData.phone" placeholder="请输入11位手机号" maxlength="11" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="formData.remark" type="textarea" :rows="2" placeholder="选填" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="handleSubmit">保存</el-button></template>
    </el-dialog>

    <el-dialog v-model="rechargeVisible" title="余额充值" width="400px">
      <div v-if="rechargeRow" class="recharge-info">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="持卡人">{{ rechargeRow.holderName }}</el-descriptions-item>
          <el-descriptions-item label="卡号">{{ rechargeRow.cardNo }}</el-descriptions-item>
          <el-descriptions-item label="当前余额">¥{{ formatMoney(rechargeRow.balance) }}</el-descriptions-item>
        </el-descriptions>
        <el-divider />
        <el-form label-width="80px">
          <el-form-item label="充值金额" required><el-input-number v-model="rechargeAmount" :min="0.01" :max="99999" :precision="2" :step="100" placeholder="请输入充值金额" style="width: 100%" controls-position="right" /></el-form-item>
          <div class="quick-amounts"><el-button v-for="a in [100, 200, 500, 1000, 2000]" :key="a" size="small" @click="rechargeAmount = a">¥{{ a }}</el-button></div>
        </el-form>
      </div>
      <template #footer><el-button @click="rechargeVisible = false">取消</el-button><el-button type="primary" @click="submitRecharge">确认充值</el-button></template>
    </el-dialog>

    <el-dialog v-model="consumptionVisible" title="消费记录" width="680px">
      <div v-if="consumptionRow">
        <el-row :gutter="16">
          <el-col :span="20">
            <el-descriptions :column="3" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="持卡人">{{ consumptionRow.holderName }}</el-descriptions-item>
          <el-descriptions-item label="卡号">{{ consumptionRow.cardNo }}</el-descriptions-item>
          <el-descriptions-item label="当前余额">¥{{ formatMoney(consumptionRow.balance) }}</el-descriptions-item>
        </el-descriptions>
          </el-col>
          <el-col :span="4" style="text-align:center">
            <canvas ref="qrCanvas" style="border-radius:6px" />
            <p style="font-size:10px;color:#909399;margin-top:4px">会员卡二维码</p>
          </el-col>
        </el-row>
        <el-table :data="consumptionRecords" border size="small" max-height="300">
          <el-table-column prop="time" label="时间" width="170" />
          <el-table-column prop="station" label="站点/来源" min-width="140" show-overflow-tooltip />
          <el-table-column label="类型" width="100" align="center"><template #default="scope"><el-tag :type="scope.row.type === '余额充值' ? 'success' : 'primary'" size="small">{{ scope.row.type }}</el-tag></template></el-table-column>
          <el-table-column label="金额(元)" width="100" align="right"><template #default="scope"><span :style="{ color: scope.row.type === '余额充值' ? '#67c23a' : '#f56c6c', fontWeight: '600' }">{{ scope.row.type === '余额充值' ? '+' : '-' }}¥{{ scope.row.amount.toFixed(2) }}</span></template></el-table-column>
          <el-table-column label="余额(元)" width="100" align="right"><template #default="scope">¥{{ scope.row.balanceAfter.toFixed(2) }}</template></el-table-column>
        </el-table>
        <el-empty v-if="consumptionRecords.length === 0" description="暂无消费记录" />
      </div>
      <template #footer><el-button @click="consumptionVisible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.member-card-container { padding: 16px 20px; }
.stats-row { margin-bottom: 12px; }
.stat-card { cursor: default; transition: transform 0.2s; }
.stat-card:hover { transform: translateY(-2px); }
.stat-card > :deep(.el-card__body) { padding: 14px 16px; }
.stat-content { display: flex; align-items: center; gap: 12px; }
.stat-icon { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; border-radius: 10px; color: #fff; }
.stat-total .stat-icon { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.stat-active .stat-icon { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }
.stat-frozen .stat-icon { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
.stat-balance .stat-icon { background: linear-gradient(135deg, #fa8231 0%, #f7b731 100%); }
.stat-value { font-size: 22px; font-weight: 700; color: #303133; }
.stat-label { font-size: 13px; color: #909399; margin-top: 2px; }
.search-card { margin-bottom: 10px; }
.search-card > :deep(.el-card__body) { padding: 14px 16px; }
.action-card { margin-bottom: 10px; }
.action-card > :deep(.el-card__body) { padding: 10px 16px; }
.table-card { padding-bottom: 0; }
.table-card > :deep(.el-card__body) { padding: 14px 16px; }
.balance-normal { color: #f56c6c; font-weight: 600; }
.balance-zero { color: #c0c4cc; font-weight: 400; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 12px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
.recharge-info { margin-bottom: 8px; }
.quick-amounts { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
</style>
