<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, Search, Refresh, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrderList, deleteOrder, batchDeleteOrders } from '@/api/orders'

const loading = ref(true)
const orderNo = ref('')
const deviceNo = ref('')
const stationName = ref('')
const selectedStatus = ref('全部')
const statusOptions = [{ label: '全部', value: '全部' }, { label: '已完成', value: '已完成' }, { label: '进行中', value: '进行中' }, { label: '异常', value: '异常' }]
const orders = ref<any[]>([])

onMounted(async () => {
  try {
    const res = await getOrderList()
    orders.value = res.data
  } finally {
    loading.value = false
  }
})

const filteredOrders = computed(() => {
  let list = orders.value
  if (orderNo.value.trim()) list = list.filter((o: any) => o.orderNo.includes(orderNo.value.trim()))
  if (deviceNo.value.trim()) list = list.filter((o: any) => o.deviceNo.includes(deviceNo.value.trim()))
  if (stationName.value.trim()) list = list.filter((o: any) => o.station.includes(stationName.value.trim()))
  if (selectedStatus.value !== '全部') list = list.filter((o: any) => o.status === selectedStatus.value)
  return list
})

const currentPage = ref(1)
const pageSize = ref(10)
const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredOrders.value.slice(start, start + pageSize.value)
})
const total = computed(() => filteredOrders.value.length)

const selectedIds = ref<number[]>([])
const handleSelectionChange = (rows: any[]) => { selectedIds.value = rows.map((r: any) => r.id) }
const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => { orderNo.value = ''; deviceNo.value = ''; stationName.value = ''; selectedStatus.value = '全部'; currentPage.value = 1 }

const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) { ElMessage.warning('请先选择要删除的订单'); return }
  ElMessageBox.confirm(`确定删除选中的 ${selectedIds.value.length} 条订单吗？`, '批量删除', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await batchDeleteOrders(selectedIds.value)
      orders.value = orders.value.filter((o: any) => !selectedIds.value.includes(o.id))
      selectedIds.value = []
      ElMessage.success('批量删除成功')
    }).catch(() => {})
}

const handleDelete = (row: any) => {
  ElMessageBox.confirm(`确定删除订单「${row.orderNo}」吗？`, '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => {
      await deleteOrder(row.id)
      orders.value = orders.value.filter((o: any) => o.id !== row.id)
      ElMessage.success('已删除')
    }).catch(() => {})
}

const handleExport = () => {
  const headers = ['序号', '订单号', '设备编号', '站点名称', '日期', '开始时间', '结束时间', '金额', '支付方式', '状态']
  const rows = filteredOrders.value.map((o: any) => [o.id, o.orderNo, o.deviceNo, o.station, o.date, o.startTime, o.endTime, o.amount, o.payment, o.status])
  const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n')
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = `订单数据_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
  URL.revokeObjectURL(url); ElMessage.success('导出成功')
}

const detailVisible = ref(false)
const detailRow = ref<any>(null)
const handleViewDetail = (row: any) => { detailRow.value = row; detailVisible.value = true }

const getStatusType = (status: string) => {
  const map: Record<string, string> = { '已完成': 'success', '进行中': 'primary', '异常': 'warning' }
  return map[status] || 'info'
}

const handlePageChange = (page: number) => { currentPage.value = page }
const handleSizeChange = () => { currentPage.value = 1 }
</script>

<template>
  <div class="orders-container" v-loading="loading">
    <el-card shadow="always" class="search-card">
      <el-row :gutter="15" align="middle">
        <el-col :span="5"><el-input v-model="orderNo" placeholder="订单号" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4"><el-select v-model="selectedStatus" placeholder="订单状态" clearable><el-option v-for="opt in statusOptions" :key="opt.value" :label="opt.label" :value="opt.value" /></el-select></el-col>
        <el-col :span="5"><el-input v-model="deviceNo" placeholder="设备编号" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4"><el-input v-model="stationName" placeholder="站点名称" clearable @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="6">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="action-card">
      <el-row justify="space-between" align="middle">
        <el-col :span="12">
          <el-button type="danger" plain @click="handleBatchDelete" :disabled="selectedIds.length === 0"><el-icon><Delete /></el-icon> 批量删除<span v-if="selectedIds.length > 0">({{ selectedIds.length }})</span></el-button>
        </el-col>
        <el-col :span="12" style="text-align: right"><el-button type="primary" plain @click="handleExport"><el-icon><Download /></el-icon> 导出Excel</el-button></el-col>
      </el-row>
    </el-card>
    <el-card shadow="always" class="table-card">
      <el-table :data="paginatedOrders" border stripe @selection-change="handleSelectionChange" ref="tableRef">
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="序号" width="60" align="center" />
        <el-table-column prop="orderNo" label="订单号" width="110" />
        <el-table-column prop="deviceNo" label="设备编号" width="100" />
        <el-table-column prop="station" label="站点名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="date" label="订单日期" width="110" />
        <el-table-column prop="startTime" label="开始时间" width="90" />
        <el-table-column prop="endTime" label="结束时间" width="90" />
        <el-table-column prop="amount" label="金额(元)" width="90" align="right" />
        <el-table-column prop="payment" label="支付方式" width="90" align="center" />
        <el-table-column prop="status" label="订单状态" width="100" align="center">
          <template #default="scope"><el-tag :type="getStatusType(scope.row.status)" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" link @click="handleViewDetail(scope.row)">详情</el-button>
            <el-button size="small" type="danger" link @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="paginatedOrders.length === 0" description="暂无匹配的订单" />
      <div class="pagination">
        <span class="total-info">共 {{ total }} 条</span>
        <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
      </div>
    </el-card>
    <el-dialog v-model="detailVisible" title="订单详情" width="500px">
      <el-descriptions v-if="detailRow" :column="2" border>
        <el-descriptions-item label="订单号">{{ detailRow.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="设备编号">{{ detailRow.deviceNo }}</el-descriptions-item>
        <el-descriptions-item label="站点名称">{{ detailRow.station }}</el-descriptions-item>
        <el-descriptions-item label="订单日期">{{ detailRow.date }}</el-descriptions-item>
        <el-descriptions-item label="开始时间">{{ detailRow.startTime }}</el-descriptions-item>
        <el-descriptions-item label="结束时间">{{ detailRow.endTime }}</el-descriptions-item>
        <el-descriptions-item label="金额">{{ detailRow.amount }}元</el-descriptions-item>
        <el-descriptions-item label="支付方式">{{ detailRow.payment }}</el-descriptions-item>
        <el-descriptions-item label="状态" :span="2"><el-tag :type="getStatusType(detailRow.status)" size="small">{{ detailRow.status }}</el-tag></el-descriptions-item>
      </el-descriptions>
      <template #footer><el-button @click="detailVisible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.orders-container { padding: 20px; }
.search-card { margin-bottom: 15px; }
.action-card { margin-bottom: 15px; }
.table-card { padding-bottom: 10px; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; padding-top: 10px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
</style>
