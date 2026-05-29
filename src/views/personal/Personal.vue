<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { User, Edit, Message, Bell, Key, Clock, Monitor, Iphone, Calendar, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import useAuthStore from '@/stores/auth'
import { getPersonalInfo, updatePersonalInfo, changePassword, getNotifications, markAllNotificationsRead, getDevices, removeDevice } from '@/api/personal'

const authStore = useAuthStore()
const loading = ref(true)

const userInfo = reactive({
  username: authStore.username || '雷君', nickname: '托尼', phone: '138****8888',
  email: 'admin@powerport.com', department: '技术部', position: '系统管理员',
  joinDate: '2024-01-01', address: '北京市朝阳区望京SOHO', bio: '专注充电运营领域，追求卓越',
  tags: ['技术', '管理', '充电', '产品'] as string[],
})

const editMode = ref(false)
const editFormRef = ref<FormInstance>()
const editForm = reactive({ nickname: '', phone: '', email: '', address: '', bio: '' })
const editFormRules: FormRules = {
  nickname: [{ required: true, message: '请输入昵称', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }, { pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

const notifications = ref<any[]>([])
const unreadCount = computed(() => notifications.value.filter(n => !n.read).length)
const loginDevices = ref<any[]>([])

onMounted(async () => {
  try {
    const [infoRes, notifyRes, deviceRes] = await Promise.all([
      getPersonalInfo(), getNotifications(), getDevices(),
    ])
    if (infoRes.data) Object.assign(userInfo, infoRes.data)
    notifications.value = notifyRes.data
    loginDevices.value = deviceRes.data
  } finally {
    loading.value = false
  }
})

const startEdit = () => {
  editForm.nickname = userInfo.nickname; editForm.phone = userInfo.phone
  editForm.email = userInfo.email; editForm.address = userInfo.address; editForm.bio = userInfo.bio
  editMode.value = true
}
const cancelEdit = () => { editMode.value = false }

const saveEdit = () => {
  editFormRef.value?.validate(async (valid) => {
    if (!valid) return
    await updatePersonalInfo({ ...editForm })
    userInfo.nickname = editForm.nickname; userInfo.phone = editForm.phone
    userInfo.email = editForm.email; userInfo.address = editForm.address; userInfo.bio = editForm.bio
    editMode.value = false; ElMessage.success('个人信息已保存')
  })
}

const passwordVisible = ref(false)
const passwordFormRef = ref<FormInstance>()
const passwordForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const validateConfirmPass = (_rule: any, value: string, callback: Function) => {
  if (value !== passwordForm.newPassword) callback(new Error('两次密码输入不一致'))
  else callback()
}
const passwordRules: FormRules = {
  oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, max: 20, message: '密码长度6-20位', trigger: 'blur' }],
  confirmPassword: [{ required: true, message: '请确认新密码', trigger: 'blur' }, { validator: validateConfirmPass, trigger: 'blur' }],
}

const handleChangePassword = () => {
  passwordFormRef.value?.validate(async (valid) => {
    if (!valid) return
    await changePassword({ ...passwordForm })
    ElMessage.success('密码修改成功，下次登录请使用新密码')
    passwordVisible.value = false; passwordForm.oldPassword = ''; passwordForm.newPassword = ''; passwordForm.confirmPassword = ''
  })
}

const handleNotificationClick = (row: any) => { row.read = true; ElMessage.info(`查看通知: ${row.title}`) }
const handleMarkAllRead = async () => {
  notifications.value.forEach(n => { n.read = true })
  await markAllNotificationsRead()
  ElMessage.success('已全部标记为已读')
}

const getNotifyTypeTag = (type: string) => { const map: Record<string, string> = { '审批': 'warning', '系统': 'primary', '权限': 'danger', '财务': 'success', '人事': 'info', '安全': 'danger', '通知': '' }; return map[type] || 'info' }

// Calendar
const currentDate = reactive({ year: new Date().getFullYear(), month: new Date().getMonth() })
const today = new Date()
const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
const calendarDays = computed(() => {
  const year = currentDate.year; const month = currentDate.month
  const firstDay = new Date(year, month, 1).getDay(); const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()
  const days: { day: number; currentMonth: boolean; isToday: boolean; isWeekend: boolean }[] = []
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i; const date = new Date(year, month - 1, d)
    days.push({ day: d, currentMonth: false, isToday: false, isWeekend: date.getDay() === 0 || date.getDay() === 6 })
  }
  for (let i = 1; i <= daysInMonth; i++) {
    const date = new Date(year, month, i)
    days.push({ day: i, currentMonth: true, isToday: i === today.getDate() && month === today.getMonth() && year === today.getFullYear(), isWeekend: date.getDay() === 0 || date.getDay() === 6 })
  }
  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    const date = new Date(year, month + 1, i)
    days.push({ day: i, currentMonth: false, isToday: false, isWeekend: date.getDay() === 0 || date.getDay() === 6 })
  }
  return days
})
const weekDays = ['日', '一', '二', '三', '四', '五', '六']
const prevMonth = () => { if (currentDate.month === 0) { currentDate.year--; currentDate.month = 11 } else { currentDate.month-- } }
const nextMonth = () => { if (currentDate.month === 11) { currentDate.year++; currentDate.month = 0 } else { currentDate.month++ } }
const goToday = () => { currentDate.year = today.getFullYear(); currentDate.month = today.getMonth() }

