<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ChatDotRound, Cpu, User, Delete, Promotion, Plus, Edit, Setting, CopyDocument, Refresh, Close } from '@element-plus/icons-vue'
import { sendChatMessage, checkModelAvailable, loadSettings, saveSettings, PRESETS } from '@/api/chat'
import type { ChatSettings } from '@/api/chat'
import { marked } from 'marked'

interface Msg { role: 'user' | 'assistant'; content: string; time: string }
interface Conversation { id: number; title: string; messages: Msg[]; updatedAt: string }

const STORAGE_KEY = 'ai_chat_conversations'

function loadConvs(): Conversation[] {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : [] } catch { return [] }
}
function saveConvs(convs: Conversation[]) { localStorage.setItem(STORAGE_KEY, JSON.stringify(convs)) }

const conversations = ref<Conversation[]>(loadConvs())
const activeConvId = ref<number | null>(null)
const inputText = ref('')
const sending = ref(false)
const abortCtrl = ref<AbortController | null>(null)
const chatBody = ref<HTMLElement>()
const modelOnline = ref(false)
const modelLabel = ref('')
const manualOffline = ref(false)
let convNextId = conversations.value.reduce((m, c) => Math.max(m, c.id), 0) + 1

const activeConv = computed(() => conversations.value.find(c => c.id === activeConvId.value))
const sortedConvs = computed(() => [...conversations.value].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()))

// Settings
const settingsVisible = ref(false)
const settingsForm = reactive<ChatSettings>({ endpoint: '', apiKey: '', model: '' })
const activePreset = ref('')

const quickQuestions = [
  '今天各充电站的运行状态如何？',
  '帮我分析一下这个月的营收趋势',
  '如何降低充电设备的故障率？',
  '对比北京和上海的充电站运营效率',
  '给我一些提升充电站营收的建议',
]

const mockReplies: Record<string, string> = {
  '运行状态': '根据今日数据，系统共有 **10个充电站** 在线运行，其中3个使用中、6个空闲、1个待维修。充电桩使用率约 **66.6%**，充电柜使用率约 **53.1%**，充电站使用率约 **75.8%**。\n\n⚠️ 当前有 **9台充电设备** 存在异常，建议优先处理北京西单站的电流过载问题。',
  '营收': '本月（2026年5月）营收趋势分析：\n\n- 月累计充电量：**268,900 kWh**\n- 订单总数：**1,389 单**\n- 日均营收：约 **¥56,350**\n\n📈 深圳大梅沙站日充电量突破 2,000 kWh，创本月新高。整体营收较上月增长约 **8.3%**，充电费收入占比最高达 58.5%。',
  '故障': '降低设备故障率的建议：\n\n1. **定期维保**：每季度至少一次全面巡检\n2. **智能预警**：设置电流、温度阈值告警\n3. **备件管理**：对易损件保持合理库存\n4. **数据分析**：统计故障高发时段和设备类型\n5. **人员培训**：提升现场运维人员故障排查能力\n\n当前系统故障率约 **3.2%**，目标可控制在 **1.5% 以内**。',
  '对比': '| 指标 | 北京西单站 | 上海陆家嘴站 |\n|------|-----------|-------------|\n| 充电桩数 | 135 | 125 |\n| 日营收 | ¥18,250 | ¥21,500 |\n| 单桩日均 | ¥135 | ¥172 |\n| 使用率 | 66.6% | 72% |\n\n📊 **结论**：上海站单桩效率高出约 **27%**。',
  '建议': '提升充电站营收的 5 个策略：\n\n1. 💰 **分时定价**：高峰溢价 20%，低谷折扣\n2. 📱 **会员体系**：充值赠送 + 积分兑换\n3. 🅿️ **增值服务**：停车费 + 洗车 + 便利店\n4. 🎯 **精准营销**：基于充电习惯推送优惠券\n5. 🤝 **企业合作**：与网约车平台签订批量协议\n\n预计可提升 **15-25%**。',
}

function getMockReply(input: string): string {
  const lower = input.toLowerCase()
  for (const [key, reply] of Object.entries(mockReplies)) if (lower.includes(key)) return reply
  return '我是动力港 AI 助手，可以帮你查询充电站数据、分析营收趋势、提供运维建议。\n\n由于当前模型未连接，我使用内置知识库回复。配置在线模型可获得更智能的回复。'
}

