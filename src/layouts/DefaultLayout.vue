<script setup lang="ts">
import Menu from '@/components/navMenu/Menu.vue'
import TopHeader from "@/components/topHeader/TopHeader.vue"
import TabsLayout from "@/layouts/TabsLayout.vue"
import FootBar from "@/components/FootBar.vue"
</script>

<template>
  <div class="app-shell">
    <aside class="app-aside">
      <Menu></Menu>
    </aside>
    <div class="app-right">
      <header class="app-header">
        <top-header></top-header>
      </header>
      <main class="app-main">
        <tabs-layout></tabs-layout>
      </main>
      <footer class="app-footer">
        <foot-bar></foot-bar>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
}
.app-aside {
  width: 200px;
  flex-shrink: 0;
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.06);
  z-index: 10;
  background-color: #fff;
}
.app-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
}
.app-header {
  height: 60px;
  flex-shrink: 0;
  padding: 0 20px;
  background-color: #fff;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
}
.app-main {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}
.app-footer {
  height: 48px;
  flex-shrink: 0;
  background-color: #fff;
  border-top: 1px solid #f0f0f0;
}
</style>