const getDeviceIcon = (type: string) => type === 'desktop' ? Monitor : Iphone

const handleRemoveDevice = async (device: any) => {
  await removeDevice(device.id)
  loginDevices.value = loginDevices.value.filter(d => d.id !== device.id)
  ElMessage.success('已移除')
}
</script>

<template>
  <div class="personal-container" v-loading="loading">
    <el-row :gutter="20">
      <el-col :span="17">
        <el-card shadow="always" class="info-card">
          <div class="info-top">
            <div class="avatar-section">
              <div class="avatar"><el-icon :size="48"><User /></el-icon></div>
              <div class="name-section"><h2 class="display-name">{{ userInfo.nickname || userInfo.username }}</h2><span class="username">@{{ userInfo.username }}</span></div>
            </div>
            <div class="info-actions">
              <template v-if="!editMode"><el-button type="primary" plain size="small" @click="startEdit"><el-icon><Edit /></el-icon> 编辑资料</el-button></template>
              <template v-else><el-button type="primary" size="small" @click="saveEdit">保存</el-button><el-button size="small" @click="cancelEdit">取消</el-button></template>
            </div>
          </div>
          <div v-if="!editMode" class="info-detail">
            <el-row :gutter="30">
              <el-col :span="8"><div class="detail-item"><span class="detail-label">部门</span><span class="detail-value">{{ userInfo.department }}</span></div></el-col>
              <el-col :span="8"><div class="detail-item"><span class="detail-label">职位</span><span class="detail-value">{{ userInfo.position }}</span></div></el-col>
              <el-col :span="8"><div class="detail-item"><span class="detail-label">入职日期</span><span class="detail-value">{{ userInfo.joinDate }}</span></div></el-col>
              <el-col :span="8"><div class="detail-item"><span class="detail-label"><el-icon><Iphone /></el-icon> 手机</span><span class="detail-value">{{ userInfo.phone }}</span></div></el-col>
              <el-col :span="8"><div class="detail-item"><span class="detail-label"><el-icon><Message /></el-icon> 邮箱</span><span class="detail-value">{{ userInfo.email }}</span></div></el-col>
              <el-col :span="8"><div class="detail-item"><span class="detail-label">地址</span><span class="detail-value">{{ userInfo.address }}</span></div></el-col>
            </el-row>
            <div class="bio-section"><span class="detail-label">简介</span><span class="detail-value">{{ userInfo.bio }}</span></div>
            <div class="tags-section"><span class="detail-label">标签</span><el-tag v-for="tag in userInfo.tags" :key="tag" size="small" type="primary" effect="plain" style="margin-right: 6px">{{ tag }}</el-tag></div>
          </div>
          <el-form v-else ref="editFormRef" :model="editForm" :rules="editFormRules" label-width="70px" class="edit-form">
            <el-row :gutter="20">
              <el-col :span="12"><el-form-item label="昵称" prop="nickname"><el-input v-model="editForm.nickname" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="手机" prop="phone"><el-input v-model="editForm.phone" maxlength="11" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="邮箱" prop="email"><el-input v-model="editForm.email" /></el-form-item></el-col>
              <el-col :span="12"><el-form-item label="地址" prop="address"><el-input v-model="editForm.address" /></el-form-item></el-col>
              <el-col :span="24"><el-form-item label="简介" prop="bio"><el-input v-model="editForm.bio" type="textarea" :rows="2" /></el-form-item></el-col>
            </el-row>
          </el-form>
        </el-card>

        <el-card shadow="always" class="section-card">
          <div class="section-header-bar"><span class="section-title"><el-icon><Key /></el-icon> 修改密码</span><el-button v-if="!passwordVisible" type="primary" link @click="passwordVisible = true">展开</el-button><el-button v-else text @click="passwordVisible = false">收起</el-button></div>
          <el-form v-show="passwordVisible" ref="passwordFormRef" :model="passwordForm" :rules="passwordRules" label-width="90px" class="password-form">
            <el-row :gutter="20">
              <el-col :span="8"><el-form-item label="当前密码" prop="oldPassword"><el-input v-model="passwordForm.oldPassword" type="password" show-password /></el-form-item></el-col>
              <el-col :span="8"><el-form-item label="新密码" prop="newPassword"><el-input v-model="passwordForm.newPassword" type="password" show-password /></el-form-item></el-col>
              <el-col :span="8"><el-form-item label="确认密码" prop="confirmPassword"><el-input v-model="passwordForm.confirmPassword" type="password" show-password /></el-form-item></el-col>
            </el-row>
            <el-form-item><el-button type="primary" @click="handleChangePassword">修改密码</el-button></el-form-item>
          </el-form>
        </el-card>

        <el-card shadow="always" class="section-card calendar-card">
          <div class="calendar-header">
            <span class="section-title"><el-icon><Calendar /></el-icon> 我的日历</span>
            <div class="calendar-nav">
              <el-button size="small" text @click="prevMonth"><el-icon><ArrowLeft /></el-icon></el-button>
              <span class="month-label">{{ currentDate.year }}年 {{ monthNames[currentDate.month] }}</span>
              <el-button size="small" text @click="nextMonth"><el-icon><ArrowRight /></el-icon></el-button>
              <el-button size="small" @click="goToday">今天</el-button>
            </div>
          </div>
          <div class="calendar-body">
            <div class="week-header"><span v-for="d in weekDays" :key="d" class="week-day">{{ d }}</span></div>
            <div class="days-grid">
              <div v-for="(day, idx) in calendarDays" :key="idx" class="day-cell" :class="{ 'other-month': !day.currentMonth, 'is-today': day.isToday, 'is-weekend': day.currentMonth && day.isWeekend }">{{ day.day }}</div>
            </div>
          </div>
        </el-card>

        <el-card shadow="always" class="section-card">
          <template #header><span class="section-title"><el-icon><Monitor /></el-icon> 登录设备管理</span></template>
          <el-table :data="loginDevices" border size="small">
            <el-table-column label="设备" min-width="220">
              <template #default="scope">
                <div class="device-info">
                  <el-icon :size="20"><component :is="getDeviceIcon(scope.row.type)" /></el-icon>
                  <span class="device-name">{{ scope.row.name }}</span>
                  <el-tag v-if="scope.row.current" size="small" type="success">当前设备</el-tag>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="ip" label="IP地址" width="140" />
            <el-table-column prop="location" label="登录地" width="80" />
            <el-table-column label="登录时间" width="170"><template #default="scope"><span class="device-time">{{ scope.row.time }}</span></template></el-table-column>
            <el-table-column label="操作" width="80" align="center">
              <template #default="scope"><el-button v-if="!scope.row.current" size="small" type="danger" link @click="handleRemoveDevice(scope.row)">移除</el-button></template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="7">
        <el-card shadow="always" class="side-card">
          <template #header><span class="side-card-title"><el-icon><Bell /></el-icon> 账户安全</span></template>
          <div class="security-list">
            <div class="security-item"><div class="security-left"><span class="security-name">登录密码</span><span class="security-desc">强度: 强</span></div><el-tag type="success" size="small">已设置</el-tag></div>
            <div class="security-item"><div class="security-left"><span class="security-name">手机绑定</span><span class="security-desc">{{ userInfo.phone }}</span></div><el-tag type="success" size="small">已绑定</el-tag></div>
            <div class="security-item"><div class="security-left"><span class="security-name">邮箱绑定</span><span class="security-desc">{{ userInfo.email }}</span></div><el-tag type="success" size="small">已绑定</el-tag></div>
            <div class="security-item"><div class="security-left"><span class="security-name">二次验证</span><span class="security-desc">提高账户安全性</span></div><el-tag type="info" size="small">未开启</el-tag></div>
          </div>
        </el-card>

        <el-card shadow="always" class="side-card">
          <template #header>
            <div class="side-card-header">
              <span class="side-card-title"><el-icon><Bell /></el-icon> 消息通知</span>
              <div><el-tag v-if="unreadCount > 0" type="danger" size="small" style="margin-right: 8px">{{ unreadCount }}条未读</el-tag><el-button size="small" text type="primary" @click="handleMarkAllRead">全部已读</el-button></div>
            </div>
          </template>
          <div class="notify-list">
            <div v-for="n in notifications" :key="n.id" class="notify-item" :class="{ 'unread': !n.read }" @click="handleNotificationClick(n)">
              <div class="notify-dot-row"><span v-if="!n.read" class="unread-dot"></span><span class="notify-title">{{ n.title }}</span></div>
              <div class="notify-meta"><el-tag :type="getNotifyTypeTag(n.type)" size="small">{{ n.type }}</el-tag><span class="notify-time">{{ n.time }}</span></div>
            </div>
          </div>
        </el-card>

        <el-card shadow="always" class="side-card">
          <template #header><span class="side-card-title">快捷入口</span></template>
          <div class="quick-actions">
            <div class="quick-item" @click="$router.push('/dashboard')"><div class="quick-icon q-dashboard"><el-icon :size="18"><Calendar /></el-icon></div><span>数据看板</span></div>
            <div class="quick-item" @click="$router.push('/operations/orders')"><div class="quick-icon q-orders"><el-icon :size="18"><Key /></el-icon></div><span>订单管理</span></div>
            <div class="quick-item" @click="$router.push('/chargingstation/monitor')"><div class="quick-icon q-monitor"><el-icon :size="18"><Monitor /></el-icon></div><span>充电监控</span></div>
            <div class="quick-item" @click="$router.push('/alarm')"><div class="quick-icon q-alarm"><el-icon :size="18"><Bell /></el-icon></div><span>报警管理</span></div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.personal-container { padding: 20px; }
