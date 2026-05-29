<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTabsStore } from "@/stores/tabs.ts"
import { storeToRefs } from "pinia"
import { useRouter, useRoute } from "vue-router"
import useAuthStore from "@/stores/auth.ts"

const tabsStore = useTabsStore()
const { tabs, currentTab } = storeToRefs(tabsStore)
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

function findTabByUrl(arr: any, url: string) {
  for (const arrElement of arr) {
    if (arrElement.url === url) return arrElement
    if (arrElement.children?.length > 0) {
      const result: any = findTabByUrl(arrElement.children, url)
      if (result) return result
    }
  }
  return null
}

const { menu } = storeToRefs(authStore)
const { name, url, icon } = findTabByUrl(menu.value, route.path)
tabsStore.addTab({ name, url, icon })
tabsStore.setCurrentTab(name, url)

function handleTabClick(tab: any) {
  router.push(tab.props.name)
  tabsStore.setCurrentTab(tab.props.label, tab.props.name)
}
function handleTabRemove(url: any) {
  tabsStore.removeTab(url)
  router.push(currentTab.value.url)
}

// ===== 右键菜单 =====
const contextTab = ref<any>(null)
const contextVisible = ref(false)
const contextPos = ref({ x: 0, y: 0 })

function onContextMenu(e: MouseEvent, tab: any) {
  e.preventDefault()
  contextTab.value = tab
  contextPos.value = { x: e.clientX, y: e.clientY }
  contextVisible.value = true
}

function closeMenu() { contextVisible.value = false }

function closeCurrent() {
  if (contextTab.value) { handleTabRemove(contextTab.value.name); closeMenu() }
}
function closeOthers() {
  const keep = contextTab.value
  if (keep) {
    const urls = tabs.value.filter(t => t.url !== keep.url).map(t => t.url)
    urls.forEach(u => tabsStore.removeTab(u))
    router.push(keep.url)
    tabsStore.setCurrentTab(keep.label, keep.url)
  }
  closeMenu()
}
function closeAll() {
  const urls = [...tabs.value.map(t => t.url)]
  urls.forEach(u => tabsStore.removeTab(u))
  closeMenu()
}
function refreshTab() {
  if (contextTab.value) {
    const target = contextTab.value.name
    router.replace({ path: '/redirect', query: { to: target } })
    setTimeout(() => router.replace(target), 50)
  }
  closeMenu()
}

// ===== 面包屑 =====
const breadcrumbs = computed(() => {
  const path = route.path
  const parts = path.split('/').filter(Boolean)
  const crumbs: { name: string; path: string }[] = [{ name: '首页', path: '/dashboard' }]
  const map: Record<string, string> = {
    chargingstation: '充电站管理', monitor: '充电站监控', revenue: '营收统计', fault: '充电桩管理',
    operations: '运营管理', orders: '订单管理', detail: '订单详情', total: '计费管理',
    alarm: '报警管理', equipment: '会员卡管理', document: '招商管理',
    system: '系统设置', personal: '个人中心', map: '电子地图', chat: 'AI 助手', dashboard: '数据看板',
  }
  let acc = ''
  for (const p of parts) {
    acc += '/' + p
    crumbs.push({ name: map[p] || p, path: acc })
  }
  return crumbs
})

function goBreadcrumb(path: string) { router.push(path) }
</script>

<template>
  <div class="tabs-shell" @click="closeMenu">
    <!-- 面包屑 -->
    <div class="breadcrumb-bar">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item v-for="(b, i) in breadcrumbs" :key="i">
          <span v-if="i === breadcrumbs.length - 1" class="breadcrumb-current">{{ b.name }}</span>
          <a v-else @click.prevent="goBreadcrumb(b.path)" class="breadcrumb-link">{{ b.name }}</a>
        </el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <!-- 标签页 -->
    <el-tabs type="card" :closable="true" @tab-click="handleTabClick" @tab-remove="handleTabRemove" v-model="currentTab.url">
      <el-tab-pane v-for="item in tabs" :key="item.url" :name="item.url" :label="item.name">
        <template #label>
          <span class="custom-tabs-label" @contextmenu="onContextMenu($event, item)">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>&nbsp;{{ item.name }}</span>
          </span>
        </template>
      </el-tab-pane>
    </el-tabs>

    <div class="page-content">
      <router-view></router-view>
    </div>

    <!-- 右键菜单 -->
    <Teleport to="body">
      <div v-if="contextVisible" class="context-menu" :style="{ left: contextPos.x + 'px', top: contextPos.y + 'px' }" @click.stop>
        <div class="context-item" @click="refreshTab"><el-icon><Refresh /></el-icon> 刷新页面</div>
        <div class="context-item" @click="closeCurrent"><el-icon><Close /></el-icon> 关闭当前</div>
        <div class="context-item" @click="closeOthers"><el-icon><Remove /></el-icon> 关闭其他</div>
        <el-divider style="margin:4px 0" />
        <div class="context-item danger" @click="closeAll"><el-icon><Delete /></el-icon> 关闭全部</div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.tabs-shell { display: flex; flex-direction: column; height: 100%; }

/* 面包屑 */
.breadcrumb-bar { padding: 6px 16px; background: #fff; border-bottom: 1px solid #f0f0f0; flex-shrink: 0; }
.breadcrumb-link { color: var(--text-secondary); cursor: pointer; font-size: 13px; }
.breadcrumb-link:hover { color: var(--primary-color); }
.breadcrumb-current { color: var(--text-primary); font-size: 13px; font-weight: 500; }

:deep(.is-active),
:deep(.el-tabs__item:hover) { color: #fff !important; background-color: var(--primary-color); }
:deep(.el-tabs__header) { margin: 0; border-bottom: 2px solid var(--border-light); flex-shrink: 0; }
:deep(.el-tabs__nav) { border: none; }

.page-content { flex: 1; overflow-y: auto; }

/* 右键菜单 */
.context-menu {
  position: fixed; z-index: 9999; background: #fff; border-radius: 10px;
  box-shadow: 0 6px 24px rgba(0,0,0,0.15); padding: 6px 0; min-width: 140px;
  border: 1px solid #f0f0f0; animation: ctx-in 0.15s ease;
}
@keyframes ctx-in { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
.context-item {
  display: flex; align-items: center; gap: 8px; padding: 8px 16px; font-size: 13px;
  color: #4b5068; cursor: pointer; transition: background 0.12s;
}
.context-item:hover { background: #f5f6fa; }
.context-item.danger { color: #f56c6c; }
.context-item.danger:hover { background: #fef0f0; }
</style>
