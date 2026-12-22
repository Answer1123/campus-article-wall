import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import './style.css'
import NutUI from '@nutui/nutui'
import '@nutui/nutui/dist/style.css' // 导入 nutui 全局样式，使得 Toast 能生效

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

const app = createApp(App)
app.use(pinia)
app.use(NutUI)
app.mount('#app')
