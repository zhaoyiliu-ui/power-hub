<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Search, Refresh, Plus, Edit, Delete, CircleCheck, CircleClose, User, Lock, Setting, Key, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { getUserList, createUser, updateUser, deleteUser, getRoleList, createRole, updateRole, deleteRole, getPermissions, getSystemConfig, saveSystemConfig } from '@/api/system'

const loading = ref(true)
const pageTab = ref('users')
const departments = ['技术部', '运营部', '市场部', '维修部', '财务部', '总裁办']
const roleNames = ['超级管理员', '管理员', '运营专员', '普通用户', '维修工程师']

const users = ref<any[]>([])
let nextUserId = 13
const roles = ref<any[]>([])
let nextRoleId = 6
const allPermissions = ref<string[]>([])
const sysConfig = reactive({
  siteName: '', adminPhone: '', adminEmail: '', recordRetentionDays: 365,
  sessionTimeout: 30, loginAttempts: 5, enableSmsNotify: true, enableEmailNotify: true,
  maintenanceMode: false, mqttBroker: '', apiBaseUrl: '',
})

onMounted(async () => {
  try {
    const [userRes, roleRes, permRes, configRes] = await Promise.all([
      getUserList(), getRoleList(), getPermissions(), getSystemConfig(),
    ])
    users.value = userRes.data; nextUserId = users.value.length + 1
    roles.value = roleRes.data; nextRoleId = roles.value.length + 1
    allPermissions.value = permRes.data
    Object.assign(sysConfig, configRes.data)
  } finally {
    loading.value = false
  }
})

// ---- 用户管理 ----
const searchForm = reactive({ name: '', department: '', role: '', status: '' })
const filteredUsers = computed(() => {
  let list = users.value
  if (searchForm.name.trim()) list = list.filter(u => u.name.includes(searchForm.name.trim()) || u.account.includes(searchForm.name.trim()))
  if (searchForm.department) list = list.filter(u => u.department === searchForm.department)
  if (searchForm.role) list = list.filter(u => u.role === searchForm.role)
  if (searchForm.status) list = list.filter(u => u.status === searchForm.status)
  return list
})

const currentPage = ref(1); const pageSize = ref(10)
const paginatedUsers = computed(() => { const s = (currentPage.value - 1) * pageSize.value; return filteredUsers.value.slice(s, s + pageSize.value) })
const totalFiltered = computed(() => filteredUsers.value.length)
const handleSearch = () => { currentPage.value = 1 }
const handleReset = () => { searchForm.name = ''; searchForm.department = ''; searchForm.role = ''; searchForm.status = ''; currentPage.value = 1 }
const handlePageChange = (page: number) => { currentPage.value = page }; const handleSizeChange = () => { currentPage.value = 1 }

