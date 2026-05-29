<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import chinaGeo from '@/assets/china.json'

const cityCoords: Record<string, [number, number]> = {
  '北京': [116.46, 39.92], '天津': [117.20, 39.13], '石家庄': [114.48, 38.03],
  '太原': [112.53, 37.87], '呼和浩特': [111.65, 40.82], '沈阳': [123.38, 41.80],
  '长春': [125.35, 43.88], '哈尔滨': [126.63, 45.75], '济南': [117.00, 36.65],
  '青岛': [120.33, 36.07], '南京': [118.78, 32.04], '上海': [121.48, 31.22],
  '杭州': [120.19, 30.26], '合肥': [117.27, 31.86], '武汉': [114.31, 30.52],
  '长沙': [112.97, 28.23], '广州': [113.23, 23.16], '深圳': [114.07, 22.62],
  '南宁': [108.33, 22.84], '成都': [104.06, 30.67], '重庆': [106.54, 29.59],
  '贵阳': [106.71, 26.57], '昆明': [102.73, 25.04], '西安': [108.95, 34.27],
  '兰州': [103.73, 36.03], '西宁': [101.74, 36.56], '银川': [106.27, 38.47],
  '福州': [119.30, 26.08], '厦门': [118.10, 24.46], '南昌': [115.89, 28.68],
  '郑州': [113.65, 34.76], '海口': [110.35, 20.02], '乌鲁木齐': [87.68, 43.77],
  '拉萨': [91.11, 29.97],
}

interface Station { id: number; name: string; value: number }

const stations = ref<Station[]>([
  { id: 1, name: '北京', value: 4 }, { id: 2, name: '天津', value: 1 }, { id: 3, name: '石家庄', value: 1 },
  { id: 4, name: '太原', value: 1 }, { id: 5, name: '呼和浩特', value: 1 }, { id: 6, name: '沈阳', value: 1 },
  { id: 7, name: '长春', value: 1 }, { id: 8, name: '哈尔滨', value: 1 }, { id: 9, name: '济南', value: 1 },
  { id: 10, name: '青岛', value: 1 }, { id: 11, name: '南京', value: 1 }, { id: 12, name: '上海', value: 3 },
  { id: 13, name: '杭州', value: 1 }, { id: 14, name: '合肥', value: 1 }, { id: 15, name: '武汉', value: 1 },
  { id: 16, name: '长沙', value: 1 }, { id: 17, name: '广州', value: 2 }, { id: 18, name: '深圳', value: 2 },
  { id: 19, name: '南宁', value: 1 }, { id: 20, name: '成都', value: 2 }, { id: 21, name: '重庆', value: 1 },
  { id: 22, name: '贵阳', value: 1 }, { id: 23, name: '昆明', value: 1 }, { id: 24, name: '西安', value: 1 },
  { id: 25, name: '兰州', value: 1 }, { id: 26, name: '西宁', value: 1 }, { id: 27, name: '银川', value: 1 },
  { id: 28, name: '福州', value: 1 }, { id: 29, name: '厦门', value: 1 }, { id: 30, name: '南昌', value: 1 },
  { id: 31, name: '郑州', value: 1 }, { id: 32, name: '海口', value: 1 }, { id: 33, name: '乌鲁木齐', value: 1 },
  { id: 34, name: '拉萨', value: 1 },
])

let nextId = 35

const stats = computed(() => {
  const total = stations.value.reduce((sum, s) => sum + s.value, 0)
  const maxStation = stations.value.reduce((max, s) => s.value > max.value ? s : max, stations.value[0]!)
  const provinces = stations.value.length
  const uncovered = Object.keys(cityCoords).filter(c => !stations.value.some(s => s.name === c)).length
  return { total, maxStation, provinces, uncovered }
})

const formData = ref({ stationName: '' })