function formatContent(text: string): string {
  if (!text) return ''
  return marked(text, { breaks: true, gfm: true }) as string
}

function copyMessage(msg: Msg) {
  navigator.clipboard.writeText(msg.content).then(() => ElMessage.success('已复制')).catch(() => ElMessage.error('复制失败'))
}

function stopGeneration() { abortCtrl.value?.abort(); sending.value = false; ElMessage.info('已停止') }

async function regenerateReply() {
  const conv = activeConv.value
  if (!conv || conv.messages.length < 2) return
  const last = conv.messages[conv.messages.length - 1]
  if (last?.role === 'assistant') conv.messages.pop()
  saveConvs(conversations.value)
  await triggerAI(conv)
}

// ---- 对话管理 ----
function createNewConv() {
  const conv: Conversation = { id: convNextId++, title: '新对话', messages: [], updatedAt: new Date().toISOString() }
  conversations.value.unshift(conv); saveConvs(conversations.value); activeConvId.value = conv.id
}
function selectConv(id: number) { activeConvId.value = id; nextTick(scrollBottom) }
function deleteConv(id: number) {
  ElMessageBox.confirm('确定删除？', '删除', { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' })
    .then(() => { conversations.value = conversations.value.filter(c => c.id !== id); saveConvs(conversations.value); if (activeConvId.value === id) activeConvId.value = conversations.value[0]?.id || null; ElMessage.success('已删除') }).catch(() => {})
}
function renameConv(conv: Conversation) {
  ElMessageBox.prompt('标题', '重命名', { confirmButtonText: '确定', cancelButtonText: '取消', inputValue: conv.title })
    .then(({ value }) => { if (value?.trim()) { conv.title = value.trim(); saveConvs(conversations.value) } }).catch(() => {})
}

// ---- 消息 ----
async function sendMessage(text?: string) {
  const msg = (text || inputText.value).trim()
  if (!msg || sending.value) return
  if (!activeConvId.value) createNewConv()
  const conv = activeConv.value; if (!conv) return

  const now = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  conv.messages.push({ role: 'user', content: msg, time: now })
  inputText.value = ''
  if (conv.messages.length === 1) conv.title = msg.slice(0, 25) + (msg.length > 25 ? '...' : '')
  conv.updatedAt = new Date().toISOString(); saveConvs(conversations.value); await scrollBottom()
  conv.messages.push({ role: 'assistant', content: '', time: '' })
  await triggerAI(conv)
}

async function triggerAI(conv: Conversation) {
  sending.value = true
  const userMsg = conv.messages[conv.messages.length - 2]?.content || ''
  const history = conv.messages.filter(m => m.role !== 'assistant' || m.content).map(m => ({ role: m.role as any, content: m.content }))
  const aiMsg = conv.messages[conv.messages.length - 1]

  if (manualOffline.value || !modelOnline.value) {
    if (aiMsg?.role === 'assistant') { aiMsg.content = getMockReply(userMsg); aiMsg.time = nowTime() }
    sending.value = false; conv.updatedAt = new Date().toISOString(); saveConvs(conversations.value); await scrollBottom(); return
  }

  try {
    const reply = await sendChatMessage(history.filter(m => m.content) as any, (full: string) => {
      if (aiMsg?.role === 'assistant') { aiMsg.content = full; aiMsg.time = nowTime() }
    })
    if (aiMsg?.role === 'assistant' && (!reply || reply.length < 2)) { aiMsg.content = getMockReply(userMsg); aiMsg.time = nowTime() }
  } catch {
    if (aiMsg?.role === 'assistant' && !aiMsg.content) { aiMsg.content = getMockReply(userMsg); aiMsg.time = nowTime() }
  } finally {
    sending.value = false; abortCtrl.value = null
    conv.updatedAt = new Date().toISOString(); saveConvs(conversations.value); await scrollBottom()
  }
}

function nowTime() { return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }
function clickQuick(q: string) { inputText.value = q; sendMessage() }
async function scrollBottom() { await nextTick(); if (chatBody.value) chatBody.value.scrollTop = chatBody.value.scrollHeight }
function formatDate(iso: string): string {
  const d = new Date(iso); const now = new Date()
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

// ---- 设置 ----
function openSettings() {
  const s = loadSettings()
  settingsForm.endpoint = s.endpoint || PRESETS.ollama!.endpoint
  settingsForm.apiKey = s.apiKey; settingsForm.model = s.model || PRESETS.ollama!.model
  activePreset.value = ''; settingsVisible.value = true
}
function applyPreset(key: string) {
  const p = PRESETS[key]; if (p) { settingsForm.endpoint = p.endpoint; settingsForm.apiKey = p.apiKey; settingsForm.model = p.model; activePreset.value = key }
}
async function saveChatSettings() {
  saveSettings({ endpoint: settingsForm.endpoint.trim(), apiKey: settingsForm.apiKey.trim(), model: settingsForm.model.trim() })
  settingsVisible.value = false
  const result = await checkModelAvailable(); modelOnline.value = result.available; modelLabel.value = result.label
  ElMessage.success(result.available ? `已连接：${result.label}` : '已保存')
}

onMounted(async () => {
  const result = await checkModelAvailable(); modelOnline.value = result.available; modelLabel.value = result.label
  if (result.available) ElMessage.success(`AI 已连接：${result.label}`)
  if (!activeConvId.value && conversations.value.length > 0) activeConvId.value = conversations.value[0]!.id
})
</script>

<template>
  <div class="chat-container">
    <el-row :gutter="0" style="height:100%">
      <el-col :span="5" class="chat-sidebar">
        <div class="chat-side-inner">
          <el-button type="primary" @click="createNewConv" class="new-conv-btn" :icon="Plus">新建对话</el-button>
          <div class="model-status-row">
            <div class="model-status"><span :class="['status-dot', modelOnline && !manualOffline ? 'online' : 'offline']"></span>{{ manualOffline ? '离线 · 内置回复' : modelOnline ? modelLabel || '已连接' : '离线 · 内置回复' }}</div>
            <el-button size="small" text @click="openSettings" :icon="Setting" title="API 设置" />
          </div>
          <div class="toggle-row" v-if="modelOnline || manualOffline">
            <span class="toggle-label">{{ manualOffline ? '离线模式' : '在线模式' }}</span>
            <el-switch v-model="manualOffline" size="small" inline-prompt active-text="离线" inactive-text="在线" style="--el-switch-on-color:#909399;--el-switch-off-color:#67c23a" />
          </div>
          <el-divider style="margin:10px 0" />
          <div class="conv-list">
            <div v-for="conv in sortedConvs" :key="conv.id" :class="['conv-item', { active: conv.id === activeConvId }]" @click="selectConv(conv.id)">
              <div class="conv-info"><span class="conv-title">{{ conv.title }}</span><span class="conv-meta">{{ conv.messages.length }} 条 · {{ formatDate(conv.updatedAt) }}</span></div>
              <div class="conv-actions" @click.stop>
                <el-button size="small" text @click="renameConv(conv)"><el-icon :size="14"><Edit /></el-icon></el-button>
                <el-button size="small" text type="danger" @click="deleteConv(conv.id)"><el-icon :size="14"><Delete /></el-icon></el-button>
              </div>
            </div>
            <el-empty v-if="conversations.length === 0" description="暂无对话" :image-size="50" />
          </div>
          <el-divider style="margin:10px 0" />
          <p class="sidebar-hint">💡 快捷提问</p>
          <div class="quick-list">
            <div v-for="q in quickQuestions" :key="q" class="quick-item" @click="clickQuick(q)">{{ q }}</div>
          </div>
        </div>
      </el-col>

      <el-col :span="19" class="chat-main">
        <div v-if="!activeConvId && conversations.length === 0" class="welcome">
          <div class="welcome-icon"><el-icon :size="56"><ChatDotRound /></el-icon></div>
          <h2>你好，我是动力港 AI 助手</h2>
          <p>点击左侧「新建对话」开始，或直接输入问题</p>
          <div class="welcome-tips">
            <div v-for="q in quickQuestions.slice(0, 3)" :key="q" class="welcome-tip" @click="clickQuick(q)">{{ q }}</div>
          </div>
        </div>

        <template v-if="activeConv">
          <div class="chat-body" ref="chatBody">
            <div v-if="activeConv.messages.length === 0" class="welcome" style="padding-top:100px"><h2>新对话</h2><p>输入你的问题开始对话</p></div>
            <div v-for="(msg, i) in activeConv.messages" :key="i" :class="['msg-row', msg.role]">
              <div class="msg-avatar"><el-icon v-if="msg.role==='assistant'" :size="22"><Cpu /></el-icon><el-icon v-else :size="22"><User /></el-icon></div>
              <div class="msg-bubble">
                <div class="msg-content" v-html="formatContent(msg.content) || (sending && i===activeConv.messages.length-1 ? '<span class=typing>思考中...</span>' : '')"></div>
                <div class="msg-actions" v-if="msg.content && msg.role==='assistant' && i===activeConv.messages.length-1 && !sending">
                  <span class="msg-time">{{ msg.time }}</span>
                  <el-button size="small" text @click="copyMessage(msg)" :icon="CopyDocument" title="复制" />
                  <el-button size="small" text @click="regenerateReply" :icon="Refresh" title="重新生成" />
                </div>
                <span class="msg-time" v-else-if="msg.time">{{ msg.time }}</span>
              </div>
            </div>
          </div>
          <div class="chat-input-area">
            <el-input v-model="inputText" placeholder="输入消息，Enter 发送..." :disabled="sending" @keyup.enter="sendMessage()" class="chat-input" size="large">
              <template #prepend v-if="sending">
                <el-button type="danger" @click="stopGeneration" :icon="Close" size="small">停止</el-button>
              </template>
              <template #append>
                <div class="send-btn-wrap" @click="sendMessage()">
                  <div :class="['send-btn', { loading: sending, disabled: !inputText.trim() && !sending }]"><el-icon :size="20"><Promotion /></el-icon></div>
                </div>
              </template>
            </el-input>
          </div>
        </template>

        <div v-if="!activeConvId && conversations.length > 0" class="welcome" style="padding-top:120px"><h2>选择一个对话</h2><p>从左侧列表中点击对话，或新建一个</p></div>
      </el-col>
    </el-row>
  </div>

  <el-dialog v-model="settingsVisible" title="AI 模型设置" width="560px" :close-on-click-modal="false">
    <div class="preset-row">
      <span class="preset-label">快速配置：</span>
      <el-button v-for="(_, key) in PRESETS" :key="key" size="small" :type="activePreset===key?'primary':'default'" @click="applyPreset(key)">{{ {ollama:'Ollama 本地',siliconflow:'硅基流动',deepseek:'DeepSeek',groq:'Groq'}[key]||key }}</el-button>
    </div>
    <el-divider />
    <el-form label-width="80px"><el-form-item label="API 地址"><el-input v-model="settingsForm.endpoint" /></el-form-item><el-form-item label="API Key"><el-input v-model="settingsForm.apiKey" show-password /><div class="form-hint">Key 仅保存在浏览器本地</div></el-form-item><el-form-item label="模型"><el-input v-model="settingsForm.model" /></el-form-item></el-form>
    <div class="tip-box"><p>💡 免费获取 API Key：</p><p>• <strong>硅基流动</strong>：<a href="https://siliconflow.cn" target="_blank">siliconflow.cn</a></p><p>• <strong>DeepSeek</strong>：<a href="https://platform.deepseek.com" target="_blank">platform.deepseek.com</a></p><p>• <strong>Ollama</strong>：本地安装 → <code>ollama run qwen2.5:7b</code></p></div>
    <template #footer><el-button @click="settingsVisible=false">取消</el-button><el-button type="primary" @click="saveChatSettings">保存并连接</el-button></template>
  </el-dialog>
</template>

<style scoped>
.chat-container { height: 100%; padding: 0; background: linear-gradient(180deg, #f8f9ff 0%, #f0f2f8 100%); }
.chat-sidebar { height: 100%; border-right: 1px solid #e8eaf0; background: linear-gradient(180deg, #fafbfd 0%, #f3f4f8 100%); display: flex; flex-direction: column; }
.chat-side-inner { padding: 16px 12px; display: flex; flex-direction: column; height: 100%; overflow: hidden; }
.new-conv-btn { width: 100%; background: linear-gradient(135deg, #667eea, #764ba2) !important; border: none !important; font-weight: 600; height: 40px; border-radius: 10px !important; box-shadow: 0 4px 14px rgba(102,126,234,0.35); }
.new-conv-btn:hover { box-shadow: 0 6px 20px rgba(102,126,234,0.5); transform: translateY(-1px); }
.model-status-row { display: flex; align-items: center; justify-content: space-between; padding: 8px 6px 4px; }
.model-status { font-size: 11px; color: #8c8fa0; display: flex; align-items: center; gap: 6px; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
.status-dot.online { background: #22c55e; box-shadow: 0 0 8px rgba(34,197,94,0.5); animation: pulse-dot 2s infinite; }
.status-dot.offline { background: #c8cad4; }
@keyframes pulse-dot { 0%,100% { box-shadow: 0 0 4px rgba(34,197,94,0.4); } 50% { box-shadow: 0 0 12px rgba(34,197,94,0.8); } }
.toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; }
.toggle-label { font-size: 11px; color: #8c8fa0; }
.conv-list { flex: 1; overflow-y: auto; margin: 0 -4px; padding: 0 4px; }
.conv-item { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; border-radius: 10px; cursor: pointer; transition: all 0.2s; margin-bottom: 3px; border: 1px solid transparent; }
.conv-item:hover { background: #eef0f8; }
.conv-item.active { background: linear-gradient(135deg, #eef2ff, #e0e7ff); border-color: #c7d2fe; box-shadow: 0 2px 8px rgba(99,102,241,0.1); }
.conv-info { flex: 1; min-width: 0; }
.conv-title { display: block; font-size: 13px; color: #2d3142; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.conv-item.active .conv-title { color: #4338ca; }
.conv-meta { display: block; font-size: 11px; color: #b0b4c4; margin-top: 3px; }
.conv-actions { flex-shrink: 0; display: none; gap: 2px; }
.conv-item:hover .conv-actions { display: flex; }
.sidebar-hint { font-size: 12px; color: #6b7094; margin: 6px 0 10px; font-weight: 700; }
.quick-list { display: flex; flex-direction: column; gap: 6px; overflow-y: auto; }
.quick-item { font-size: 12px; color: #4b5068; padding: 10px 12px 10px 14px; border-radius: 10px; background: #fff; cursor: pointer; transition: all 0.2s; border: 1px solid #e8eaf0; position: relative; overflow: hidden; font-weight: 500; }
.quick-item::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; border-radius: 4px; }
.quick-item:nth-child(1)::before { background: #667eea; } .quick-item:nth-child(2)::before { background: #43e97b; } .quick-item:nth-child(3)::before { background: #f59e0b; } .quick-item:nth-child(4)::before { background: #ef4444; } .quick-item:nth-child(5)::before { background: #8b5cf6; }
.quick-item:hover { border-color: #667eea; background: #f8f9ff; transform: translateX(3px); color: #4338ca; box-shadow: 0 2px 8px rgba(102,126,234,0.1); }
.chat-main { height: 100%; display: flex; flex-direction: column; }
.chat-body { flex: 1; overflow-y: auto; padding: 24px 28px; background: radial-gradient(ellipse at top, rgba(99,102,241,0.03) 0%, transparent 60%), radial-gradient(ellipse at bottom right, rgba(67,233,123,0.03) 0%, transparent 50%); }
.chat-input-area { padding: 20px 32px; border-top: 2px solid #eef0f8; background: linear-gradient(0deg, #fff 0%, #fafbfd 100%); }
.chat-input-area :deep(.el-input__wrapper) { border-radius: 28px; padding: 4px 8px 4px 20px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); border: 2px solid #e8eaf0; transition: all 0.25s; }
.chat-input-area :deep(.el-input__wrapper:hover) { border-color: #c7d2fe; }
.chat-input-area :deep(.el-input__wrapper.is-focus) { border-color: #667eea; box-shadow: 0 0 0 3px rgba(102,126,234,0.12); }
.chat-input-area :deep(.el-input__inner) { height: 52px; font-size: 15px; }
.chat-input-area :deep(.el-input-group__append) { padding: 0 8px; background: transparent; }
.chat-input-area :deep(.el-input-group__prepend) { padding: 0 6px; background: transparent; border: none; }
.send-btn-wrap { display: flex; align-items: center; justify-content: center; cursor: pointer; }
.send-btn { width: 44px; height: 44px; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2); display: flex; align-items: center; justify-content: center; color: #fff; transition: all 0.25s; box-shadow: 0 4px 14px rgba(102,126,234,0.4); }
.send-btn:hover { transform: scale(1.08); box-shadow: 0 6px 20px rgba(102,126,234,0.6); }
.send-btn.disabled { background: #e0e0e0; box-shadow: none; cursor: not-allowed; pointer-events: none; }
.send-btn.loading { animation: spin 1s linear infinite; pointer-events: none; opacity: 0.7; }
@keyframes spin { to { transform: rotate(360deg); } }
.welcome { text-align: center; padding: 40px 20px 0; }
.welcome-icon { width: 100px; height: 100px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%); display: flex; align-items: center; justify-content: center; color: #fff; margin: 0 auto 28px; box-shadow: 0 12px 40px rgba(102,126,234,0.3); }
.welcome h2 { font-size: 26px; background: linear-gradient(135deg, #4338ca, #7c3aed); -webkit-background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 10px; }
.welcome p { color: #8c8fa0; margin-bottom: 36px; font-size: 15px; }
.welcome-tips { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
.welcome-tip { padding: 14px 26px; border-radius: 26px; font-size: 15px; cursor: pointer; transition: all 0.25s; font-weight: 500; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
.welcome-tip:nth-child(1) { background: linear-gradient(135deg, #eef2ff, #e0e7ff); color: #4338ca; } .welcome-tip:nth-child(2) { background: linear-gradient(135deg, #ecfdf5, #d1fae5); color: #059669; } .welcome-tip:nth-child(3) { background: linear-gradient(135deg, #fffbeb, #fef3c7); color: #d97706; }
.welcome-tip:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
.msg-row { display: flex; gap: 12px; margin-bottom: 24px; animation: msg-in 0.3s ease-out; }
@keyframes msg-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.msg-row.user { flex-direction: row-reverse; }
.msg-avatar { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: #fff; box-shadow: 0 3px 12px rgba(0,0,0,0.12); }
.msg-row.assistant .msg-avatar { background: linear-gradient(135deg, #667eea, #a78bfa); }
.msg-row.user .msg-avatar { background: linear-gradient(135deg, #10b981, #34d399); }
.msg-bubble { max-width: 72%; }
.msg-row.user .msg-bubble { display: flex; flex-direction: column; align-items: flex-end; }
.msg-content { padding: 12px 18px; border-radius: 16px; font-size: 14px; line-height: 1.75; color: #2d3142; word-break: break-word; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.msg-row.assistant .msg-content { background: #fff; border-top-left-radius: 4px; border: 1px solid #f0f0f8; }
.msg-row.user .msg-content { background: linear-gradient(135deg, #ecfdf5, #d1fae5); border-top-right-radius: 4px; border: 1px solid #a7f3d0; }
.msg-content :deep(table) { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 13px; }
.msg-content :deep(th), .msg-content :deep(td) { border: 1px solid #e0e0e0; padding: 6px 12px; text-align: left; }
.msg-content :deep(th) { background: #f5f5f5; font-weight: 600; }
.msg-content :deep(code) { background: #f0f0f5; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
.msg-content :deep(pre) { background: #1e1e2e; color: #cdd6f4; padding: 14px 18px; border-radius: 10px; overflow-x: auto; margin: 8px 0; }
.msg-content :deep(pre code) { background: none; padding: 0; color: inherit; }
.msg-actions { display: flex; align-items: center; gap: 2px; margin-top: 6px; }
.msg-time { font-size: 11px; color: #b0b4c4; }
.typing { color: #8c8fa0; animation: blink 1.2s infinite; }
@keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }
.preset-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.preset-label { font-size: 13px; color: #4b5068; flex-shrink: 0; font-weight: 600; }
.form-hint { font-size: 11px; color: #b0b4c4; margin-top: 2px; }
.tip-box { background: linear-gradient(135deg, #f8f9ff, #eef2ff); border-radius: 12px; padding: 14px 18px; font-size: 12px; color: #4b5068; line-height: 2; border: 1px solid #e0e7ff; }
.tip-box a { color: #4338ca; font-weight: 600; }
.tip-box code { background: #e0e7ff; padding: 2px 8px; border-radius: 4px; font-size: 11px; color: #4338ca; }
</style>
