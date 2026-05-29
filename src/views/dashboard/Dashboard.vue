<script setup lang="ts">
import flash from '@/assets/flash.png'
import flash2 from '@/assets/flash2.png'
import flash3 from '@/assets/flash3.png'
import daily from '@/assets/daily.png'
import total from '@/assets/total.png'
import money from '@/assets/money.png'
import progress from '@/assets/progress.png'
import remain from '@/assets/remain.png'
import repair from '@/assets/repair.png'
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import * as echarts from 'echarts'
import {
  getDashboardDeviceStatus,
  getDashboardRevenueRank,
  getDashboardAlarmList,
  getDashboardEnergyChart,
  getDashboardEnergyPie,
  getDashboardDeviceRadar,
  getDashboardHourlyVolume,
} from '@/api/dashboard'

const myChartRef = ref()
const pieChartRef = ref()
const radarChartRef = ref()
const barChartRef = ref()
const loading = ref(true)
const chartRange = ref('today')

const chartDataMap: Record<string, { xAxis: string[]; series: { name: string; data: number[] }[] }> = {
  today: {
    xAxis: ['13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00'],
    series: [
      { name: '充电量', data: [20,50,30,70,60,80,40,60,50] },
      { name: '充电时长', data: [40,60,50,80,70,90,60,70,80] },
      { name: '充电概率', data: [30,40,60,50,70,20,30,40,60] },
    ],
  },
  week: {
    xAxis: ['5/23','5/24','5/25','5/26','5/27','5/28','5/29'],
    series: [
      { name: '充电量', data: [180,220,195,250,230,268,290] },
      { name: '充电时长', data: [310,380,340,420,390,450,470] },
      { name: '充电概率', data: [250,290,270,310,300,330,350] },
    ],
  },
  month: {
    xAxis: ['第1周','第2周','第3周','第4周'],
    series: [
      { name: '充电量', data: [1620,1850,1720,1980] },
      { name: '充电时长', data: [2800,3100,2950,3300] },
      { name: '充电概率', data: [2100,2400,2250,2600] },
    ],
  },
}

function refreshCharts() {
  const data = chartDataMap[chartRange.value]
  if (!data || !lineChart.value) return
  lineChart.value.setOption({
    xAxis: { data: data.xAxis },
    series: [
      { name: '充电量', data: data.series[0]!.data },
      { name: '充电时长', data: data.series[1]!.data },
      { name: '充电概率', data: data.series[2]!.data },
    ],
  })
}

const deviceStatus = ref<any>(null)
const revenueData = ref<any[]>([])
const alarmData = ref<any[]>([])

// 图表实例
const lineChart = shallowRef<echarts.ECharts>()
const pieChart = shallowRef<echarts.ECharts>()
const radarChart = shallowRef<echarts.ECharts>()
const barChart = shallowRef<echarts.ECharts>()

function disposeCharts() {
  lineChart.value?.dispose()
  pieChart.value?.dispose()
  radarChart.value?.dispose()
  barChart.value?.dispose()
}

function resizeCharts() {
  lineChart.value?.resize()
  pieChart.value?.resize()
  radarChart.value?.resize()
  barChart.value?.resize()
}

