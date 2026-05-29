<script setup lang="ts">
</script>

<template>
  <div class="foot-bar">
    <div class="foot-left">
      <span>© 2026 动力港能源管理平台</span>
      <el-divider direction="vertical" />
      <span>技术支持：动力港科技</span>
    </div>
    <div class="foot-right">
      <span>帮助中心</span>
      <el-divider direction="vertical" />
      <span>隐私政策</span>
      <el-divider direction="vertical" />
      <span>服务条款</span>
    </div>
  </div>
</template>

<style scoped>
.foot-bar {
  height: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  font-size: 13px;
  color: #909399;
  border-top: 1px solid #f0f0f0;
}
.foot-left, .foot-right {
  display: flex;
  align-items: center;
  gap: 4px;
}
.foot-right span {
  cursor: pointer;
  transition: color 0.2s;
}
.foot-right span:hover {
  color: var(--primary-color);
}
:deep(.el-divider--vertical) {
  height: 14px;
  margin: 0 6px;
}
</style>
