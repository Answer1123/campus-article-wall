import { defineStore } from 'pinia'
import { itemsApi } from '../services/api'

export const useArticlesStore = defineStore('articles2', {
  state: () => ({
    all: [],
    lastUpdatedAt: 0,
    loading: false,
    error: null
  }),
  persist: {
    key: 'articlesStore2',
    storage: localStorage,
    paths: ['all', 'lastUpdatedAt']
  },
  getters: {
    mine: (state) => {
      return (userUuid) => state.all.filter(a => a?.owner_id === userUuid)
    }
  },
  actions: {
    async fetchList({ skip = 0, limit = 100, keyword = '' } = {}) {
      this.loading = true
      this.error = null
      try {
        const list = await itemsApi.list({ skip, limit, keyword })
        this.all = Array.isArray(list) ? list : []
        this.lastUpdatedAt = Date.now()
        return this.all
      } catch (e) {
        this.error = e?.response?.data || e?.message || '加载失败'
        throw e
      } finally {
        this.loading = false
      }
    },
    async fetchAutoRefresh(timeTag, { skip = 0, limit = 100, keyword = '' } = {}) {
      this.loading = true
      this.error = null
      try {
        const list = await itemsApi.autoRefreshList(timeTag, { skip, limit, keyword })
        this.all = Array.isArray(list) ? list : []
        this.lastUpdatedAt = Date.now()
        return this.all
      } catch (e) {
        this.error = e?.response?.data || e?.message || '刷新失败'
        throw e
      } finally {
        this.loading = false
      }
    }
  }
})