const handleCreate = () => {
  const name = formData.value.stationName.trim()
  if (!name) { ElMessage.warning('请输入城市名称'); return }
  if (!cityCoords[name]) { ElMessage.warning('请输入有效的城市名称'); return }
  if (stations.value.some(s => s.name === name)) {
    stations.value.find(s => s.name === name)!.value++
    ElMessage.success(`已为「${name}」增加一个站点`)
  } else {
    stations.value.push({ id: nextId++, name, value: 1 })
    ElMessage.success(`已添加「${name}」`)
  }
  formData.value.stationName = ''
  updateChart()
}

const handleDelete = (station: Station) => {
  ElMessageBox.confirm(`确定删除「${station.name}」的全部站点记录吗？`, '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(() => { stations.value = stations.value.filter(s => s.id !== station.id); ElMessage.success('已删除'); updateChart() }).catch(() => {})
}

const availableCities = computed(() => Object.keys(cityCoords).filter(c => !stations.value.some(s => s.name === c)))

const chartRef = ref<HTMLElement>()
let chartInstance: echarts.ECharts | null = null

const mapData = computed(() => stations.value.map(s => ({ name: s.name, value: cityCoords[s.name] ? [...(cityCoords[s.name] as [number, number]), s.value] : [0, 0, s.value] })))

const getOption = (): echarts.EChartsOption => ({
  visualMap: { show: false, min: 1, max: 5, inRange: { color: ['#91cc75', '#fac858', '#ee6666'] } },
  tooltip: {
    trigger: 'item', backgroundColor: '#fff', borderColor: '#e4e7ed', textStyle: { color: '#303133', fontSize: 13 },
    formatter: (p: any) => p.seriesType === 'effectScatter' ? `<b>${p.name}</b><br/>充电站数量：<b>${p.value[2]}</b>个` : p.name,
  },
  geo: {
    map: 'china', roam: true, zoom: 1.25, center: [105, 36], scaleLimit: { min: 1, max: 5 },
    label: { show: false }, emphasis: { label: { show: true, fontSize: 11, color: '#303133' }, itemStyle: { areaColor: '#bfdbfe' } },
    itemStyle: { areaColor: '#f0f4ff', borderColor: '#c8d6e5', borderWidth: 1, shadowColor: 'rgba(0,0,0,0.06)', shadowBlur: 8 },
  },
  series: [{
    type: 'effectScatter', coordinateSystem: 'geo', data: mapData.value,
    symbolSize: (val: any) => Math.min(Math.max(val[2] * 10, 12), 40),
    showEffectOn: 'render', rippleEffect: { brushType: 'stroke', scale: 3.5, period: 4.5 },
    itemStyle: { color: '#ff6b35', shadowBlur: 12, shadowColor: 'rgba(255,107,53,0.4)' },
    label: { show: true, position: 'right', formatter: '{b}', fontSize: 10, color: '#555' },
    emphasis: { scale: 2.2, itemStyle: { color: '#e74c3c' } },
  }],
})

const updateChart = () => { chartInstance?.setOption(getOption()) }

const initChart = () => {
  if (!chartRef.value) return
  echarts.registerMap('china', chinaGeo as any)
  chartInstance = echarts.init(chartRef.value)
  chartInstance.setOption(getOption())
  chartInstance.on('click', (params: any) => {
    if (params.seriesType === 'effectScatter') {
      const st = stations.value.find(s => s.name === params.name)
      if (st) {
        ElMessageBox.confirm(`${params.name} — ${st.value}个充电站<br/>点击确定删除此站点`, '站点详情', { confirmButtonText: '删除', cancelButtonText: '关闭', type: 'warning', dangerouslyUseHTMLString: true })
          .then(() => handleDelete(st)).catch(() => {})
      }
    }
  })
  window.addEventListener('resize', () => chartInstance?.resize())
}

onMounted(() => initChart())
onUnmounted(() => { window.removeEventListener('resize', () => chartInstance?.resize()); chartInstance?.dispose() })
</script>

<template>
  <div class="map-container">
    <el-row :gutter="20">
      <el-col :span="18">
        <el-card shadow="always" class="map-card">
          <template #header><h3 class="section-title">充电站分布图</h3></template>
          <div ref="chartRef" class="chart-box"></div>
          <p class="chart-hint">滚轮缩放 · 拖拽移动 · 点击标记查看详情</p>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="always" class="side-card">
          <template #header><h3 class="section-title">统计概览</h3></template>
          <div class="stats-grid">
            <div class="stats-cell"><span class="stats-num primary">{{ stats.total }}</span><span class="stats-label">充电站总数</span></div>
            <div class="stats-cell"><span class="stats-num success">{{ stats.provinces }}</span><span class="stats-label">覆盖城市</span></div>
            <div class="stats-cell"><span class="stats-num warning">{{ stats.uncovered }}</span><span class="stats-label">未覆盖城市</span></div>
            <div class="stats-cell"><span class="stats-num danger">{{ stats.maxStation?.value }}</span><span class="stats-label">最多站点({{ stats.maxStation?.name }})</span></div>
          </div>
        </el-card>
        <el-card shadow="always" class="side-card">
          <template #header><h3 class="section-title">新增站点</h3></template>
          <div class="add-row"><el-input v-model="formData.stationName" placeholder="输入城市名" @keyup.enter="handleCreate" /><el-button type="primary" @click="handleCreate" class="ml10">添加</el-button></div>
          <div v-if="availableCities.length > 0" class="city-area">
            <span class="city-label">快捷添加：</span>
            <span class="city-tags">
              <el-tag v-for="city in availableCities.slice(0, 12)" :key="city" size="small" class="city-tag" @click="formData.stationName = city; handleCreate()">{{ city }}</el-tag>
              <el-tag v-if="availableCities.length > 12" size="small" type="info" class="city-tag">+{{ availableCities.length - 12 }}个</el-tag>
            </span>
          </div>
        </el-card>
        <el-card shadow="always" class="side-card">
          <template #header><h3 class="section-title">站点列表<span class="header-count">{{ stations.length }}个城市</span></h3></template>
          <div class="station-table-wrap">
            <div v-for="s in stations" :key="s.id" class="station-row"><span class="station-name">{{ s.name }}</span><el-tag size="small" type="primary">{{ s.value }}个</el-tag><el-button size="small" type="danger" link @click="handleDelete(s)" class="ml10">删除</el-button></div>
            <el-empty v-if="stations.length === 0" description="暂无站点" :image-size="60" />
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.map-container { padding: 20px; }
.map-card { padding: 0; }
.section-title { font-size: 16px; font-weight: 600; color: #303133; }
.chart-box { width: 100%; height: 620px; }
.chart-hint { text-align: center; font-size: 12px; color: #c0c4cc; margin-top: 6px; }
.side-card { margin-bottom: 20px; }
.stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.stats-cell { text-align: center; padding: 12px 8px; background: #fafafa; border-radius: 8px; }
.stats-num { display: block; font-size: 24px; font-weight: 700; line-height: 1.2; }
.stats-num.primary { color: #409eff; }
.stats-num.success { color: #67c23a; }
.stats-num.warning { color: #e6a23c; }
.stats-num.danger { color: #f56c6c; }
.stats-label { display: block; font-size: 11px; color: #909399; margin-top: 4px; }
.add-row { display: flex; align-items: center; }
.ml10 { margin-left: 10px; }
.city-area { margin-top: 14px; padding-top: 14px; border-top: 1px solid #ebeef5; }
.city-label { font-size: 12px; color: #909399; display: block; margin-bottom: 8px; }
.city-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.city-tag { cursor: pointer; }
.city-tag:hover { opacity: 0.8; }
.header-count { font-size: 12px; font-weight: 400; color: #909399; margin-left: 8px; }
.station-table-wrap { max-height: 320px; overflow-y: auto; }
.station-row { display: flex; align-items: center; padding: 8px 0; border-bottom: 1px solid #f5f5f5; }
.station-row:last-child { border-bottom: none; }
.station-name { flex: 1; font-size: 13px; color: #303133; }
</style>
