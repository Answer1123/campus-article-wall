<template>
  <div class="page">
    <nut-navbar title="我的文章"></nut-navbar>
    <div class="search-bar">
      <nut-input
        v-model="keyword"
        type="text"
        placeholder="搜索标题/内容/评论"
        clearable
        @keyup.enter="onSearch"
      />
      <nut-button size="small" type="primary" :loading="searching" @click="onSearch">搜索</nut-button>
      <nut-button size="small" type="success" @click="openPublish">发布文章</nut-button>
    </div>
    <div ref="scrollRef" class="scroll" @scroll="onScroll">
      <div class="content">
        <nut-pull-refresh v-if="!settingsStore.autoRefreshArticles" v-model="refreshing" @refresh="onRefresh">
          <div v-if="loading" class="empty">加载中...</div>
          <div v-else-if="errorText" class="empty">{{ errorText }}</div>
          <div v-else-if="displayItems.length === 0" class="empty">暂无文章</div>
          <div v-else class="cards">
            <div v-for="it in displayItems" :key="it.id" class="article-card clickable-card" role="button" @click="openDetail(it)">
              <nut-image class="cover" :src="assetUrl(it.src)" width="100%" height="160px" fit="cover" radius="10px" />
              <div class="main">
                <div class="header">
                  <div class="title">{{ it.title || '未命名' }}</div>
                  <nut-button
                    type="danger"
                    size="small"
                    plain
                    :loading="deletingId === it.id"
                    :disabled="deletingId === it.id"
                    @click.stop="confirmDelete(it)"
                  >
                    删除
                  </nut-button>
                </div>
                <div class="meta">
                  <span class="commenter">评论发表人：{{ getLatestCommenter(it.id) }}</span>
                  <span class="dot">·</span>
                  <span class="date">{{ formatDate(it.create_time) }}</span>
                </div>
              </div>

              <div class="footer">
                <span class="stat">
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                    />
                  </svg>
                  {{ Number(it.star || 0) }}
                </span>
                <span class="stat clickable" role="button" @click.stop="openComments(it)">
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M6.75 3h10.5C19.32 3 21 4.68 21 6.75v6.5C21 15.32 19.32 17 17.25 17H11.5l-3.85 3.3A.75.75 0 0 1 6.4 19.73L6.86 17H6.75C4.68 17 3 15.32 3 13.25v-6.5C3 4.68 4.68 3 6.75 3Z"
                    />
                  </svg>
                  {{ Number(it.comment_count || 0) }}
                </span>
              </div>
            </div>
          </div>
        </nut-pull-refresh>

        <div v-else>
          <div v-if="loading" class="empty">加载中...</div>
          <div v-else-if="errorText" class="empty">{{ errorText }}</div>
          <div v-else-if="displayItems.length === 0" class="empty">暂无文章</div>
          <div v-else class="cards">
            <div v-for="it in displayItems" :key="it.id" class="article-card clickable-card" role="button" @click="openDetail(it)">
              <nut-image class="cover" :src="assetUrl(it.src)" width="100%" height="160px" fit="cover" radius="10px" />
              <div class="main">
                <div class="header">
                  <div class="title">{{ it.title || '未命名' }}</div>
                  <nut-button
                    type="danger"
                    size="small"
                    plain
                    :loading="deletingId === it.id"
                    :disabled="deletingId === it.id"
                    @click.stop="confirmDelete(it)"
                  >
                    删除
                  </nut-button>
                </div>
                <div class="meta">
                  <span class="commenter">评论发表人：{{ getLatestCommenter(it.id) }}</span>
                  <span class="dot">·</span>
                  <span class="date">{{ formatDate(it.create_time) }}</span>
                </div>
              </div>

              <div class="footer">
                <span class="stat">
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                    />
                  </svg>
                  {{ Number(it.star || 0) }}
                </span>
                <span class="stat clickable" role="button" @click.stop="openComments(it)">
                  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M6.75 3h10.5C19.32 3 21 4.68 21 6.75v6.5C21 15.32 19.32 17 17.25 17H11.5l-3.85 3.3A.75.75 0 0 1 6.4 19.73L6.86 17H6.75C4.68 17 3 15.32 3 13.25v-6.5C3 4.68 4.68 3 6.75 3Z"
                    />
                  </svg>
                  {{ Number(it.comment_count || 0) }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <nut-dialog
      v-model:visible="deleteDialogVisible"
      title="确认删除"
      content="确认删除这篇文章吗？"
      @ok="doDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from '../stores/userStore'
import { useSettingsStore } from '../stores/settingsStore'
import { showToast } from '@nutui/nutui'
import { commentsApi, itemsApi, resolveBackendAssetUrl } from '../services/api'

const props = defineProps({
  onOpenComments: {
    type: Function,
    default: null
  },
  onOpenDetail: {
    type: Function,
    default: null
  },
  onOpenPublish: {
    type: Function,
    default: null
  }
})

const userStore = useUserStore()
const settingsStore = useSettingsStore()

const scrollRef = ref(null)
const refreshing = ref(false)
const userUuid = computed(() => userStore.user?.uuid || '')

const keyword = ref('')
const loading = ref(false)
const searching = ref(false)
const error = ref(null)
const deletingId = ref(null)
const deleteDialogVisible = ref(false)
const pendingDeleteItem = ref(null)
const allItems = ref([])
const displayItems = ref([])
const commentsCache = ref({})
const latestCommenterMap = ref({})

const errorText = computed(() => {
  const e = error.value
  if (!e) return ''
  if (typeof e === 'string') return e
  try {
    return JSON.stringify(e)
  } catch {
    return String(e)
  }
})

const STORAGE_KEY = 'scroll_my_articles'
let scrollSaveTimer = null

const onScroll = (e) => {
  if (scrollSaveTimer) window.clearTimeout(scrollSaveTimer)
  scrollSaveTimer = window.setTimeout(() => {
    const top = e?.target?.scrollTop ?? 0
    localStorage.setItem(STORAGE_KEY, String(top))
  }, 120)
}

const restoreScroll = async () => {
  await nextTick()
  const v = Number(localStorage.getItem(STORAGE_KEY) || 0)
  if (!Number.isFinite(v)) return
  if (scrollRef.value) scrollRef.value.scrollTop = v
}

onMounted(async () => {
  await ensureLoaded()
  await restoreScroll()
})

onBeforeUnmount(() => {
  if (scrollSaveTimer) window.clearTimeout(scrollSaveTimer)
})

const onRefresh = async () => {
  settingsStore.incArticlesCounter()
  await ensureLoaded(true)
  refreshing.value = false
}

watch(
  () => userUuid.value,
  async (v) => {
    if (!v) return
    await ensureLoaded()
  }
)

watch(
  () => settingsStore.articlesCounter,
  async () => {
    if (!settingsStore.autoRefreshArticles) return
    await ensureLoaded(true)
  }
)

const ensureLoaded = async (force = false) => {
  if (!userUuid.value) return
  if (!force && Array.isArray(allItems.value) && allItems.value.length > 0) return
  loading.value = true
  error.value = null
  try {
    const list = await itemsApi.listByUser(userUuid.value, { keyword: '' })
    allItems.value = Array.isArray(list) ? list : []
    displayItems.value = allItems.value
    await prefetchLatestCommenters(displayItems.value)
  } catch (e) {
    error.value = e?.response?.data || e?.message || e
  } finally {
    loading.value = false
  }
}

const onSearch = async () => {
  const q = (keyword.value || '').trim()
  searching.value = true
  try {
    await runSearch(q)
  } finally {
    searching.value = false
  }
}

const runSearch = async (q) => {
  if (!q) {
    displayItems.value = allItems.value
    await prefetchLatestCommenters(displayItems.value)
    return
  }

  const lower = q.toLowerCase()
  const matchIds = new Set()

  for (const it of allItems.value) {
    const title = String(it?.title || '').toLowerCase()
    const content = String(it?.content || '').toLowerCase()
    const desc = String(it?.description || '').toLowerCase()
    if (title.includes(lower) || content.includes(lower) || desc.includes(lower)) {
      matchIds.add(it.id)
    }
  }

  const needCheck = allItems.value.filter(it => it?.id && !matchIds.has(it.id))
  await findMatchesInComments(needCheck, lower, matchIds)

  displayItems.value = allItems.value.filter(it => matchIds.has(it?.id))
  await prefetchLatestCommenters(displayItems.value)
}

const findMatchesInComments = async (items, lower, matchIds) => {
  const batchSize = 5
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize)
    const tasks = batch.map(async (it) => {
      const itemId = it?.id
      if (!itemId) return
      const key = String(itemId)
      let list = commentsCache.value[key]
      if (!Array.isArray(list)) {
        try {
          const fetched = await commentsApi.listByItemId(itemId)
          list = Array.isArray(fetched) ? fetched : []
          commentsCache.value = { ...(commentsCache.value || {}), [key]: list }
        } catch {
          list = []
        }
      }

      for (const c of list) {
        const content = String(c?.content || '').toLowerCase()
        const name = String(c?.owner?.name || '').toLowerCase()
        if (content.includes(lower) || name.includes(lower)) {
          matchIds.add(itemId)
          return
        }
      }
    })
    await Promise.all(tasks)
  }
}

