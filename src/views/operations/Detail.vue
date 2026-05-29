<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useChart } from '@/hooks/useChart'
import { useRoute } from 'vue-router'
import { getOrderDetail } from '@/api/orders'

const route = useRoute()
const loading = ref(true)
const order = ref<any>(null)

const chargingPeriods = ref([
  { time: '08:00 - 09:00', power: 21.5, price: 1.2, amount: 25.8, type: 'peak' },
  { time: '09:00 - 09:10', power: 4.2, price: 0.8, amount: 3.36, type: 'flat' },
])

const costChartRef = ref()
const costOption = {
  title: { text: '费用构成', left: 'center', top: 10, textStyle: { fontSize: 15, fontWeight: 'bold' } },
  tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['50%', '72%'], center: ['50%', '48%'],
    itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
    label: { formatter: '{b}\n¥{c}' },
    data: [
      { value: 25.8, name: '峰时电费', itemStyle: { color: '#ee6666' } },
      { value: 3.36, name: '平时电费', itemStyle: { color: '#fac858' } },
      { value: 8.5, name: '服务费', itemStyle: { color: '#5470c6' } },
      { value: 5.0, name: '停车费', itemStyle: { color: '#91cc75' } },
    ],
  }],
}

const curveChartRef = ref()
const curveOption = {
  title: { text: '充电功率曲线', left: 'center', top: 10, textStyle: { fontSize: 15, fontWeight: 'bold' } },
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', data: ['08:00', '08:10', '08:20', '08:30', '08:40', '08:50', '09:00', '09:10'] },
  yAxis: { type: 'value', name: 'kW' },
  grid: { left: 40, right: 20, top: 45, bottom: 30 },
  series: [{
    type: 'line', data: [0, 18, 22, 25, 24, 28, 15, 5], smooth: true,
    areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(84,112,198,0.25)' }, { offset: 1, color: 'rgba(84,112,198,0.02)' }] } },
    itemStyle: { color: '#5470c6' }, lineStyle: { width: 2 },
  }],
}

useChart(costChartRef, costOption)
useChart(curveChartRef, curveOption)

onMounted(async () => {
  // Try to load order data from query params or API
  const orderId = route.query.id
  if (orderId) {
    try {
      const res = await getOrderDetail(Number(orderId))
      order.value = res.data
    } catch { /* fallback */ }
  }
  // fallback sample data
  if (!order.value) {
    order.value = {
      orderNo: '407401', deviceNo: 'C227', deviceName: '60kW直流快充桩',
      station: '北京西单充电站', stationAddress: '北京市西城区西单北大街108号',
      status: '已完成', plateNo: '京A·12345', userAccount: '138****6789',
      chargeType: '扫码充电', startTime: '2026-05-15 08:00:23', endTime: '2026-05-15 09:10:11',
      duration: '1小时9分48秒',
    }
  }
  loading.value = false
})

const feeSummary = computed(() => {
  const electricity = chargingPeriods.value.reduce((s, p) => s + p.amount, 0)
  const service = 8.5; const parking = 5.0
  return { electricity, service, parking, total: electricity + service + parking }
})

const getTypeTag = (type: string) => type === 'peak' ? 'danger' : 'warning'
const getTypeLabel = (type: string) => type === 'peak' ? '峰时' : '平时'
</script>

