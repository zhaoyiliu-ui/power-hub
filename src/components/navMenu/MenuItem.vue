<script setup lang="ts">
import type {MenuItemType} from "@/types/user.ts";
import type {PropType} from "vue";
import {useTabsStore} from "@/stores/tabs.ts";
const tabsStore = useTabsStore();

defineProps({
  item: { type: Object as PropType<MenuItemType>, required: true }
})
function addTab(item: MenuItemType)  {
  tabsStore.addTab(item)
  tabsStore.setCurrentTab(item.name, item.url)
}
</script>

<template>
  <el-sub-menu :index="item.url" v-if="item.children">
    <template #title>
    <el-icon>
      <component :is="item.icon"></component>
    </el-icon>
    <span>{{ item.name }}</span>
    </template>
    <menu-item v-for="child in item.children" :item="child"></menu-item>
  </el-sub-menu>
  <el-menu-item :index="item.url"  v-else v-show="item.name!=='订单详情'" @click="addTab(item)">
    <el-icon>
      <component :is="item.icon"></component>
    </el-icon>
    <span>{{ item.name }}</span>
  </el-menu-item>
</template>

<style scoped>
.is-active,
.el-menu-item:hover,
:deep(.el-sub-menu__title:hover) {
  color: #fff !important;
  background-color: var(--primary-color);
}
.is-active {
  div {
    i, span {
      color: #fff !important;
    }
  }
}
.el-menu-item, :deep(.el-sub-menu__title) {
  transition: var(--transition);
}
</style>