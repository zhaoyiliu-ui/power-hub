<script setup lang="ts">
import useAuthStore from "@/stores/auth.ts"
import { useRouter } from "vue-router"
import { onMounted, onUnmounted, ref } from "vue"
import { Search, Sunny, Moon } from '@element-plus/icons-vue'
const router = useRouter()
const userStore = useAuthStore()
const username = userStore.username

function handleCommand(command: string) {
  if (command === '/login') userStore.logout()
  router.push(command)
}

// Dark mode
const isDark = ref(false)
function toggleDark() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}
onMounted(() => { isDark.value = localStorage.getItem('theme') === 'dark'; if (isDark.value) document.documentElement.classList.add('dark') })

// Global search
const searchVisible = ref(false)
const searchText = ref('')
const searchRoutes = [
  { name: '数据看板', path: '/dashboard', icon: 'DataLine' },
  { name: '充电站监控', path: '/chargingstation/monitor', icon: 'VideoCamera' },
  { name: '营收统计', path: '/chargingstation/revenue', icon: 'DataAnalysis' },
  { name: '充电桩管理', path: '/chargingstation/fault', icon: 'Warning' },
  { name: '订单管理', path: '/operations/orders', icon: 'DocumentCopy' },
  { name: '订单详情', path: '/operations/detail', icon: 'Share' },
  { name: '计费管理', path: '/operations/total', icon: 'Money' },
  { name: '报警管理', path: '/alarm', icon: 'Phone' },
  { name: '会员卡管理', path: '/equipment', icon: 'Magnet' },
  { name: '招商管理', path: '/document', icon: 'Document' },
  { name: '系统设置', path: '/system', icon: 'Setting' },
  { name: '电子地图', path: '/map', icon: 'MapLocation' },
  { name: 'AI 助手', path: '/chat', icon: 'ChatDotRound' },
  { name: '个人中心', path: '/personal', icon: 'User' },
]
const filteredRoutes = ref([...searchRoutes])
function onSearchInput(val: string) {
  filteredRoutes.value = searchRoutes.filter(r => r.name.includes(val) || r.path.includes(val))
}
function goRoute(path: string) { searchVisible.value = false; router.push(path) }
function openSearch() { searchVisible.value = true; searchText.value = ''; filteredRoutes.value = [...searchRoutes] }

function onKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearch() }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="top-header">
    <el-badge is-dot class="item mr20"><el-icon><Bell /></el-icon></el-badge>
    <el-tooltip content="全局搜索 (Ctrl+K)" placement="bottom">
      <el-icon class="item mr20" @click="openSearch" style="cursor:pointer"><Search /></el-icon>
    </el-tooltip>
    <el-tooltip :content="isDark ? '切换浅色' : '切换深色'" placement="bottom">
      <el-icon class="item mr20" @click="toggleDark" style="cursor:pointer">
        <Sunny v-if="isDark" /><Moon v-else />
      </el-icon>
    </el-tooltip>
    <el-avatar src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
    <el-dropdown class="ml20" @command="handleCommand">
      <span class="el-dropdown-link">欢迎你，{{ username }}<el-icon class="el-icon--right"><arrow-down /></el-icon></span>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item command="/personal">个人中心</el-dropdown-item>
          <el-dropdown-item command="/login">退出登录</el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>
  </div>

  <!-- Global Search Dialog -->
  <el-dialog v-model="searchVisible" title="全局搜索" width="520px" :close-on-click-modal="true" class="search-dialog">
    <el-input v-model="searchText" placeholder="搜索页面..." size="large" :prefix-icon="Search" @input="onSearchInput" @keyup.enter="filteredRoutes.length && goRoute(filteredRoutes[0]!.path)" />
    <div class="search-results mt10">
      <div v-for="r in filteredRoutes" :key="r.path" class="search-item" @click="goRoute(r.path)">
        <el-icon><component :is="r.icon" /></el-icon>
        <span>{{ r.name }}</span>
        <span class="search-path">{{ r.path }}</span>
      </div>
      <el-empty v-if="filteredRoutes.length === 0" description="无匹配结果" :image-size="40" />
    </div>
  </el-dialog>
</template>

<style scoped>
.top-header { width: 100%; height: 60px; display: flex; justify-content: flex-end; align-items: center; flex-direction: row; gap: 16px; }
.top-header .item { font-size: 18px; color: var(--text-secondary); cursor: pointer; }
.top-header .item .el-badge__content { border: 2px solid #fff; }
.el-dropdown-link { cursor: pointer; color: var(--text-primary); display: flex; align-items: center; gap: 6px; font-weight: 500; }
.search-results { max-height: 340px; overflow-y: auto; }
.search-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px; cursor: pointer; transition: background 0.15s; }
.search-item:hover { background: var(--primary-light); }
.search-path { margin-left: auto; font-size: 12px; color: var(--text-placeholder); }
.mt10 { margin-top: 10px; }
</style>
