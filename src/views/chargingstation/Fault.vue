<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import flash from '@/assets/flash.png'
import free from '@/assets/free.png'
import ing from '@/assets/ing.png'
import outline from '@/assets/outline.png'
import { getChargerList, getChargerStations } from '@/api/charger'

const selectedStation = ref('')
const activeFilter = ref('全部')
const loading = ref(true)
const chargers = ref<any[]>([])
const stationOptions = ref<any[]>([])

const statusConfig: Record<string, { color: string; bgColor: string; img: string }> = {
  '空闲中': { color: '#67c23a', bgColor: '#f0f9eb', img: free },
  '充电中': { color: '#67c23a', bgColor: '#f0f9eb', img: ing },
  '排队中': { color: '#e6a23c', bgColor: '#fdf6ec', img: ing },
  '已预约': { color: '#409eff', bgColor: '#ecf5ff', img: flash },
  '故障/离线': { color: '#909399', bgColor: '#f5f5f5', img: outline },
}

onMounted(async () => {
  try {
    const [chargerRes, stationRes] = await Promise.all([getChargerList(), getChargerStations()])
    chargers.value = chargerRes.data
    stationOptions.value = [{ label: '全部站点', value: '' }, ...stationRes.data]
  } finally {
    loading.value = false
  }
})

const statusKeys = ['全部', '空闲中', '充电中', '连接中', '排队中', '已预约', '故障/离线']

const filteredChargers = computed(() => {
  let list = chargers.value
  if (selectedStation.value) list = list.filter((c: any) => c.stationId === selectedStation.value)
  if (activeFilter.value !== '全部') list = list.filter((c: any) => c.status === activeFilter.value)
  return list
})

const filters = computed(() => statusKeys.map(key => {
  const count = key === '全部' ? chargers.value.length : chargers.value.filter((c: any) => c.status === key).length
  return { label: `${key}(${count})`, value: key }
}))

const getStatusConfig = (status: string) => statusConfig[status] ?? statusConfig['空闲中']
const handleFilter = (value: string) => { activeFilter.value = value }

// ---- 弹窗 ----
const dialogType = ref('') // 'alarm' | 'maintenance' | 'usage'
const dialogVisible = ref(false)
const currentCharger = ref<any>(null)

function openDialog(type: string, charger: any) {
  dialogType.value = type
  currentCharger.value = charger
  dialogVisible.value = true
}

// 告警记录（按桩 ID 模拟）
const getAlarmRecords = (charger: any) => {
  if (charger.status === '故障/离线') {
    return [
      { time: '2026-05-29 10:15', level: '严重', content: '设备离线，通信中断超过30分钟', handler: '系统' },
      { time: '2026-05-29 09:48', level: '重要', content: '输出功率异常波动，自动降功率运行', handler: '系统' },
      { time: '2026-05-28 16:20', level: '一般', content: '温度传感器读数偏高 62°C', handler: '系统' },
    ]
  }
  if (charger.status === '充电中') {
    return [
      { time: '2026-05-29 12:02', level: '一般', content: '充电电流小幅波动，已自动调整', handler: '系统' },
    ]
  }
  return []
}

// 维保记录
const getMaintenanceRecords = (_charger: any) => {
  return [
    { id: 1, date: '2026-05-20', type: '季度保养', content: '更换散热风扇、清洁内部灰尘、紧固接线端子', worker: '张工', cost: 350, result: '正常' },
    { id: 2, date: '2026-04-15', type: '故障维修', content: '更换A相电流传感器，校准计量模块', worker: '刘工', cost: 1200, result: '正常' },
    { id: 3, date: '2026-02-10', type: '季度保养', content: '检查绝缘电阻、测试漏电保护器动作时间', worker: '张工', cost: 280, result: '正常' },
    { id: 4, date: '2025-11-05', type: '年度大修', content: '更换充电枪线缆、升级控制板固件、更换防尘网', worker: '外部厂商', cost: 3500, result: '正常' },
    { id: 5, date: '2025-08-22', type: '故障维修', content: '更换显示屏模块、修复通讯板接口松动', worker: '王工', cost: 800, result: '正常' },
  ]
}