const assetUrl = (p) => resolveBackendAssetUrl(p)

const getLatestCommenter = (itemId) => {
  if (!itemId) return '-'
  const hit = (latestCommenterMap.value || {})[String(itemId)]
  return hit || '-'
}

const prefetchLatestCommenters = async (items) => {
  if (!Array.isArray(items) || items.length === 0) return
  const map = latestCommenterMap.value || {}
  const targets = items.filter(it => {
    const id = it?.id
    if (!id) return false
    if (map[String(id)]) return false
    const count = Number(it?.comment_count || 0)
    return count > 0
  })

  const batchSize = 5
  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize)
    const tasks = batch.map(async (it) => {
      const id = it?.id
      if (!id) return
      const key = String(id)
      let list = (commentsCache.value || {})[key]
      if (!Array.isArray(list)) {
        try {
          const fetched = await commentsApi.listByItemId(id)
          list = Array.isArray(fetched) ? fetched : []
          commentsCache.value = { ...(commentsCache.value || {}), [key]: list }
        } catch {
          list = []
        }
      }

      if (!Array.isArray(list) || list.length === 0) return

      let latest = list[0]
      for (const c of list) {
        if (!c?.create_time) continue
        if (!latest?.create_time) {
          latest = c
          continue
        }
        if (String(c.create_time) > String(latest.create_time)) latest = c
      }

      const name = latest?.owner?.name
      if (typeof name === 'string' && name) {
        latestCommenterMap.value = { ...(latestCommenterMap.value || {}), [key]: name }
      }
    })
    await Promise.all(tasks)
  }
}

