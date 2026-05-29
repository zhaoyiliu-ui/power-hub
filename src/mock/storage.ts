// localStorage 持久化工具

export function loadData<T>(key: string, defaults: T): T {
  try {
    const raw = localStorage.getItem(`mock_${key}`)
    if (raw) return JSON.parse(raw)
  } catch { /* 解析失败用默认数据 */ }
  return defaults
}

export function saveData<T>(key: string, data: T): void {
  try {
    localStorage.setItem(`mock_${key}`, JSON.stringify(data))
  } catch { /* 存储满或其他错误，静默失败 */ }
}