<template>
  <div class="detail-container" v-loading="loading">
    <el-row :gutter="20">
      <el-col :span="16">
        <el-card shadow="always" class="mb20">
          <template #header><h3 class="section-title">订单信息</h3></template>
          <el-descriptions v-if="order" :column="3" border>
            <el-descriptions-item label="订单编号">{{ order.orderNo }}</el-descriptions-item>
            <el-descriptions-item label="设备编号">{{ order.deviceNo }}</el-descriptions-item>
            <el-descriptions-item label="设备名称">{{ order.deviceName }}</el-descriptions-item>
            <el-descriptions-item label="充电站点">{{ order.station }}</el-descriptions-item>
            <el-descriptions-item label="站点地址">{{ order.stationAddress }}</el-descriptions-item>
            <el-descriptions-item label="订单状态"><el-tag type="success">{{ order.status }}</el-tag></el-descriptions-item>
            <el-descriptions-item label="车牌号码">{{ order.plateNo }}</el-descriptions-item>
            <el-descriptions-item label="用户账号">{{ order.userAccount }}</el-descriptions-item>
            <el-descriptions-item label="充电方式">{{ order.chargeType }}</el-descriptions-item>
            <el-descriptions-item label="开始时间">{{ order.startTime }}</el-descriptions-item>
            <el-descriptions-item label="结束时间">{{ order.endTime }}</el-descriptions-item>
            <el-descriptions-item label="充电时长">{{ order.duration }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
        <el-card shadow="always" class="mb20">
          <div ref="curveChartRef" style="width: 100%; height: 320px"></div>
        </el-card>
        <el-card shadow="always">
          <template #header><h3 class="section-title">计费时段明细</h3></template>
          <el-table :data="chargingPeriods" border stripe>
            <el-table-column prop="time" label="时段" width="180" />
            <el-table-column label="类型" width="80"><template #default="scope"><el-tag :type="getTypeTag(scope.row.type)" size="small">{{ getTypeLabel(scope.row.type) }}</el-tag></template></el-table-column>
            <el-table-column prop="power" label="充电量(kWh)" align="right" />
            <el-table-column label="电价(元/kWh)" align="right"><template #default="scope">¥{{ scope.row.price }}</template></el-table-column>
            <el-table-column label="金额(元)" align="right"><template #default="scope">¥{{ scope.row.amount }}</template></el-table-column>
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card shadow="always" class="mb20">
          <template #header><h3 class="section-title">费用汇总</h3></template>
          <div class="cost-summary">
            <div class="cost-row"><span>电费合计</span><span class="cost-num">¥{{ feeSummary.electricity }}</span></div>
            <div class="cost-row"><span>峰时用电(21.5 kWh)</span><span class="cost-sub">¥25.80</span></div>
            <div class="cost-row"><span>平时用电(4.2 kWh)</span><span class="cost-sub">¥3.36</span></div>
            <el-divider />
            <div class="cost-row"><span>服务费</span><span class="cost-num">¥{{ feeSummary.service }}</span></div>
            <div class="cost-row"><span>停车费</span><span class="cost-num">¥{{ feeSummary.parking }}</span></div>
            <el-divider />
            <div class="cost-row total-row"><span>实付金额</span><span class="cost-total">¥{{ feeSummary.total }}</span></div>
          </div>
        </el-card>
        <el-card shadow="always" class="mb20">
          <div ref="costChartRef" style="width: 100%; height: 320px"></div>
        </el-card>
        <el-card shadow="always">
          <template #header><h3 class="section-title">支付信息</h3></template>
          <div class="pay-info">
            <div class="pay-row"><span class="pay-label">支付方式</span><span>支付宝</span></div>
            <div class="pay-row"><span class="pay-label">支付时间</span><span>2026-05-15 09:10:35</span></div>
            <div class="pay-row"><span class="pay-label">交易单号</span><span class="pay-trade">2026051522001467891234567890</span></div>
            <div class="pay-row"><span class="pay-label">支付状态</span><el-tag type="success" size="small">支付成功</el-tag></div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.detail-container { padding: 20px; }
.mb20 { margin-bottom: 20px; }
.section-title { font-size: 16px; font-weight: 600; color: #303133; }
.cost-summary { padding: 5px 0; }
.cost-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 14px; color: #606266; }
.cost-num { font-weight: 600; color: #303133; }
.cost-sub { font-size: 13px; color: #909399; }
.total-row { font-size: 16px; font-weight: 600; }
.cost-total { font-size: 22px; font-weight: 700; color: #f56c6c; }
.pay-info { padding: 5px 0; }
.pay-row { display: flex; padding: 10px 0; font-size: 14px; color: #606266; border-bottom: 1px solid #f5f5f5; }
.pay-row:last-child { border-bottom: none; }
.pay-label { width: 70px; color: #909399; flex-shrink: 0; }
.pay-trade { font-size: 12px; word-break: break-all; }
</style>