const userDialogVisible = ref(false); const userDialogTitle = ref('新增用户')
const isEditingUser = ref(false); const editingUserId = ref<number | null>(null)
const userFormRef = ref<FormInstance>()
const userForm = reactive({ account: '', name: '', phone: '', email: '', department: '技术部', position: '运营专员', role: '普通用户', password: '' })
const userFormRules: FormRules = {
  account: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

const resetUserForm = () => { userForm.account = ''; userForm.name = ''; userForm.phone = ''; userForm.email = ''; userForm.department = '技术部'; userForm.position = '运营专员'; userForm.role = '普通用户'; userForm.password = '' }
const handleCreateUser = () => { userDialogTitle.value = '新增用户'; isEditingUser.value = false; editingUserId.value = null; resetUserForm(); userDialogVisible.value = true }
const handleEditUser = (row: any) => {
  userDialogTitle.value = '编辑用户'; isEditingUser.value = true; editingUserId.value = row.id
  userForm.account = row.account; userForm.name = row.name; userForm.phone = row.phone; userForm.email = row.email; userForm.department = row.department; userForm.position = row.position; userForm.role = row.role; userForm.password = ''
  userDialogVisible.value = true
}

const handleUserSubmit = () => {
  userFormRef.value?.validate(async (valid) => {
    if (!valid) return
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
    if (isEditingUser.value && editingUserId.value !== null) {
      await updateUser(editingUserId.value, { ...userForm })
      const target = users.value.find(u => u.id === editingUserId.value)
      if (target) Object.assign(target, userForm)
      ElMessage.success('用户信息已更新')
    } else {
      users.value.push({ id: nextUserId++, status: '正常', lastLogin: '', createTime: now, ...userForm })
      ElMessage.success('用户创建成功')
    }
    userDialogVisible.value = false
  })
}

const handleDeleteUser = (row: any) => {
  if (row.account === 'admin') { ElMessage.warning('不能删除超级管理员账户'); return }
  ElMessageBox.confirm(`确定删除用户「${row.name}(${row.account})」吗？`, '删除确认', { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' })
    .then(async () => { await deleteUser(row.id); users.value = users.value.filter(u => u.id !== row.id); ElMessage.success('用户已删除') }).catch(() => {})
}

const handleToggleStatus = (row: any) => {
  if (row.account === 'admin') { ElMessage.warning('不能禁用超级管理员账户'); return }
  const action = row.status === '正常' ? '禁用' : '启用'
  ElMessageBox.confirm(`确定${action}用户「${row.name}」吗？`, `${action}确认`, { confirmButtonText: `确定${action}`, cancelButtonText: '取消', type: 'warning' })
    .then(async () => { row.status = row.status === '正常' ? '禁用' : '正常'; await updateUser(row.id, { status: row.status }); ElMessage.success(`用户已${action}`) }).catch(() => {})
}

const handleResetPassword = (row: any) => {
  ElMessageBox.confirm(`确定重置用户「${row.name}」的密码吗？`, '重置密码', { confirmButtonText: '确定重置', cancelButtonText: '取消', type: 'warning' })
    .then(() => ElMessage.success(`用户「${row.name}」密码已重置为：123456`)).catch(() => {})
}

const selectedUserIds = ref<number[]>([])
const handleUserSelectionChange = (rows: any[]) => { selectedUserIds.value = rows.map(r => r.id) }

const handleBatchEnable = () => {
  if (selectedUserIds.value.length === 0) { ElMessage.warning('请先选择用户'); return }
  users.value.forEach(u => { if (selectedUserIds.value.includes(u.id) && u.status === '禁用') u.status = '正常' })
  selectedUserIds.value = []; ElMessage.success('批量启用成功')
}
const handleBatchDisable = () => {
  if (selectedUserIds.value.length === 0) { ElMessage.warning('请先选择用户'); return }
  const filtered = selectedUserIds.value.filter(id => { const u = users.value.find(x => x.id === id); return u && u.account !== 'admin' })
  if (filtered.length === 0) { ElMessage.warning('没有可禁用的用户'); return }
  users.value.forEach(u => { if (filtered.includes(u.id) && u.status === '正常') u.status = '禁用' })
  selectedUserIds.value = []; ElMessage.success('批量禁用成功')
}

// ---- 角色管理 ----
const roleDialogVisible = ref(false); const roleDialogTitle = ref('新增角色')
const isEditingRole = ref(false); const editingRoleId = ref<number | null>(null)
const roleFormRef = ref<FormInstance>()
const roleForm = reactive({ name: '', description: '', permissions: [] as string[] })

const handleCreateRole = () => { roleDialogTitle.value = '新增角色'; isEditingRole.value = false; editingRoleId.value = null; roleForm.name = ''; roleForm.description = ''; roleForm.permissions = []; roleDialogVisible.value = true }
const handleEditRole = (row: any) => { roleDialogTitle.value = '编辑角色'; isEditingRole.value = true; editingRoleId.value = row.id; roleForm.name = row.name; roleForm.description = row.description; roleForm.permissions = [...row.permissions]; roleDialogVisible.value = true }

const handleRoleSubmit = async () => {
  if (!roleForm.name.trim()) { ElMessage.warning('请输入角色名称'); return }
  if (roleForm.permissions.length === 0) { ElMessage.warning('请至少选择一项权限'); return }
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  if (isEditingRole.value && editingRoleId.value !== null) {
    await updateRole(editingRoleId.value, { ...roleForm })
    const target = roles.value.find(r => r.id === editingRoleId.value)
    if (target) Object.assign(target, roleForm)
    ElMessage.success('角色已更新')
  } else {
    roles.value.push({ id: nextRoleId++, userCount: 0, createTime: now, ...roleForm })
    ElMessage.success('角色创建成功')
  }
  roleDialogVisible.value = false
}

const handleDeleteRole = (row: any) => {
  if (row.userCount > 0) { ElMessage.warning(`角色「${row.name}」下还有 ${row.userCount} 个用户，请先移除用户`); return }
  ElMessageBox.confirm(`确定删除角色「${row.name}」吗？`, '删除确认', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(async () => { await deleteRole(row.id); roles.value = roles.value.filter(r => r.id !== row.id); ElMessage.success('角色已删除') }).catch(() => {})
}

const getPermLabel = (perm: string) => {
  const map: Record<string, string> = { 'dashboard:view': '数据看板', 'station:view': '充电站查看', 'station:manage': '充电站管理', 'orders:view': '订单查看', 'orders:manage': '订单管理', 'orders:export': '订单导出', 'billing:view': '计费查看', 'billing:manage': '计费管理', 'alarm:view': '报警查看', 'alarm:manage': '报警管理', 'member:view': '会员查看', 'member:manage': '会员管理', 'promotion:view': '招商查看', 'promotion:manage': '招商管理', 'system:view': '系统查看', 'system:manage': '系统管理', 'map:view': '地图查看' }
  return map[perm] || perm
}

const getStatusType = (status: string) => status === '正常' ? 'success' : 'danger'
const getRoleTag = (role: string) => { const map: Record<string, string> = { '超级管理员': 'danger', '管理员': 'warning', '运营专员': 'primary', '普通用户': 'info', '维修工程师': 'success' }; return map[role] || 'info' }

const handleSaveConfig = async () => {
  await saveSystemConfig({ ...sysConfig })
  ElMessage.success('系统配置已保存')
}
</script>

<template>
  <div class="system-container" v-loading="loading">
    <el-card shadow="always" class="nav-card">
      <el-tabs v-model="pageTab">
        <el-tab-pane label="用户管理" name="users"><template #label><span><el-icon><User /></el-icon> 用户管理</span></template></el-tab-pane>
        <el-tab-pane label="角色管理" name="roles"><template #label><span><el-icon><Lock /></el-icon> 角色管理</span></template></el-tab-pane>
        <el-tab-pane label="系统配置" name="config"><template #label><span><el-icon><Setting /></el-icon> 系统配置</span></template></el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 用户管理 -->
    <div v-if="pageTab === 'users'">
      <el-card shadow="always" class="search-card">
        <el-row :gutter="14" align="middle">
          <el-col :span="4"><el-input v-model="searchForm.name" placeholder="账号/姓名" clearable :prefix-icon="Search" @keyup.enter="handleSearch" @clear="handleSearch" /></el-col>
          <el-col :span="3"><el-select v-model="searchForm.department" placeholder="部门" clearable @change="handleSearch"><el-option v-for="d in departments" :key="d" :label="d" :value="d" /></el-select></el-col>
          <el-col :span="3"><el-select v-model="searchForm.role" placeholder="角色" clearable @change="handleSearch"><el-option v-for="r in roleNames" :key="r" :label="r" :value="r" /></el-select></el-col>
          <el-col :span="2"><el-select v-model="searchForm.status" placeholder="状态" clearable @change="handleSearch"><el-option label="正常" value="正常" /><el-option label="禁用" value="禁用" /></el-select></el-col>
          <el-col :span="4">
            <el-button type="primary" @click="handleSearch"><el-icon><Search /></el-icon> 查询</el-button>
            <el-button @click="handleReset"><el-icon><Refresh /></el-icon> 重置</el-button>
          </el-col>
          <el-col :span="8" style="text-align: right">
            <el-button type="primary" @click="handleCreateUser"><el-icon><Plus /></el-icon> 新增用户</el-button>
            <el-button type="success" plain :disabled="selectedUserIds.length === 0" @click="handleBatchEnable">批量启用</el-button>
            <el-button type="danger" plain :disabled="selectedUserIds.length === 0" @click="handleBatchDisable">批量禁用</el-button>
          </el-col>
        </el-row>
      </el-card>
      <el-card shadow="always" class="table-card">
        <el-table :data="paginatedUsers" border stripe @selection-change="handleUserSelectionChange">
          <el-table-column type="selection" width="50" />
          <el-table-column prop="id" label="ID" width="50" align="center" />
          <el-table-column prop="account" label="账号" width="120" />
          <el-table-column prop="name" label="姓名" width="80" />
          <el-table-column prop="phone" label="手机号" width="120" />
          <el-table-column prop="email" label="邮箱" width="180" show-overflow-tooltip />
          <el-table-column prop="department" label="部门" width="90" />
          <el-table-column prop="position" label="职位" width="120" show-overflow-tooltip />
          <el-table-column label="角色" width="110" align="center"><template #default="scope"><el-tag :type="getRoleTag(scope.row.role)" size="small">{{ scope.row.role }}</el-tag></template></el-table-column>
          <el-table-column label="状态" width="80" align="center"><template #default="scope"><el-tag :type="getStatusType(scope.row.status)" size="small">{{ scope.row.status }}</el-tag></template></el-table-column>
          <el-table-column label="最近登录" width="160" show-overflow-tooltip><template #default="scope"><span v-if="scope.row.lastLogin" class="time-text">{{ scope.row.lastLogin }}</span><span v-else style="color: #c0c4cc">从未登录</span></template></el-table-column>
          <el-table-column label="操作" width="260" fixed="right" align="center">
            <template #default="scope">
              <el-button size="small" type="primary" link @click="handleEditUser(scope.row)"><el-icon><Edit /></el-icon> 编辑</el-button>
              <el-button size="small" link @click="handleResetPassword(scope.row)"><el-icon><Key /></el-icon> 重置密码</el-button>
              <el-button size="small" :type="scope.row.status === '正常' ? 'warning' : 'success'" link @click="handleToggleStatus(scope.row)">{{ scope.row.status === '正常' ? '禁用' : '启用' }}</el-button>
              <el-button size="small" type="danger" link @click="handleDeleteUser(scope.row)"><el-icon><Delete /></el-icon></el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-if="paginatedUsers.length === 0" description="暂无匹配的用户" />
        <div class="pagination">
          <span class="total-info">共 {{ totalFiltered }} 条</span>
          <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="totalFiltered" :page-sizes="[10, 20, 30, 50]" layout="sizes, prev, pager, next, jumper" @current-change="handlePageChange" @size-change="handleSizeChange" />
        </div>
      </el-card>
    </div>

    <!-- 角色管理 -->
    <div v-if="pageTab === 'roles'">
      <el-card shadow="always" class="section-card">
        <el-row justify="space-between" align="middle" class="section-header"><span class="section-title">角色列表</span><el-button type="primary" @click="handleCreateRole"><el-icon><Plus /></el-icon> 新增角色</el-button></el-row>
        <el-row :gutter="20">
          <el-col v-for="role in roles" :key="role.id" :span="8">
            <el-card shadow="hover" class="role-card">
              <template #header>
                <div class="role-card-header">
                  <div><span class="role-name">{{ role.name }}</span><el-tag size="small" type="info" style="margin-left: 8px">{{ role.userCount }} 人</el-tag></div>
                  <div>
                    <el-button size="small" text @click="handleEditRole(role)"><el-icon><Edit /></el-icon></el-button>
                    <el-button size="small" text type="danger" @click="handleDeleteRole(role)"><el-icon><Delete /></el-icon></el-button>
                  </div>
                </div>
              </template>
              <p class="role-desc">{{ role.description }}</p>
              <div class="role-perms"><el-tag v-for="perm in role.permissions" :key="perm" size="small" type="success" style="margin: 2px 4px 2px 0">{{ getPermLabel(perm) }}</el-tag></div>
            </el-card>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <!-- 系统配置 -->
    <div v-if="pageTab === 'config'">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-card shadow="always" class="section-card">
            <template #header><h3 class="section-title">基本设置</h3></template>
            <el-form label-width="120px">
              <el-form-item label="站点名称"><el-input v-model="sysConfig.siteName" /></el-form-item>
              <el-form-item label="管理员电话"><el-input v-model="sysConfig.adminPhone" /></el-form-item>
              <el-form-item label="管理员邮箱"><el-input v-model="sysConfig.adminEmail" /></el-form-item>
              <el-form-item label="API 接口地址"><el-input v-model="sysConfig.apiBaseUrl" /></el-form-item>
              <el-form-item label="MQTT Broker"><el-input v-model="sysConfig.mqttBroker" /></el-form-item>
            </el-form>
          </el-card>
        </el-col>
        <el-col :span="12">
          <el-card shadow="always" class="section-card">
            <template #header><h3 class="section-title">安全与通知</h3></template>
            <el-form label-width="120px">
              <el-form-item label="数据保留天数"><el-input-number v-model="sysConfig.recordRetentionDays" :min="30" :max="3650" :step="30" /><span style="margin-left: 8px; color: #909399; font-size: 13px">天</span></el-form-item>
              <el-form-item label="会话超时"><el-input-number v-model="sysConfig.sessionTimeout" :min="5" :max="120" :step="5" /><span style="margin-left: 8px; color: #909399; font-size: 13px">分钟</span></el-form-item>
              <el-form-item label="登录尝试次数"><el-input-number v-model="sysConfig.loginAttempts" :min="1" :max="20" :step="1" /><span style="margin-left: 8px; color: #909399; font-size: 13px">次</span></el-form-item>
              <el-form-item label="短信通知"><el-switch v-model="sysConfig.enableSmsNotify" active-text="开启" /></el-form-item>
              <el-form-item label="邮件通知"><el-switch v-model="sysConfig.enableEmailNotify" active-text="开启" /></el-form-item>
              <el-form-item label="维护模式"><el-switch v-model="sysConfig.maintenanceMode" active-text="开启" /></el-form-item>
            </el-form>
          </el-card>
        </el-col>
      </el-row>
      <el-card shadow="always" class="section-card" style="margin-top: 20px; text-align: center">
        <el-button type="primary" @click="handleSaveConfig"><el-icon><Upload /></el-icon> 保存配置</el-button>
        <el-button @click="() => ElMessage.info('已取消')">重置</el-button>
      </el-card>
    </div>

    <!-- 用户编辑对话框 -->
    <el-dialog v-model="userDialogVisible" :title="userDialogTitle" width="580px" :close-on-click-modal="false">
      <el-form ref="userFormRef" :model="userForm" :rules="userFormRules" label-width="90px">
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="账号" prop="account"><el-input v-model="userForm.account" placeholder="登录账号" :disabled="isEditingUser" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="姓名" prop="name"><el-input v-model="userForm.name" placeholder="真实姓名" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="手机号" prop="phone"><el-input v-model="userForm.phone" placeholder="11位手机号" maxlength="11" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="邮箱" prop="email"><el-input v-model="userForm.email" placeholder="电子邮箱" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="部门" prop="department"><el-select v-model="userForm.department" style="width: 100%"><el-option v-for="d in departments" :key="d" :label="d" :value="d" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="职位"><el-input v-model="userForm.position" placeholder="职位" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="角色" prop="role"><el-select v-model="userForm.role" style="width: 100%"><el-option v-for="r in roleNames" :key="r" :label="r" :value="r" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item v-if="!isEditingUser" label="初始密码" prop="password"><el-input v-model="userForm.password" placeholder="默认密码123456" show-password /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer><el-button @click="userDialogVisible = false">取消</el-button><el-button type="primary" @click="handleUserSubmit">保存</el-button></template>
    </el-dialog>

    <!-- 角色编辑对话框 -->
    <el-dialog v-model="roleDialogVisible" :title="roleDialogTitle" width="650px" :close-on-click-modal="false">
      <el-form ref="roleFormRef" :model="roleForm" label-width="90px">
        <el-form-item label="角色名称" required><el-input v-model="roleForm.name" placeholder="请输入角色名称" /></el-form-item>
        <el-form-item label="角色描述"><el-input v-model="roleForm.description" placeholder="请输入角色描述" /></el-form-item>
        <el-form-item label="权限分配" required>
          <div class="perm-grid">
            <el-checkbox v-for="perm in allPermissions" :key="perm" v-model="roleForm.permissions" :label="perm" :value="perm" border size="small" style="margin: 4px 6px 4px 0">{{ getPermLabel(perm) }}</el-checkbox>
          </div>
        </el-form-item>
      </el-form>
      <template #footer><el-button @click="roleDialogVisible = false">取消</el-button><el-button type="primary" @click="handleRoleSubmit">保存</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.system-container { padding: 20px; }
.nav-card { margin-bottom: 15px; }
.search-card { margin-bottom: 15px; }
.table-card { padding-bottom: 10px; }
.pagination { display: flex; justify-content: space-between; align-items: center; margin-top: 18px; padding-top: 12px; border-top: 1px solid #ebeef5; }
.total-info { font-size: 14px; color: #606266; flex-shrink: 0; }
.time-text { font-size: 12px; color: #909399; }
.section-card { margin-bottom: 0; }
.section-header { margin-bottom: 16px; }
.section-title { font-size: 16px; font-weight: 600; color: #303133; margin: 0; }
.role-card { margin-bottom: 16px; }
.role-card-header { display: flex; justify-content: space-between; align-items: center; }
.role-name { font-weight: 600; color: #303133; }
.role-desc { color: #909399; font-size: 13px; margin-bottom: 12px; min-height: 20px; }
.role-perms { display: flex; flex-wrap: wrap; min-height: 28px; }
.perm-grid { display: flex; flex-wrap: wrap; }
</style>