const openComments = (it) => {
  if (!it?.id) return
  if (props.onOpenComments) props.onOpenComments(it)
}

const openDetail = (it) => {
  if (!it?.id) return
  if (props.onOpenDetail) props.onOpenDetail(it)
}

const openPublish = () => {
  if (props.onOpenPublish) props.onOpenPublish()
}

const confirmDelete = (it) => {
  if (!it?.id) return
  pendingDeleteItem.value = it
  deleteDialogVisible.value = true
}

const cancelDelete = () => {
  deleteDialogVisible.value = false
  pendingDeleteItem.value = null
}

const doDelete = async () => {
  const it = pendingDeleteItem.value
  if (!it?.id) {
    cancelDelete()
    return
  }

  deletingId.value = it.id
  try {
    await itemsApi.deleteById(it.id)
    allItems.value = (allItems.value || []).filter(x => x?.id !== it.id)
    displayItems.value = (displayItems.value || []).filter(x => x?.id !== it.id)
    const key = String(it.id)
    const nextMap = { ...(latestCommenterMap.value || {}) }
    delete nextMap[key]
    latestCommenterMap.value = nextMap
    const nextCache = { ...(commentsCache.value || {}) }
    delete nextCache[key]
    commentsCache.value = nextCache
    showToast.success('已删除')
  } catch (e) {
    const detail = e?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (e?.message || '删除失败')
    showToast.fail(msg)
  } finally {
    deletingId.value = null
    cancelDelete()
  }
}

const formatDate = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const yy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}
</script>

<style scoped>
.page {
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
}

.search-bar {
  display: flex;
  gap: 10px;
  padding: 12px 16px 0;
  background: #f5f5f5;
  align-items: center;
}

.scroll {
  flex: 1;
  overflow: auto;
  -webkit-overflow-scrolling: touch;
}

.content {
  padding: 16px;
  padding-bottom: calc(16px + 56px + env(safe-area-inset-bottom));
}

.empty {
  font-size: 14px;
  color: #666;
  padding: 16px 0;
  text-align: center;
}

.cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.article-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.clickable-card {
  cursor: pointer;
}

.clickable-card:active {
  opacity: 0.85;
}

.cover {
  margin-bottom: 10px;
}

.main {
  text-align: left;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.title {
  font-size: 15px;
  font-weight: 600;
  color: #111;
  line-height: 1.3;
  flex: 1 1 auto;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.meta {
  margin-top: 8px;
  font-size: 12px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot {
  opacity: 0.7;
}

.footer {
  display: flex;
  gap: 14px;
  align-items: center;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f1f1f1;
  color: #666;
  font-size: 12px;
}

.stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.clickable {
  cursor: pointer;
  user-select: none;
}

.icon {
  width: 16px;
  height: 16px;
  display: block;
}

</style>