.info-card { margin-bottom: 12px; }
.info-card > :deep(.el-card__header) { padding: 10px 14px; }
.info-card > :deep(.el-card__body) { padding: 14px; }
.info-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #f0f0f0; }
.avatar-section { display: flex; align-items: center; gap: 12px; }
.avatar { width: 56px; height: 56px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; color: #fff; }
.display-name { font-size: 18px; font-weight: 700; color: #303133; margin: 0 0 2px 0; }
.username { font-size: 13px; color: #909399; }
.detail-item { padding: 7px 0; border-bottom: 1px dashed #f0f0f0; }
.detail-label { display: block; font-size: 11px; color: #909399; margin-bottom: 2px; }
.detail-value { font-size: 13px; color: #303133; }
.bio-section { padding: 8px 0; border-bottom: 1px dashed #f0f0f0; }
.bio-section .detail-value { display: block; margin-top: 2px; }
.tags-section { padding: 8px 0; }
.tags-section .detail-label { margin-bottom: 6px; }
.edit-form { padding: 2px 0; }
.section-card { margin-bottom: 12px; }
.section-card > :deep(.el-card__header) { padding: 10px 14px; }
.section-card > :deep(.el-card__body) { padding: 12px 14px; }
.section-card.calendar-card > :deep(.el-card__body) { padding: 8px 10px; }
.section-header-bar { display: flex; justify-content: space-between; align-items: center; }
.section-title { font-size: 14px; font-weight: 600; color: #303133; display: flex; align-items: center; gap: 4px; }
.password-form { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f0f0f0; }
.calendar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
.calendar-nav { display: flex; align-items: center; gap: 2px; }
.calendar-nav .el-button { padding: 2px; font-size: 12px; }
.month-label { font-size: 12px; font-weight: 600; color: #303133; min-width: 80px; text-align: center; }
.week-header { display: grid; grid-template-columns: repeat(7, 1fr); border-bottom: 1px solid #f0f0f0; padding-bottom: 2px; }
.week-day { text-align: center; color: #c0c4cc; font-size: 10px; font-weight: 500; padding: 1px 0; }
.days-grid { display: grid; grid-template-columns: repeat(7, 1fr); }
.day-cell { aspect-ratio: 1.2; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #303133; border-radius: 3px; cursor: pointer; transition: background-color 0.15s; }
.day-cell:hover { background: #ecf5ff; }
.other-month { color: #e0e0e0; }
.is-today { background: #409eff; color: #fff; font-weight: 600; border-radius: 50%; }
.is-today:hover { background: #337ecc; }
.is-weekend { color: #f56c6c; }
.is-weekend.is-today { color: #fff; }
.device-info { display: flex; align-items: center; gap: 6px; }
.device-name { font-size: 13px; color: #303133; }
.device-time { font-size: 12px; color: #909399; }
.side-card { margin-bottom: 12px; }
.side-card > :deep(.el-card__header) { padding: 10px 14px; }
.side-card > :deep(.el-card__body) { padding: 10px 14px; }
.side-card-header { display: flex; justify-content: space-between; align-items: center; }
.side-card-title { font-size: 14px; font-weight: 600; color: #303133; display: flex; align-items: center; gap: 4px; }
.security-list { padding: 0; }
.security-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid #f5f5f5; }
.security-item:last-child { border-bottom: none; }
.security-name { font-size: 13px; color: #303133; display: block; }
.security-desc { font-size: 11px; color: #909399; margin-top: 1px; display: block; }
.notify-list { max-height: 380px; overflow-y: auto; }
.notify-item { padding: 9px 6px; border-bottom: 1px solid #f5f5f5; cursor: pointer; border-radius: 4px; transition: background-color 0.15s; }
.notify-item:hover { background: #f5f7fa; }
.notify-item:last-child { border-bottom: none; }
.notify-item.unread { background: #ecf5ff; }
.notify-item.unread:hover { background: #d9ecff; }
.notify-dot-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
.unread-dot { width: 6px; height: 6px; border-radius: 50%; background: #f56c6c; flex-shrink: 0; }
.notify-title { font-size: 13px; color: #303133; }
.notify-meta { display: flex; align-items: center; gap: 8px; padding-left: 12px; }
.notify-time { font-size: 11px; color: #c0c4cc; }
.quick-actions { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.quick-item { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 4px; border-radius: 6px; cursor: pointer; font-size: 12px; color: #606266; transition: all 0.2s; }
.quick-item:hover { background: #f5f7fa; color: #409eff; }
.quick-icon { width: 34px; height: 34px; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #fff; }
.q-dashboard { background: linear-gradient(135deg, #667eea, #764ba2); }
.q-orders { background: linear-gradient(135deg, #43e97b, #38f9d7); }
.q-monitor { background: linear-gradient(135deg, #4facfe, #00f2fe); }
.q-alarm { background: linear-gradient(135deg, #fa8231, #f7b731); }
</style>
