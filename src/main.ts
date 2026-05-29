import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import "./index.less"
import './mock/index.ts'

import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
}

app.use(ElementPlus)
app.use(createPinia())
app.use(router)

// ---- 页面切换进度条 ----
const bar = document.createElement('div')
bar.className = 'page-progress'
document.body.appendChild(bar)

let timer: ReturnType<typeof setTimeout> | null = null
router.beforeEach(() => {
  bar.style.width = '0%'
  bar.style.opacity = '1'
  bar.style.transition = 'none'
  requestAnimationFrame(() => {
    bar.style.width = '60%'
    bar.style.transition = 'width 0.6s ease'
  })
})

router.afterEach(() => {
  bar.style.width = '100%'
  bar.style.transition = 'width 0.25s ease'
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { bar.style.opacity = '0'; bar.style.width = '0%' }, 300)
})

router.onError(() => {
  bar.style.width = '100%'
  bar.style.transition = 'width 0.15s ease'
  bar.style.background = 'var(--danger-color)'
  setTimeout(() => { bar.style.opacity = '0'; bar.style.width = '0%'; bar.style.background = 'var(--primary-color)' }, 500)
})

app.mount('#app')
