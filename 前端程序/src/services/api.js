import axios from 'axios'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '/api' : 'http://localhost:8080')

const api = axios.create({
  baseURL: API_BASE_URL
})

// 请求拦截器，添加token
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('access_token')
    const url = config?.url || ''
    const isAuthEndpoint = typeof url === 'string' && url.startsWith('/auth/')
    const isAuthLogin = typeof url === 'string' && url === '/auth/jwt/login'
    const isAuthRegister = typeof url === 'string' && url === '/auth/register'
    const isAuthForgotPassword = typeof url === 'string' && url === '/auth/forgot-password'
    const isAuthRequestVerify = typeof url === 'string' && url === '/auth/request-verify-token'
    const isAuthVerify = typeof url === 'string' && url === '/auth/verify'
    const shouldSkipAuthHeader = isAuthLogin || isAuthRegister || isAuthForgotPassword || isAuthRequestVerify || isAuthVerify
    const hasAuthHeader = !!(config?.headers && (config.headers.Authorization || config.headers.authorization))
    if (token && !hasAuthHeader && (!isAuthEndpoint || !shouldSkipAuthHeader)) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器，处理错误
api.interceptors.response.use(
  response => {
    return response.data
  },
  error => {
    if (error.response && error.response.status === 401) {
      const url = error?.config?.url || ''
      const isAuthEndpoint = typeof url === 'string' && url.startsWith('/auth/')
      if (!isAuthEndpoint) {
        localStorage.removeItem('access_token')
      }
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  login: (username, password) => {
    return api.post('/auth/jwt/login',
      `grant_type=password&username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}&scope=&client_id=string&client_secret=********`,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    )
  },
  logout: () => {
    return api.post('/auth/jwt/logout')
  },
  forgotPassword: (email) => {
    return api.post('/auth/forgot-password', { email })
  },
  register: (userData) => {
    return api.post('/auth/register', userData)
  }
}

export const userApi = {
  getCurrentUser: () => {
    return api.get('/users/me')
  },
  getMine: () => {
    return api.get('/users/mine/')
  },
  updateMe: (payload, config) => {
    return api.patch('/users/me', payload, config)
  },
  renameMe: (payload) => {
    return api.post('/users/rename/', payload)
  },
  getUsers: (skip = 0, limit = 100) => {
    return api.get('/users/', { params: { skip, limit } })
  }
}

export const fileApi = {
  uploadImage: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/uploadimage/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

export const itemsApi = {
  list: ({ skip = 0, limit = 100, keyword = '' } = {}) => {
    return api.get('/items/', { params: { skip, limit, keyword } })
  },
  autoRefreshList: (timeTag, { skip = 0, limit = 100, keyword = '' } = {}) => {
    return api.get(`/items/auto-refresh/${encodeURIComponent(timeTag)}`, { params: { skip, limit, keyword } })
  },
  create: (payload) => {
    return api.post('/items/', payload)
  },
  update: (itemId, payload) => {
    return api.post(`/items/put/${encodeURIComponent(itemId)}`, payload)
  },
  listByUser: (userUuid, { keyword = '' } = {}) => {
    return api.get(`/items/users/${encodeURIComponent(userUuid)}`, { params: { keyword } })
  },
  detail: (itemId) => {
    return api.get(`/items/${encodeURIComponent(itemId)}`)
  },
  deleteById: (itemId) => {
    return api.delete(`/deleteitem-byid/${encodeURIComponent(itemId)}`)
  }
}

export const commentsApi = {
  listByItemId: (itemId) => {
    return api.get(`/comments/by-itemid/${encodeURIComponent(itemId)}`)
  },
  autoRefreshByItemId: (itemId, timeTag) => {
    return api.get(`/comments/auto-refresh/by-itemid/${encodeURIComponent(itemId)}/${encodeURIComponent(timeTag)}`)
  },
  create: (itemId, payload) => {
    return api.post(`/comments/${encodeURIComponent(itemId)}`, payload)
  },
  mine: () => {
    return api.get('/comments/mine/')
  },
  delete: (commentId) => {
    return api.delete(`/delete-comment/${encodeURIComponent(commentId)}`)
  }
}

export const resolveBackendAssetUrl = (path) => {
  if (!path || typeof path !== 'string') return ''
  if (/^https?:\/\//i.test(path)) return path
  if (path.startsWith('/')) {
    if (API_BASE_URL === '/api') return path
    try {
      const origin = new URL(API_BASE_URL).origin
      return new URL(path, origin).toString()
    } catch {
      return path
    }
  }
  return path
}

export function apiLogin(formData) {
  return authApi.login(formData.username, formData.password)
}

export default api
