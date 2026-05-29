// AI 助手 API - 支持多后端

const STORAGE_KEY = 'ai_chat_settings'

export interface ChatSettings {
  endpoint: string
  apiKey: string
  model: string
}

// 预设后端
export const PRESETS: Record<string, ChatSettings> = {
  ollama: {
    endpoint: 'http://localhost:11434/v1/chat/completions',
    apiKey: '',
    model: 'qwen2.5:7b',
  },
  siliconflow: {
    endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
    apiKey: '',
    model: 'Qwen/Qwen2.5-7B-Instruct',
  },
  deepseek: {
    endpoint: '/api/ai/chat/completions',
    apiKey: '',
    model: 'deepseek-reasoner',
  },
  groq: {
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    apiKey: '',
    model: 'llama-3.3-70b-versatile',
  },
}

export function loadSettings(): ChatSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return { endpoint: '', apiKey: '', model: '' }
}

export function saveSettings(s: ChatSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export async function sendChatMessage(
  messages: ChatMessage[],
  onChunk?: (text: string) => void
): Promise<string> {
  const settings = loadSettings()

  // 优先级：已保存的配置 > Ollama 本地
  const endpoint = settings.endpoint || PRESETS.ollama!.endpoint
  const model = settings.model || PRESETS.ollama!.model
  const apiKey = settings.apiKey || PRESETS.ollama!.apiKey

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, stream: !!onChunk, temperature: 0.7, max_tokens: 2048 }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(errText || `HTTP ${res.status}`)
  }

  if (onChunk && res.body) {
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let full = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
      for (const line of lines) {
        const data = line.slice(6)
        if (data === '[DONE]') continue
        try {
          const json = JSON.parse(data)
          const content = json.choices?.[0]?.delta?.content || ''
          if (content) { full += content; onChunk(full) }
        } catch {}
      }
    }
    return full
  }

  const json = await res.json()
  return json.choices?.[0]?.message?.content || ''
}

export async function checkModelAvailable(): Promise<{ available: boolean; label: string }> {
  const settings = loadSettings()
  const endpoint = settings.endpoint || PRESETS.ollama!.endpoint

  // Ollama 本地检测
  if (endpoint.includes('11434')) {
    try {
      const res = await fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(2000) })
      if (res.ok) return { available: true, label: 'Ollama 本地' }
    } catch {}
  }

  // 远程 API 检测（有 Key 就认为可用，避免额外请求）
  if (settings.apiKey && settings.endpoint) {
    return { available: true, label: settings.model || '远程模型' }
  }

  return { available: false, label: '' }
}
