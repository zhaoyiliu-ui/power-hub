// 表单草稿自动保存
import { watch, type Ref } from 'vue'

export function useFormDraft(key: string, form: Ref<any> | any, autoSave = true) {
  // 恢复草稿
  function restore(): any | null {
    try {
      const raw = localStorage.getItem(`draft_${key}`)
      if (raw) return JSON.parse(raw)
    } catch { /* ignore */ }
    return null
  }

  // 清除草稿
  function clear() {
    localStorage.removeItem(`draft_${key}`)
  }

  // 保存草稿
  function save(data?: any) {
    try {
      localStorage.setItem(`draft_${key}`, JSON.stringify(data || form))
    } catch { /* quota exceeded */ }
  }

  // 自动监听
  if (autoSave) {
    let timer: ReturnType<typeof setTimeout> | null = null
    const source = form && typeof form === 'object' && 'value' in form ? form : { value: form }
    watch(source as Ref<any>, (val) => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        try { localStorage.setItem(`draft_${key}`, JSON.stringify(val)) } catch { /* */ }
      }, 500)
    }, { deep: true })
  }

  return { restore, save, clear }
}