// 使用记录
const getUsageRecords = (_charger: any) => {
  return [
    { id: 1, time: '2026-05-29 14:30 - 15:45', user: '138****6789', plate: '京A·12345', power: 21.5, amount: 25.8, payment: '支付宝' },
    { id: 2, time: '2026-05-29 12:10 - 13:20', user: '186****5692', plate: '沪B·67890', power: 18.2, amount: 21.84, payment: '微信' },
    { id: 3, time: '2026-05-29 09:00 - 10:15', user: '139****1234', plate: '粤C·34567', power: 25.8, amount: 30.96, payment: '储值卡' },
    { id: 4, time: '2026-05-28 16:30 - 17:40', user: '158****4567', plate: '苏D·89012', power: 15.6, amount: 18.72, payment: '支付宝' },
    { id: 5, time: '2026-05-28 08:00 - 09:10', user: '177****8901', plate: '浙E·56789', power: 22.0, amount: 26.40, payment: '微信' },
    { id: 6, time: '2026-05-27 18:20 - 19:30', user: '133****5678', plate: '鲁F·23456', power: 19.3, amount: 23.16, payment: '支付宝' },
  ]
}

const dialogTitle = computed(() => {
  const map: Record<string, string> = { alarm: '告警记录', maintenance: '维保记录', usage: '使用记录' }
  return map[dialogType.value] || '详情'
})
</script>

