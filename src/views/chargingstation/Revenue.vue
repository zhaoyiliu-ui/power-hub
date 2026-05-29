<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Search, Refresh, CaretTop, CaretBottom } from '@element-plus/icons-vue'
import { getRevenueList } from '@/api/revenue'

const loading = ref(true)
const searchKeyword = ref('')
const revenueData = ref<any[]>([])

onMounted(async () => {
  try {
    const res = await getRevenueList()
    revenueData.value = res.data
  } finally {
    loading.value = false
  }
})

const filteredData = computed(() => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) return revenueData.value
  const kw = keyword.toLowerCase()
  return revenueData.value.filter((item: any) =>
    item.name.includes(kw) || item.stationId.toLowerCase().includes(kw) || item.city.includes(kw)
  )
})

const pagination = ref({ currentPage: 1, pageSize: 10, total: 0 })
const paginatedData = computed(() => {
  pagination.value.total = filteredData.value.length
  const start = (pagination.value.currentPage - 1) * pagination.value.pageSize
  return filteredData.value.slice(start, start + pagination.value.pageSize)
})

const handleSearch = () => { pagination.value.currentPage = 1 }
const handleReset = () => { searchKeyword.value = ''; pagination.value.currentPage = 1 }
const handlePageChange = (page: number) => { pagination.value.currentPage = page }
const handleSizeChange = () => { pagination.value.currentPage = 1 }
const formatMoney = (value: number) => value.toLocaleString()
const getChangeClass = (value: number) => value >= 0 ? 'change-up' : 'change-down'
</script>

<template>
  <div class="revenue-container" v-loading="loading">
    <el-card class="search-card" shadow="always">
      <el-row :gutter="20" align="middle">
        <el-col :span="7"><el-input v-model="searchKeyword" placeholder="搜索站点名称 / 站点ID / 城市" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
        <el-col :span="4">
          <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon>查询</el-button>
          <el-button @click="handleReset"><el-icon><Refresh /></el-icon>重置</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card shadow="always">
      <template #header><h3 class="title-function">营收明细表</h3></template>
      <el-table :data="paginatedData" border class="revenue-table" :header-row-style="{ background: '#f5f7fa' }" stripe>
        <el-table-column prop="id" label="序号" width="60" align="center" />
        <el-table-column prop="name" label="充电站名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="stationId" label="充电站ID" width="110" />
        <el-table-column prop="city" label="所属城市" width="90" />
        <el-table-column prop="totalChargers" label="充电桩总量" width="100" align="center" />
        <el-table-column label="单日总收入(元)" width="150">
          <template #default="scope">
            <div class="income-cell">
              <span class="income-value">{{ formatMoney(scope.row.dailyIncome) }}</span>
              <span :class="['change-badge', getChangeClass(scope.row.dailyChange)]">
                {{ scope.row.dailyChange > 0 ? '+' : '' }}{{ scope.row.dailyChange }}%
                <el-icon><CaretTop v-if="scope.row.dailyChange >= 0" /><CaretBottom v-else /></el-icon>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="月度总收入(元)" width="150">
          <template #default="scope">
            <div class="income-cell">
              <span class="income-value">{{ formatMoney(scope.row.monthlyIncome) }}</span>
              <span :class="['change-badge', getChangeClass(scope.row.monthlyChange)]">
                {{ scope.row.monthlyChange > 0 ? '+' : '' }}{{ scope.row.monthlyChange }}%
                <el-icon><CaretTop v-if="scope.row.monthlyChange >= 0" /><CaretBottom v-else /></el-icon>
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="electricityRevenue" label="电费营收(元)" width="120" align="right"><template #default="scope">{{ formatMoney(scope.row.electricityRevenue) }}</template></el-table-column>
        <el-table-column prop="parkingRevenue" label="停车费营收(元)" width="120" align="right"><template #default="scope">{{ formatMoney(scope.row.parkingRevenue) }}</template></el-table-column>
        <el-table-column prop="serviceRevenue" label="服务费营收(元)" width="120" align="right"><template #default="scope">{{ formatMoney(scope.row.serviceRevenue) }}</template></el-table-column>
        <el-table-column prop="memberDeposit" label="会员储值金(元)" width="120" align="right"><template #default="scope">{{ formatMoney(scope.row.memberDeposit) }}</template></el-table-column>
      </el-table>
      <div class="pagination-container">
        <div class="pagination-left"><span class="total-info">共 {{ pagination.total }} 条</span></div>
        <div class="pagination-right">
          <el-pagination v-model:current-page="pagination.currentPage" v-model:page-size="pagination.pageSize" :total="pagination.total" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
        </div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.revenue-container { padding: 20px; }
.search-card { margin-bottom: 20px; }
.title-function { font-weight: bold; padding-bottom: 12px; border-bottom: 2px solid #e4e7ed; }
.revenue-table { margin-bottom: 20px; }
.income-cell { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.income-value { font-weight: 600; color: #303133; }
.change-badge { display: inline-flex; align-items: center; gap: 2px; font-size: 12px; padding: 2px 6px; border-radius: 4px; }
.change-up { color: #67c23a; background-color: #f0f9eb; }
.change-down { color: #f56c6c; background-color: #fef0f0; }
.pagination-container { display: flex; justify-content: space-between; align-items: center; padding-top: 10px; border-top: 1px solid #ebeef5; }
.pagination-left { display: flex; align-items: center; }
.pagination-right { display: flex; align-items: center; }
.total-info { font-size: 14px; color: #606266; }
</style>
