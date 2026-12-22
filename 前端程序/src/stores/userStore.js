import { defineStore } from 'pinia'
import { authApi, userApi } from '../services/api'

const createEmptyUser = () => ({
  id: null,
  uuid: null,
  name: null,
  email: null,
  avatar: null,
  create_time: null,
  modify_time: null,
  items: [],
  comments: [],
  is_active: false,
  is_superuser: false,
  is_verified: false
})

export const useUserStore = defineStore('user', {
  state: () => ({
    isLogin: false,
    token: null,
    postLoginTarget: null,
    lastActivePage: 'all',
    user: createEmptyUser(),
    loading: false,
    error: null
  }),
  persist: {
    key: 'userStore',
    storage: localStorage,
    paths: ['isLogin', 'token', 'user', 'lastActivePage']
  },
  getters: {
    isLoggedIn: (state) => state.isLogin,
    currentUser: (state) => state.user
  },
  actions: {
    resetSession() {
      localStorage.removeItem('access_token')
      localStorage.removeItem('userStore')
      this.isLogin = false
      this.token = null
      this.postLoginTarget = null
      this.user = createEmptyUser()
      this.loading = false
      this.error = null
    },
    async initSession() {
      const token = localStorage.getItem('access_token')
      if (!token) {
        this.isLogin = false
        this.token = null
        this.user = createEmptyUser()
        return
      }

      this.isLogin = true
      this.token = token
      try {
        await this.fetchUserInfo()
      } catch (e) {
        localStorage.removeItem('access_token')
        this.isLogin = false
        this.token = null
        this.user = createEmptyUser()
      }
    },
    setPostLoginTarget(target) {
      this.postLoginTarget = target
    },
    clearPostLoginTarget() {
      this.postLoginTarget = null
    },
    setLastActivePage(page) {
      const v = typeof page === 'string' ? page : ''
      if (!v) return
      this.lastActivePage = v
    },
    async login(username, password) {
      this.loading = true
      this.error = null
      try {
        const response = await authApi.login(username, password)
        const token = response.access_token
        localStorage.setItem('access_token', token)
        if (!this.postLoginTarget) {
          this.postLoginTarget = this.lastActivePage || 'profile'
        }
        this.isLogin = true
        this.token = token
        await this.fetchUserInfo()
        return response
      } catch (error) {
        this.error = error.response?.data || error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    async logout() {
      this.loading = true
      try {
        await authApi.logout()
      } catch (error) {
        console.error('登出失败:', error)
      } finally {
        this.resetSession()
        this.loading = false
      }
    },
    async fetchUserInfo() {
      this.loading = true
      try {
        const userInfo = await userApi.getMine()
        this.user = { ...this.user, ...userInfo }
        return userInfo
      } catch (error) {
        this.error = error.response?.data || error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    checkAuth() {
      const token = localStorage.getItem('access_token')
      if (token) {
        this.isLogin = true
        this.token = token
        this.fetchUserInfo()
      }
    },
    async updateProfile(payload) {
      this.loading = true
      this.error = null
      try {
        const normalized = {
          name: payload?.name ?? this.user?.name ?? '',
          avatar: payload?.avatar ?? this.user?.avatar ?? null
        }
        await userApi.renameMe(normalized)
        const latest = await userApi.getMine()
        this.user = { ...this.user, ...latest }
        return latest
      } catch (error) {
        this.error = error.response?.data || error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    async requestPasswordReset() {
      this.loading = true
      this.error = null
      try {
        const email = this.user?.email
        if (!email) {
          throw new Error('缺少邮箱信息')
        }
        return await authApi.forgotPassword(email)
      } catch (error) {
        this.error = error.response?.data || error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    async register(email, password) {
      this.loading = true
      this.error = null
      try {
        return await authApi.register({
          email,
          password,
          is_active: true,
          is_superuser: false,
          is_verified: false
        })
      } catch (error) {
        this.error = error.response?.data || error.message
        throw error
      } finally {
        this.loading = false
      }
    },
    async registerAndLogin(email, password) {
      await this.register(email, password)
      this.setPostLoginTarget('profile')
      return await this.login(email, password)
    }
  }
})