<template>
  <div class="fault-container" v-loading="loading">
    <el-card class="search-card" shadow="always">
      <el-row :gutter="20" align="middle">
        <el-col :span="4">
          <el-select v-model="selectedStation" placeholder="选择站点" clearable>
            <el-option v-for="s in stationOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-col>
      </el-row>
    </el-card>
    <el-card class="filter-card" shadow="always">
      <el-row :gutter="10">
        <el-col v-for="filter in filters" :key="filter.value" :span="3">
          <el-button :type="activeFilter === filter.value ? 'primary' : 'default'" @click="handleFilter(filter.value)" class="filter-btn">{{ filter.label }}</el-button>
        </el-col>
      </el-row>
    </el-card>
    <el-card shadow="always">
      <el-empty v-if="filteredChargers.length === 0" description="暂无匹配的充电设备" />
      <el-row v-else :gutter="20">
        <el-col v-for="charger in filteredChargers" :key="charger.id" :xs="24" :sm="12" :md="8" :lg="6">
          <div class="charger-card">
            <div class="charger-header">
              <span class="status-tag" :style="{ color: getStatusConfig(charger.status)?.color, backgroundColor: getStatusConfig(charger.status)?.bgColor }">{{ charger.status }}</span>
              <span class="charger-id">{{ charger.id }}</span>
            </div>
            <div class="charger-content">
              <div class="charger-image">
                <img :src="getStatusConfig(charger.status)?.img || free" :alt="charger.status" />
                <span v-if="charger.progress > 0" class="progress-text">{{ charger.progress }}%</span>
              </div>
              <div class="charger-info">
                <p><span class="label">电压:</span> {{ charger.voltage }}</p>
                <p><span class="label">电流:</span> {{ charger.current }}</p>
                <p><span class="label">功率:</span> {{ charger.power }}</p>
                <p><span class="label">温度:</span> {{ charger.temperature }}</p>
              </div>
            </div>
            <div class="charger-footer">
              <el-button size="small" plain @click="openDialog('alarm', charger)">
                告警
                <el-badge v-if="getAlarmRecords(charger).length" :value="getAlarmRecords(charger).length" type="danger" class="ml4" />
              </el-button>
              <el-button size="small" plain @click="openDialog('maintenance', charger)">维保记录</el-button>
              <el-button size="small" type="primary" @click="openDialog('usage', charger)">使用记录</el-button>
            </div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 详情弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="680px" :close-on-click-modal="false">
      <template v-if="currentCharger">
        <el-descriptions :column="3" border size="small" class="mb16">
          <el-descriptions-item label="设备编号">{{ currentCharger.id }}</el-descriptions-item>
          <el-descriptions-item label="当前状态">
            <el-tag :type="currentCharger.status === '故障/离线' ? 'danger' : currentCharger.status === '充电中' ? 'primary' : 'success'" size="small">{{ currentCharger.status }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="温度">{{ currentCharger.temperature }}</el-descriptions-item>
        </el-descriptions>

        <!-- 告警记录 -->
        <template v-if="dialogType === 'alarm'">
          <el-empty v-if="getAlarmRecords(currentCharger).length === 0" description="当前设备无告警记录" :image-size="80" />
          <el-timeline v-else>
            <el-timeline-item
              v-for="(item, idx) in getAlarmRecords(currentCharger)"
              :key="idx"
              :timestamp="item.time"
              placement="top"
              :color="item.level === '严重' ? '#f56c6c' : item.level === '重要' ? '#e6a23c' : '#409eff'"
            >
              <el-card shadow="hover">
                <div class="alarm-card-row">
                  <el-tag :type="item.level === '严重' ? 'danger' : item.level === '重要' ? 'warning' : 'info'" size="small">{{ item.level }}</el-tag>
                  <span class="alarm-card-text">{{ item.content }}</span>
                </div>
                <div class="alarm-card-meta">触发方：{{ item.handler }}</div>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </template>

        <!-- 维保记录 -->
        <template v-if="dialogType === 'maintenance'">
          <el-table :data="getMaintenanceRecords(currentCharger)" border stripe max-height="380">
            <el-table-column prop="date" label="日期" width="110" />
            <el-table-column prop="type" label="类型" width="100" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.type === '故障维修' ? 'danger' : scope.row.type === '年度大修' ? 'warning' : 'primary'" size="small">{{ scope.row.type }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="content" label="维护内容" min-width="200" show-overflow-tooltip />
            <el-table-column prop="worker" label="负责人" width="90" />
            <el-table-column prop="cost" label="费用(元)" width="90" align="right">
              <template #default="scope">¥{{ scope.row.cost }}</template>
            </el-table-column>
            <el-table-column prop="result" label="结果" width="70" align="center">
              <template #default="scope"><el-tag type="success" size="small">{{ scope.row.result }}</el-tag></template>
            </el-table-column>
          </el-table>
        </template>

        <!-- 使用记录 -->
        <template v-if="dialogType === 'usage'">
          <el-table :data="getUsageRecords(currentCharger)" border stripe max-height="380">
            <el-table-column prop="time" label="充电时段" width="170" show-overflow-tooltip />
            <el-table-column prop="user" label="用户" width="120" />
            <el-table-column prop="plate" label="车牌号" width="110" />
            <el-table-column prop="power" label="充电量(kWh)" width="110" align="right" />
            <el-table-column label="金额(元)" width="90" align="right">
              <template #default="scope">¥{{ scope.row.amount }}</template>
            </el-table-column>
            <el-table-column prop="payment" label="支付方式" width="90" align="center">
              <template #default="scope">
                <el-tag :type="scope.row.payment === '支付宝' ? 'primary' : scope.row.payment === '微信' ? 'success' : 'warning'" size="small">{{ scope.row.payment }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </template>
      </template>
      <template #footer><el-button @click="dialogVisible = false">关闭</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.fault-container { padding: 20px; }
.search-card { margin-bottom: 15px; }
.filter-card { margin-bottom: 15px; }
.filter-btn { width: 100%; }
.charger-card { background: #fafafa; border-radius: 8px; padding: 15px; margin-bottom: 20px; height: 100%; display: flex; flex-direction: column; }
.charger-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
.status-tag { font-size: 12px; padding: 4px 10px; border-radius: 4px; }
.charger-id { font-size: 14px; font-weight: 600; color: #303133; }
.charger-content { display: flex; align-items: center; gap: 15px; flex: 1; }
.charger-image { position: relative; width: 80px; height: 80px; display: flex; align-items: center; justify-content: center; }
.charger-image img { width: 100%; height: 100%; object-fit: contain; }
.progress-text { position: absolute; bottom: -5px; left: 50%; transform: translateX(-50%); font-size: 12px; font-weight: 600; color: #67c23a; background: #fff; padding: 2px 8px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
.charger-info { flex: 1; }
.charger-info p { margin: 5px 0; font-size: 12px; color: #606266; }
.charger-info .label { color: #909399; margin-right: 5px; }
.charger-footer { display: flex; gap: 8px; margin-top: 15px; padding-top: 15px; border-top: 1px solid #ebeef5; }
.charger-footer .el-button { flex: 1; font-size: 12px; padding: 4px 6px; }

/* 弹窗公用 */
.mb16 { margin-bottom: 16px; }
.ml4 { margin-left: 4px; }

/* 告警时间线 */
.alarm-card-row { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.alarm-card-text { font-size: 14px; color: #303133; line-height: 1.5; }
.alarm-card-meta { font-size: 12px; color: #c0c4cc; padding-left: 52px; }
</style>
