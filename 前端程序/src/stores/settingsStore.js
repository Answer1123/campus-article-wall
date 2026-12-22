import { defineStore } from 'pinia'

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    autoRefreshComments: false,
    commentsCounter: 0,
    autoRefreshArticles: false,
    articlesCounter: 0,
    refreshIntervalMs: 3000
  }),
  persist: {
    key: 'settingsStore',
    storage: localStorage,
    paths: ['autoRefreshComments', 'commentsCounter', 'autoRefreshArticles', 'articlesCounter', 'refreshIntervalMs']
  },
  actions: {
    setRefreshIntervalMs(ms) {
      const n = Number(ms)
      if (!Number.isFinite(n)) return
      const clamped = Math.max(300, Math.min(60000, Math.floor(n)))
      this.refreshIntervalMs = clamped
    },
    incCommentsCounter() {
      this.commentsCounter += 1
    },
    incArticlesCounter() {
      this.articlesCounter += 1
    }
  }
})