onMounted(async () => {
  try {
    const [statusRes, rankRes, alarmRes, chartRes, pieRes, radarRes, barRes] = await Promise.all([
      getDashboardDeviceStatus(),
      getDashboardRevenueRank(),
      getDashboardAlarmList(),
      getDashboardEnergyChart(),
      getDashboardEnergyPie(),
      getDashboardDeviceRadar(),
      getDashboardHourlyVolume(),
    ])
    deviceStatus.value = statusRes.data
    revenueData.value = rankRes.data
    alarmData.value = alarmRes.data

    const energyData = chartRes.data
    const pieData = pieRes.data
    const radarData = radarRes.data

    // ---- 折线图：电量统计 ----
    lineChart.value = echarts.init(myChartRef.value)
    lineChart.value.setOption({
      title: { text: '电量统计', left: '0.1%' },
      tooltip: { trigger: 'axis' },
      legend: { top: '2%', data: ['充电量', '充电时长', '充电概率'] },
      xAxis: { type: 'category', boundaryGap: false, data: energyData.xAxis },
      yAxis: { type: 'value', axisLabel: { formatter: '{value}kw' } },
      series: [
        { name: '充电量', type: 'line', itemStyle: { color: 'purple' }, lineStyle: { width: 5 }, smooth: true, data: energyData.series[0]?.data || [] },
        { name: '充电时长', type: 'line', itemStyle: { color: 'skyblue' }, lineStyle: { width: 5 }, smooth: true, data: energyData.series[1]?.data || [] },
        { name: '充电概率', type: 'line', itemStyle: { color: 'lightgreen' }, lineStyle: { width: 5 }, smooth: true, data: energyData.series[2]?.data || [] },
      ],
    })

    // ---- 饼图：能源占比 ----
    const colors = ['#6a5acd', '#5b9bd5', '#ffb347']
    pieChart.value = echarts.init(pieChartRef.value)
    pieChart.value.setOption({
      title: { text: '能源占比', left: 'center', top: 10, textStyle: { fontSize: 16, fontWeight: 'bold' } },
      tooltip: { trigger: 'item', formatter: '{b}: {c} kWh ({d}%)' },
      legend: { orient: 'vertical', left: 'left', top: 'middle' },
      series: [{
        type: 'pie', radius: ['45%', '70%'], center: ['55%', '55%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 3 },
        label: { show: true, position: 'outside', formatter: '{b}\n{d}%' },
        emphasis: { label: { show: true, fontSize: 16, fontWeight: 'bold' }, scaleSize: 10 },
        data: pieData.map((d: any, i: number) => ({ ...d, itemStyle: { color: colors[i] } })),
      }],
    })

    // ---- 柱状图：各时段充电量 ----
    const barData = barRes.data
    barChart.value = echarts.init(barChartRef.value)
    barChart.value.setOption({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 0, data: ['快充', '慢充'] },
      grid: { left: 40, right: 20, top: 36, bottom: 24 },
      xAxis: { type: 'category', data: barData.xAxis, axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value', name: 'kWh', axisLabel: { fontSize: 11 } },
      series: [
        {
          name: '快充', type: 'bar', barWidth: '40%', barGap: '20%',
          itemStyle: { borderRadius: [4, 4, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#667eea' }, { offset: 1, color: '#a78bfa' }]) },
          data: barData.series[0]?.data || [],
        },
        {
          name: '慢充', type: 'bar', barWidth: '40%',
          itemStyle: { borderRadius: [4, 4, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#43e97b' }, { offset: 1, color: '#91cc75' }]) },
          data: barData.series[1]?.data || [],
        },
      ],
    })

    // ---- 雷达图：设备总览 ----
    radarChart.value = echarts.init(radarChartRef.value)
    radarChart.value.setOption({
      tooltip: { trigger: 'item' },
      radar: {
        center: ['50%', '55%'], radius: '65%',
        indicator: radarData.map((d: any) => ({ name: d.name, max: d.max })),
        axisName: { fontSize: 12 },
      },
      series: [{
        type: 'radar',
        data: [{
          value: radarData.map((d: any) => d.value),
          name: '设备状态',
          areaStyle: { color: 'rgba(106, 90, 205, 0.3)' },
          lineStyle: { color: '#6a5acd', width: 2 },
          itemStyle: { color: '#6a5acd' },
        }],
      }],
    })

    window.addEventListener('resize', resizeCharts)
  } finally {
    loading.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCharts)
  disposeCharts()
})

// ---- 常用功能弹窗 ----
const functionDialog = ref(false)
const activeFunction = ref('')

const functionConfig: Record<string, { title: string; icon: any }> = {
  repair: { title: '设备维修', icon: repair },
  daily: { title: '每日日报', icon: daily },
  progress: { title: '任务进度', icon: progress },
  total: { title: '营收占比', icon: total },
  money: { title: '营收统计', icon: money },
  remain: { title: '代办事项', icon: remain },
}

// 设备维修 - 维修工单列表
const repairOrders = ref([
  { id: 'WX20260501', device: '60kW直流快充桩 CD001', station: '北京西单充电站', fault: '电流过载', status: '维修中', worker: '张工', time: '2026-05-29 09:00' },
  { id: 'WX20260502', device: '120kW直流快充桩 CD007', station: '武汉光谷充电站', fault: '电源模块故障', status: '待派单', worker: '—', time: '2026-05-29 05:26' },
  { id: 'WX20260503', device: '60kW直流快充桩 CD011', station: '西安钟鼓楼充电站', fault: '防雷器失效', status: '已完成', worker: '刘工', time: '2026-05-29 10:12' },
  { id: 'WX20260504', device: '60kW直流快充桩 CD009', station: '天津意大利风情区充电站', fault: '漏电流告警', status: '待派单', worker: '—', time: '2026-05-29 04:40' },
  { id: 'WX20260505', device: '120kW直流快充桩 CD005', station: '成都天府广场充电站', fault: '充电枪温度过高', status: '维修中', worker: '王工', time: '2026-05-29 06:15' },
])

const repairStatusColor: Record<string, string> = { '待派单': 'danger', '维修中': 'warning', '已完成': 'success' }

// 每日日报
const dailyReport = ref({
  date: '2026-05-29',
  totalCharge: '268,900 kWh',
  orderCount: 1389,
  revenue: '¥56,350',
  newUsers: 28,
  alarms: 12,
  highlights: [
    '深圳大梅沙充电站日充电量突破 2,000 kWh，创本月新高',
    '成都天府广场充电站完成设备巡检，更换老化线缆 3 处',
    '系统自动升级至 v4.2 版本，新增智能排班功能',
  ],
})

// 任务进度
const taskList = ref([
  { id: 1, title: '北京西单充电站季度设备检修', progress: 85, assignee: '张伟', deadline: '2026-06-15', status: '进行中' },
  { id: 2, title: '上海陆家嘴充电站新增20个快充桩', progress: 45, assignee: '李娜', deadline: '2026-07-01', status: '进行中' },
  { id: 3, title: '广州花城广场充电站监控系统升级', progress: 100, assignee: '王强', deadline: '2026-05-25', status: '已完成' },
  { id: 4, title: '深圳区域充电桩网络优化', progress: 60, assignee: '赵敏', deadline: '2026-06-20', status: '进行中' },
  { id: 5, title: '成都天府广场充电站防雷改造', progress: 20, assignee: '李晓华', deadline: '2026-07-10', status: '进行中' },
])

// 营收占比
const revenueBreakdown = ref([
  { name: '充电费', value: 58.5, color: '#5470c6' },
  { name: '服务费', value: 22.3, color: '#91cc75' },
  { name: '停车费', value: 10.8, color: '#fac858' },
  { name: '会员储值', value: 6.2, color: '#ee6666' },
  { name: '其他', value: 2.2, color: '#73c0de' },
])

// 营收统计月度数据
const monthlyRevenue = ref([
  { month: '1月', amount: 482000 },
  { month: '2月', amount: 356000 },
  { month: '3月', amount: 528000 },
  { month: '4月', amount: 615000 },
  { month: '5月', amount: 562000 },
  { month: '6月', amount: 0 },
])

// 代办事项
const todoList = ref([
  { id: 1, title: '审核北京朝阳区充电站招商方案', priority: '高', source: '市场部', time: '2026-05-29 10:00', done: false },
  { id: 2, title: '确认6月份设备采购清单', priority: '高', source: '采购部', time: '2026-05-28 16:30', done: false },
  { id: 3, title: '审批成都优惠费率模板', priority: '中', source: '运营部', time: '2026-05-29 08:15', done: false },
  { id: 4, title: '参加充电桩新国标培训会议', priority: '中', source: '技术部', time: '2026-05-30 14:00', done: false },
  { id: 5, title: '提交5月运营数据月报', priority: '低', source: '运营部', time: '2026-05-31 17:00', done: false },
  { id: 6, title: '回复深圳补贴政策咨询邮件', priority: '低', source: '政策研究室', time: '2026-05-28 11:00', done: true },
  { id: 7, title: '更新系统配置中的MQTT地址', priority: '中', source: '技术部', time: '2026-05-27 09:00', done: true },
])
let todoNextId = 8

const todoFilter = ref('all')
const todoShowAdd = ref(false)
const todoNewForm = ref({ title: '', priority: '中', source: '' })

const todoDoneCount = computed(() => todoList.value.filter((t: any) => t.done).length)
const todoPendingCount = computed(() => todoList.value.filter((t: any) => !t.done).length)
const todoTotalCount = computed(() => todoList.value.length)
const todoPercent = computed(() => todoTotalCount.value ? Math.round(todoDoneCount.value / todoTotalCount.value * 100) : 0)

const filteredTodoList = computed(() => {
  if (todoFilter.value === 'done') return todoList.value.filter((t: any) => t.done)
  if (todoFilter.value === 'pending') return todoList.value.filter((t: any) => !t.done)
  return todoList.value
})

function openFunctionDialog(key: string) {
  activeFunction.value = key
  if (key === 'remain') { todoShowAdd.value = false }
  functionDialog.value = true
}

function getPriorityColor(priority: string) {
  return { '高': 'danger', '中': 'warning', '低': 'info' }[priority] || 'info'
}

function toggleTodo(item: any) {
  item.done = !item.done
}

function deleteTodo(item: any) {
  const idx = todoList.value.findIndex((t: any) => t.id === item.id)
  if (idx !== -1) todoList.value.splice(idx, 1)
}

function addTodo() {
  if (!todoNewForm.value.title.trim()) return
  todoList.value.unshift({
    id: todoNextId++,
    title: todoNewForm.value.title.trim(),
    priority: todoNewForm.value.priority,
    source: todoNewForm.value.source || '手动添加',
    time: new Date().toISOString().replace('T', ' ').slice(0, 16),
    done: false,
  })
  todoNewForm.value = { title: '', priority: '中', source: '' }
  todoShowAdd.value = false
  if (todoFilter.value === 'done') todoFilter.value = 'all'
}

function todoFilterChange(filter: string) {
  todoFilter.value = filter
}

// 营收占比饼图 & 月度营收柱状图
const revenuePieRef = ref()
const monthlyRevenueRef = ref()
let revenuePieInstance: echarts.ECharts | null = null
let monthlyRevenueInstance: echarts.ECharts | null = null

function initRevenuePie() {
  if (!revenuePieRef.value) return
  if (revenuePieInstance) revenuePieInstance.dispose()
  revenuePieInstance = echarts.init(revenuePieRef.value)
  revenuePieInstance.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
    series: [{
      type: 'pie', radius: ['55%', '78%'], center: ['50%', '50%'],
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%' },
      data: revenueBreakdown.value.map(d => ({ value: d.value, name: d.name, itemStyle: { color: d.color } })),
    }],
  })
}

function initMonthlyRevenue() {
  if (!monthlyRevenueRef.value) return
  if (monthlyRevenueInstance) monthlyRevenueInstance.dispose()
  monthlyRevenueInstance = echarts.init(monthlyRevenueRef.value)
  const data = monthlyRevenue.value
  monthlyRevenueInstance.setOption({
    tooltip: { trigger: 'axis', formatter: '{b}<br/>营收: ¥{c}' },
    xAxis: { type: 'category', data: data.map(d => d.month) },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => (v / 10000).toFixed(0) + 'w' } },
    series: [{
      type: 'bar', barWidth: '50%',
      itemStyle: { borderRadius: [6, 6, 0, 0], color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#667eea' }, { offset: 1, color: '#764ba2' }]) },
      data: data.map(d => d.amount),
    }],
  })
}

// 监听弹窗打开，初始化对应图表
watch(functionDialog, (val) => {
  if (val) {
    if (activeFunction.value === 'total') {
      setTimeout(initRevenuePie, 100)
    } else if (activeFunction.value === 'money') {
      setTimeout(initMonthlyRevenue, 100)
    }
  } else {
    revenuePieInstance?.dispose()
    revenuePieInstance = null
    monthlyRevenueInstance?.dispose()
    monthlyRevenueInstance = null
  }
})
</script>

<template>
  <div v-loading="loading" :style="{ minHeight: loading ? '400px' : 'auto' }" class="dashboard">
    <!-- ====== 顶部 KPI 概览 ====== -->
    <el-row :gutter="16" class="kpi-row">
      <el-col :span="6">
        <div class="kpi-card kpi-charge">
          <div class="kpi-icon"><el-icon :size="24"><DataLine /></el-icon></div>
          <div class="kpi-info">
            <div class="kpi-value">268,900</div>
            <div class="kpi-label">今日充电量 (kWh)</div>
            <div class="kpi-change up"><el-icon><CaretTop /></el-icon> 12.5%</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="kpi-card kpi-order">
          <div class="kpi-icon"><el-icon :size="24"><DocumentCopy /></el-icon></div>
          <div class="kpi-info">
            <div class="kpi-value">1,389</div>
            <div class="kpi-label">今日订单数</div>
            <div class="kpi-change up"><el-icon><CaretTop /></el-icon> 8.3%</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="kpi-card kpi-revenue">
          <div class="kpi-icon"><el-icon :size="24"><Money /></el-icon></div>
          <div class="kpi-info">
            <div class="kpi-value">¥56,350</div>
            <div class="kpi-label">今日营收</div>
            <div class="kpi-change down"><el-icon><CaretBottom /></el-icon> 3.2%</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="kpi-card kpi-alarm">
          <div class="kpi-icon"><el-icon :size="24"><Warning /></el-icon></div>
          <div class="kpi-info">
            <div class="kpi-value">12</div>
            <div class="kpi-label">未处理告警</div>
            <div class="kpi-change down"><el-icon><CaretBottom /></el-icon> 15.8%</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <!-- ====== 左侧主区域 ====== -->
      <el-col :span="18" class="main-col">
        <!-- 今日设备运行状态 -->
        <el-card class="section-card" shadow="never">
          <template #header>
            <div class="card-header">
              <h3>今日设备运行状态</h3>
              <span class="header-sub">更新于 {{ deviceStatus?.updateTime || '2026年05月29日' }}</span>
            </div>
          </template>
          <el-row v-if="deviceStatus" :gutter="16">
            <el-col :xs="24" :sm="8">
              <div class="device-card">
                <div class="device-card-left">
                  <img :src="flash" alt="">
                  <span class="device-rate">{{ Math.round(deviceStatus.charger.used / deviceStatus.charger.total * 100) }}%</span>
                </div>
                <div class="device-card-body">
                  <h4>充电桩</h4>
                  <p class="device-count">{{ deviceStatus.charger.used }} <span>/ {{ deviceStatus.charger.total }}</span></p>
                  <div class="device-row"><span>异常设备</span><el-tag type="danger" size="small">{{ deviceStatus.charger.abnormal }}</el-tag></div>
                  <div class="device-row">
                    <span>较昨日</span>
                    <span :class="deviceStatus.charger.change >= 0 ? 'change-up' : 'change-down'">
                      {{ deviceStatus.charger.change > 0 ? '+' : '' }}{{ deviceStatus.charger.change }}%
                      <el-icon><CaretTop v-if="deviceStatus.charger.change >= 0" /><CaretBottom v-else /></el-icon>
                    </span>
                  </div>
                </div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="8">
              <div class="device-card">
                <div class="device-card-left">
                  <img :src="flash2" alt="">
                  <span class="device-rate">{{ Math.round(deviceStatus.cabinet.used / deviceStatus.cabinet.total * 100) }}%</span>
                </div>
                <div class="device-card-body">
                  <h4>充电柜</h4>
                  <p class="device-count">{{ deviceStatus.cabinet.used }} <span>/ {{ deviceStatus.cabinet.total }}</span></p>
                  <div class="device-row"><span>异常设备</span><el-tag type="danger" size="small">{{ deviceStatus.cabinet.abnormal }}</el-tag></div>
                  <div class="device-row">
                    <span>较昨日</span>
                    <span :class="deviceStatus.cabinet.change >= 0 ? 'change-up' : 'change-down'">
                      {{ deviceStatus.cabinet.change > 0 ? '+' : '' }}{{ deviceStatus.cabinet.change }}%
                      <el-icon><CaretTop v-if="deviceStatus.cabinet.change >= 0" /><CaretBottom v-else /></el-icon>
                    </span>
                  </div>
                </div>
              </div>
            </el-col>
            <el-col :xs="24" :sm="8">
              <div class="device-card">
                <div class="device-card-left">
                  <img :src="flash3" alt="">
                  <span class="device-rate">{{ Math.round(deviceStatus.station.used / deviceStatus.station.total * 100) }}%</span>
                </div>
                <div class="device-card-body">
                  <h4>充电站</h4>
                  <p class="device-count">{{ deviceStatus.station.used }} <span>/ {{ deviceStatus.station.total }}</span></p>
                  <div class="device-row"><span>异常设备</span><el-tag type="danger" size="small">{{ deviceStatus.station.abnormal }}</el-tag></div>
                  <div class="device-row">
                    <span>较昨日</span>
                    <span :class="deviceStatus.station.change >= 0 ? 'change-up' : 'change-down'">
                      {{ deviceStatus.station.change > 0 ? '+' : '' }}{{ deviceStatus.station.change }}%
                      <el-icon><CaretTop v-if="deviceStatus.station.change >= 0" /><CaretBottom v-else /></el-icon>
                    </span>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>
        </el-card>

        <!-- 常用功能 -->
        <el-card class="section-card" shadow="never">
          <template #header><h3 class="card-title">常用功能</h3></template>
          <el-row :gutter="12" class="function-row">
            <el-col :span="4" class="function-item" @click="openFunctionDialog('repair')">
              <div class="func-icon func-repair"><img :src="repair" alt=""></div>
              <span>设备维修</span>
            </el-col>
            <el-col :span="4" class="function-item" @click="openFunctionDialog('daily')">
              <div class="func-icon func-daily"><img :src="daily" alt=""></div>
              <span>每日日报</span>
            </el-col>
            <el-col :span="4" class="function-item" @click="openFunctionDialog('progress')">
              <div class="func-icon func-progress"><img :src="progress" alt=""></div>
              <span>任务进度</span>
            </el-col>
            <el-col :span="4" class="function-item" @click="openFunctionDialog('total')">
              <div class="func-icon func-total"><img :src="total" alt=""></div>
              <span>营收占比</span>
            </el-col>
            <el-col :span="4" class="function-item" @click="openFunctionDialog('money')">
              <div class="func-icon func-money"><img :src="money" alt=""></div>
              <span>营收统计</span>
            </el-col>
            <el-col :span="4" class="function-item" @click="openFunctionDialog('remain')">
              <div class="func-icon func-remain"><img :src="remain" alt=""></div>
              <span>代办事项</span>
            </el-col>
          </el-row>
        </el-card>

        <!-- 能源统计 -->
        <el-card class="section-card energy-card" shadow="never">
          <template #header>
            <div class="card-header-row">
              <h3 class="card-title">能源统计</h3>
              <el-radio-group v-model="chartRange" size="small" @change="refreshCharts">
                <el-radio-button value="today">今日</el-radio-button>
                <el-radio-button value="week">本周</el-radio-button>
                <el-radio-button value="month">本月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <el-row :gutter="16" class="chart-top-row">
            <el-col :span="6"><div ref="pieChartRef" class="chart-box"></div></el-col>
            <el-col :span="18"><div ref="myChartRef" class="chart-box"></div></el-col>
          </el-row>
          <el-row :gutter="16" class="chart-bottom-row">
            <el-col :span="24"><div ref="barChartRef" class="chart-box"></div></el-col>
          </el-row>
        </el-card>
      </el-col>

      <!-- ====== 右侧区域 ====== -->
      <el-col :span="6">
        <!-- 设备总览 -->
        <el-card class="side-card" shadow="never">
          <template #header><h3 class="card-title">设备总览</h3></template>
          <div ref="radarChartRef" class="radar-box"></div>
        </el-card>

        <!-- 营收统计表 -->
        <el-card class="side-card" shadow="never">
          <template #header>
            <div class="side-header">
              <h3 class="card-title">营收排行</h3>
              <el-tag size="small" type="primary">本月</el-tag>
            </div>
          </template>
          <div v-for="item in revenueData" :key="item.rank" class="rev-row">
            <span :class="['rev-rank', 'rank-' + item.rank]">{{ item.rank }}</span>
            <span class="rev-city">{{ item.city }}</span>
            <span class="rev-amount">{{ (item.amount / 10000).toFixed(1) }}<small>w</small></span>
            <span :class="item.changeType === 'up' ? 'rev-up' : 'rev-down'">
              <el-icon><CaretTop v-if="item.changeType === 'up'" /><CaretBottom v-else /></el-icon>{{ item.change }}%
            </span>
          </div>
        </el-card>

        <!-- 待办摘要 -->
        <el-card class="side-card" shadow="never">
          <template #header>
            <div class="side-header">
              <h3 class="card-title">待办事项</h3>
              <el-tag size="small" type="warning">{{ todoList.filter((t: any) => !t.done).length }} 项待处理</el-tag>
            </div>
          </template>
          <div class="todo-mini-list">
            <div v-for="item in todoList.filter((t: any) => !t.done).slice(0, 4)" :key="item.id" class="todo-mini-item" @click="openFunctionDialog('remain')">
              <span :class="['todo-prio', item.priority === '高' ? 'high' : item.priority === '中' ? 'mid' : 'low']"></span>
              <span class="todo-mini-text">{{ item.title }}</span>
            </div>
            <div v-if="todoList.filter((t: any) => !t.done).length === 0" class="todo-mini-empty">暂无待办事项 ✓</div>
          </div>
        </el-card>

        <!-- 故障报警 -->
        <el-card class="side-card" shadow="never">
          <template #header>
            <div class="side-header">
              <h3 class="card-title">故障报警</h3>
              <el-badge :value="alarmData.length" type="danger" />
            </div>
          </template>
          <div class="alarm-list">
            <div v-for="(alarm, index) in alarmData" :key="index" :class="['alarm-item', alarm.type]">
              <div class="alarm-left">
                <span :class="['alarm-dot', alarm.type]"></span>
              </div>
              <div class="alarm-right">
                <span class="alarm-title">{{ alarm.title }}</span>
                <span class="alarm-date">{{ alarm.date }}</span>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>

  <!-- 常用功能弹窗（保持不变） -->
  <el-dialog v-model="functionDialog" :title="functionConfig[activeFunction]?.title || '详情'" width="750px" :close-on-click-modal="false" destroy-on-close>
    <template v-if="activeFunction === 'repair'">
      <el-table :data="repairOrders" border stripe max-height="420">
        <el-table-column prop="id" label="工单号" width="140" />
        <el-table-column prop="device" label="设备" min-width="160" show-overflow-tooltip />
        <el-table-column prop="station" label="站点" width="160" show-overflow-tooltip />
        <el-table-column prop="fault" label="故障类型" width="120" />
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="scope"><el-tag :type="repairStatusColor[scope.row.status] || 'info'" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="worker" label="负责人" width="80" />
        <el-table-column prop="time" label="报修时间" width="160" />
      </el-table>
    </template>
    <template v-if="activeFunction === 'daily'">
      <el-descriptions :column="3" border class="mb20">
        <el-descriptions-item label="日期">{{ dailyReport.date }}</el-descriptions-item>
        <el-descriptions-item label="总充电量">{{ dailyReport.totalCharge }}</el-descriptions-item>
        <el-descriptions-item label="订单数">{{ dailyReport.orderCount }} 单</el-descriptions-item>
        <el-descriptions-item label="日营收">{{ dailyReport.revenue }}</el-descriptions-item>
        <el-descriptions-item label="新增用户">{{ dailyReport.newUsers }} 人</el-descriptions-item>
        <el-descriptions-item label="报警数">{{ dailyReport.alarms }} 条</el-descriptions-item>
      </el-descriptions>
      <el-divider content-position="left">今日要闻</el-divider>
      <el-timeline>
        <el-timeline-item v-for="(h, i) in dailyReport.highlights" :key="i" placement="top"><el-card shadow="hover">{{ h }}</el-card></el-timeline-item>
      </el-timeline>
    </template>
    <template v-if="activeFunction === 'progress'">
      <el-table :data="taskList" border stripe>
        <el-table-column prop="title" label="任务名称" min-width="220" show-overflow-tooltip />
        <el-table-column label="进度" width="200">
          <template #default="scope"><el-progress :percentage="scope.row.progress" :status="scope.row.progress === 100 ? 'success' : ''" :stroke-width="16" :text-inside="true" /></template>
        </el-table-column>
        <el-table-column prop="assignee" label="负责人" width="90" />
        <el-table-column prop="deadline" label="截止日期" width="120" />
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="scope"><el-tag :type="scope.row.status === '已完成' ? 'success' : 'warning'" size="small">{{ scope.row.status }}</el-tag></template>
        </el-table-column>
      </el-table>
    </template>
    <template v-if="activeFunction === 'total'">
      <el-row :gutter="30" align="middle">
        <el-col :span="12"><div ref="revenuePieRef" style="width:100%;height:360px"></div></el-col>
        <el-col :span="12">
          <el-table :data="revenueBreakdown" :show-header="false" class="breakdown-table">
            <el-table-column width="14"><template #default="scope"><span class="color-dot" :style="{ background: scope.row.color }"></span></template></el-table-column>
            <el-table-column prop="name" label="类别" />
            <el-table-column prop="value" label="占比" align="right"><template #default="scope">{{ scope.row.value }}%</template></el-table-column>
            <el-table-column width="120"><template #default="scope"><el-progress :percentage="scope.row.value" :color="scope.row.color" :stroke-width="8" :show-text="false" /></template></el-table-column>
          </el-table>
        </el-col>
      </el-row>
    </template>
    <template v-if="activeFunction === 'money'">
      <div ref="monthlyRevenueRef" style="width:100%;height:380px"></div>
    </template>
    <template v-if="activeFunction === 'remain'">
      <!-- 进度概览 -->
      <el-row :gutter="16" class="todo-stats-row">
        <el-col :span="8">
          <div class="todo-stat-card pending"><div class="todo-stat-num">{{ todoPendingCount }}</div><div class="todo-stat-label">待处理</div></div>
        </el-col>
        <el-col :span="8">
          <div class="todo-stat-card done"><div class="todo-stat-num">{{ todoDoneCount }}</div><div class="todo-stat-label">已完成</div></div>
        </el-col>
        <el-col :span="8">
          <div class="todo-stat-card total"><div class="todo-stat-num">{{ todoTotalCount }}</div><div class="todo-stat-label">总计</div></div>
        </el-col>
      </el-row>
      <el-progress :percentage="todoPercent" :stroke-width="8" :text-inside="false" class="todo-progress" />

      <!-- 操作栏 -->
      <div class="todo-toolbar">
        <el-radio-group v-model="todoFilter" size="small" @change="todoFilterChange">
          <el-radio-button value="all">全部 ({{ todoTotalCount }})</el-radio-button>
          <el-radio-button value="pending">待办 ({{ todoPendingCount }})</el-radio-button>
          <el-radio-button value="done">已完成 ({{ todoDoneCount }})</el-radio-button>
        </el-radio-group>
        <el-button type="primary" size="small" @click="todoShowAdd = !todoShowAdd">
          <el-icon><Plus /></el-icon>{{ todoShowAdd ? '收起' : '新建' }}
        </el-button>
      </div>

      <!-- 新增表单 -->
      <div v-if="todoShowAdd" class="todo-add-form">
        <el-input v-model="todoNewForm.title" placeholder="输入待办事项..." @keyup.enter="addTodo" class="mb10" />
        <el-row :gutter="8">
          <el-col :span="8">
            <el-select v-model="todoNewForm.priority" placeholder="优先级" size="small" style="width:100%">
              <el-option label="高" value="高" /><el-option label="中" value="中" /><el-option label="低" value="低" />
            </el-select>
          </el-col>
          <el-col :span="8">
            <el-input v-model="todoNewForm.source" placeholder="来源（选填）" size="small" @keyup.enter="addTodo" />
          </el-col>
          <el-col :span="8">
            <el-button type="primary" size="small" @click="addTodo" style="width:100%">添加</el-button>
          </el-col>
        </el-row>
      </div>

      <!-- 列表 -->
      <el-table :data="filteredTodoList" border stripe class="mt12" max-height="340">
        <el-table-column width="44" align="center">
          <template #default="scope">
            <el-checkbox v-model="scope.row.done" @change="toggleTodo(scope.row)" />
          </template>
        </el-table-column>
        <el-table-column label="事项" min-width="260" show-overflow-tooltip>
          <template #default="scope">
            <div class="todo-row">
              <span :class="{ 'todo-done-text': scope.row.done }">{{ scope.row.title }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="75" align="center">
          <template #default="scope"><el-tag :type="getPriorityColor(scope.row.priority)" size="small" effect="dark">{{ scope.row.priority }}</el-tag></template>
        </el-table-column>
        <el-table-column prop="source" label="来源" width="90" />
        <el-table-column prop="time" label="时间" width="150" />
        <el-table-column width="50" align="center">
          <template #default="scope">
            <el-button size="small" type="danger" text @click="deleteTodo(scope.row)"><el-icon><Delete /></el-icon></el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="filteredTodoList.length === 0" description="暂无数据" :image-size="60" />
    </template>
    <template #footer><el-button @click="functionDialog = false">关闭</el-button></template>
  </el-dialog>
</template>

<style scoped>
.dashboard {
  padding: 0;
  min-height: 100%;
}

/* ===== KPI 概览卡片 ===== */
.kpi-row { margin-bottom: 12px; }
.kpi-card {
  display: flex; align-items: center; gap: 12px;
  padding: 14px 16px; border-radius: 10px; background: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  transition: transform 0.2s;
}
.kpi-card:hover { transform: translateY(-2px); }
.kpi-icon {
  width: 44px; height: 44px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center; color: #fff;
}
.kpi-charge .kpi-icon { background: linear-gradient(135deg, #667eea, #764ba2); }
.kpi-order .kpi-icon  { background: linear-gradient(135deg, #43e97b, #38f9d7); }
.kpi-revenue .kpi-icon { background: linear-gradient(135deg, #fa8231, #f7b731); }
.kpi-alarm .kpi-icon  { background: linear-gradient(135deg, #f093fb, #f5576c); }
.kpi-value { font-size: 24px; font-weight: 700; color: #303133; line-height: 1; }
.kpi-label { font-size: 13px; color: #909399; margin-top: 4px; }
.kpi-change { font-size: 12px; margin-top: 4px; display: flex; align-items: center; gap: 2px; font-weight: 600; }
.kpi-change.up { color: #67c23a; }
.kpi-change.down { color: #f56c6c; }

/* ===== 通用卡片 ===== */
.section-card { margin-bottom: 12px; border: none; box-shadow: 0 2px 8px rgba(0,0,0,0.06) !important; flex-shrink: 0; }
.side-card { margin-bottom: 12px; border: none; box-shadow: 0 2px 8px rgba(0,0,0,0.06) !important; }
.section-card > :deep(.el-card__header),
.side-card > :deep(.el-card__header) { padding: 10px 16px; }
.section-card > :deep(.el-card__body),
.side-card > :deep(.el-card__body) { padding: 12px 16px; }
.card-header { display: flex; align-items: center; gap: 10px; }
.card-header h3 { font-size: 15px; font-weight: 600; color: #303133; }
.header-sub { font-size: 12px; color: #909399; }
.card-title { font-size: 15px; font-weight: 600; color: #303133; }
.card-header-row { display: flex; justify-content: space-between; align-items: center; }
.side-header { display: flex; justify-content: space-between; align-items: center; }

/* ===== 设备卡片 ===== */
.device-card {
  display: flex; gap: 10px; padding: 10px 12px;
  background: #fafafa; border-radius: 8px; border: 1px solid #f0f0f0;
  transition: all 0.2s;
}
.device-card:hover { background: #f0f5ff; border-color: #d0dff5; }
.device-card-left { display: flex; flex-direction: column; align-items: center; gap: 4px; flex-shrink: 0; width: 64px; }
.device-card-left img { width: 42px; height: 42px; object-fit: contain; }
.device-rate { font-size: 12px; font-weight: 700; color: var(--primary-color); background: var(--primary-light); padding: 1px 8px; border-radius: 8px; }
.device-card-body { flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.device-card-body h4 { font-size: 12px; color: #909399; margin: 0; font-weight: 500; }
.device-count { font-size: 22px; font-weight: 700; color: #303133; margin: 0; }
.device-count span { font-size: 12px; font-weight: 400; color: #c0c4cc; }
.device-row { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #909399; }
.change-up { color: #67c23a; font-size: 12px; display: inline-flex; align-items: center; gap: 1px; font-weight: 600; }
.change-down { color: #f56c6c; font-size: 12px; display: inline-flex; align-items: center; gap: 1px; font-weight: 600; }

/* ===== 常用功能 ===== */
.function-row { padding: 0; }
.function-item { display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; padding: 10px 4px; border-radius: 8px; transition: all 0.2s; }
.function-item span { font-size: 12px; color: #606266; }
.function-item:hover { background: #f0f5ff; }
.function-item:hover span { color: var(--primary-color); }
.func-icon { width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
.func-icon img { width: 26px; height: 26px; object-fit: contain; }
.func-repair { background: #fef0f0; }
.func-daily  { background: #ecf5ff; }
.func-progress { background: #f0f9eb; }
.func-total { background: #fdf6ec; }
.func-money { background: #fef0f0; }
.func-remain { background: #f5f5f5; }

/* ===== 主列 flex 填充 ===== */
.main-col {
  display: flex;
  flex-direction: column;
}

/* ===== 图表 ===== */
.energy-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.energy-card > :deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding-bottom: 8px;
}
.chart-top-row { flex: 1; min-height: 0; }
.chart-bottom-row { flex: 1; min-height: 0; }
.chart-box { width: 100%; height: 100%; min-height: 320px; }
.radar-box { width: 100%; height: 300px; }

/* ===== 营收排行 ===== */
.rev-row { display: flex; align-items: center; padding: 7px 0; border-bottom: 1px solid #f5f5f5; gap: 8px; }
.rev-row:last-child { border-bottom: none; }
.rev-rank { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border-radius: 50%; font-size: 11px; font-weight: 700; color: #fff; flex-shrink: 0; }
.rank-1 { background: #67c23a; }
.rank-2 { background: #409eff; }
.rank-3 { background: #e6a23c; }
.rank-4, .rank-5, .rank-6, .rank-7, .rank-8 { background: #909399; }
.rev-city { flex: 1; font-size: 14px; color: #303133; }
.rev-amount { font-size: 14px; font-weight: 600; color: #303133; }
.rev-amount small { font-size: 11px; color: #909399; margin-left: 1px; }
.rev-up { font-size: 12px; color: #67c23a; display: inline-flex; align-items: center; gap: 2px; }
.rev-down { font-size: 12px; color: #f56c6c; display: inline-flex; align-items: center; gap: 2px; }

/* ===== 故障报警 ===== */
.alarm-list { padding: 0; }
.alarm-item { display: flex; gap: 8px; padding: 8px 0; border-bottom: 1px solid #f5f5f5; align-items: flex-start; }
.alarm-item:last-child { border-bottom: none; }
.alarm-left { flex-shrink: 0; padding-top: 4px; }
.alarm-dot { display: block; width: 8px; height: 8px; border-radius: 50%; }
.alarm-dot.error { background: #f56c6c; box-shadow: 0 0 0 3px rgba(245,108,108,0.2); }
.alarm-dot.warning { background: #e6a23c; box-shadow: 0 0 0 3px rgba(230,162,60,0.2); }
.alarm-right { flex: 1; min-width: 0; }
.alarm-right .alarm-title { display: block; font-size: 13px; color: #303133; line-height: 1.4; margin-bottom: 4px; }
.alarm-right .alarm-date { font-size: 11px; color: #c0c4cc; }

/* 待办摘要 */
.todo-mini-list { padding: 0; }
.todo-mini-item { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid #f5f5f5; cursor: pointer; transition: background 0.15s; }
.todo-mini-item:hover { background: #fafafa; }
.todo-mini-item:last-child { border-bottom: none; }
.todo-prio { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.todo-prio.high { background: #f56c6c; }
.todo-prio.mid { background: #e6a23c; }
.todo-prio.low { background: #909399; }
.todo-mini-text { font-size: 12px; color: #606266; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.todo-mini-empty { text-align: center; color: #67c23a; font-size: 13px; padding: 8px 0; }

/* ===== 弹窗通用 ===== */
.breakdown-table { width: 100%; }
.color-dot { display: inline-block; width: 12px; height: 12px; border-radius: 50%; }
/* ===== 代办事项弹窗 ===== */
.todo-stats-row { margin-bottom: 12px; }
.todo-stat-card { text-align: center; padding: 14px 0; border-radius: 8px; }
.todo-stat-card.pending { background: #fef0f0; }
.todo-stat-card.done    { background: #f0f9eb; }
.todo-stat-card.total   { background: #ecf5ff; }
.todo-stat-num { font-size: 26px; font-weight: 700; color: #303133; }
.todo-stat-label { font-size: 12px; color: #909399; margin-top: 2px; }
.todo-progress { margin-bottom: 14px; }
.todo-toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.todo-add-form { background: #fafafa; border-radius: 8px; padding: 14px; margin-bottom: 4px; }
.todo-row { display: flex; align-items: center; gap: 8px; }
.todo-done-text { color: #c0c4cc; text-decoration: line-through; }
.mt12 { margin-top: 12px; }
.mb10 { margin-bottom: 10px; }
</style>
