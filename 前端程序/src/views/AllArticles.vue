<template>
  <div class="page">
    <nut-navbar title="所有文章"></nut-navbar>
    <div class="search-bar">
      <nut-searchbar v-model="searchKeyword" placeholder="搜索文章标题或内容" @search="onSearch" @clear="onClearSearch" />
    </div>
    <div ref="scrollRef" class="scroll" @scroll="onScroll">
      <div class="content">
        <nut-pull-refresh v-if="!settingsStore.autoRefreshArticles" v-model="refreshing" @refresh="onRefresh">
          <div v-if="articlesStore.loading" class="empty">加载中...</div>
          <div v-else-if="errorText" class="empty">{{ errorText }}</div>
          <div v-else-if="visibleArticles.length === 0" class="empty">{{ emptyText }}</div>
          <div v-else class="cards">
            <div v-for="it in visibleArticles" :key="it.id" class="article-card clickable-card" role="button" @click="openDetail(it)">
              <nut-image class="cover" :src="assetUrl(it.src)" width="100%" height="160px" fit="cover" radius="10px" />
              <div class="main">
                <div class="title">{{ it.title }}</div>
                <div class="subtitle">
                  发布作者：
                  <span class="author-link" role="button" @click.stop="openUser(it)">{{ it.owner?.name || '-' }}</span>
                </div>
                <div class="excerpt">{{ it.description || it.content || '' }}</div>
              </div>
              <div class="footer">
                <div class="left">
                  <button class="avatar-btn" type="button" @click.stop="openUser(it)" aria-label="查看作者文章">
                    <nut-image class="avatar" :src="assetUrl(it.owner?.avatar)" width="24px" height="24px" radius="12px" fit="cover" />
                  </button>
                  <span class="date">{{ formatDate(it.create_time) }}</span>
                </div>
                <div class="right">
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
                  <span class="more" aria-hidden="true">...</span>
                </div>
              </div>
            </div>
          </div>
        </nut-pull-refresh>

        <div v-else>
          <div v-if="articlesStore.loading" class="empty">加载中...</div>
          <div v-else-if="errorText" class="empty">{{ errorText }}</div>
          <div v-else-if="visibleArticles.length === 0" class="empty">{{ emptyText }}</div>
          <div v-else class="cards">
            <div v-for="it in visibleArticles" :key="it.id" class="article-card clickable-card" role="button" @click="openDetail(it)">
              <nut-image class="cover" :src="assetUrl(it.src)" width="100%" height="160px" fit="cover" radius="10px" />
              <div class="main">
                <div class="title">{{ it.title }}</div>
                <div class="subtitle">
                  发布作者：
                  <span class="author-link" role="button" @click.stop="openUser(it)">{{ it.owner?.name || '-' }}</span>
                </div>
                <div class="excerpt">{{ it.description || it.content || '' }}</div>
              </div>
              <div class="footer">
                <div class="left">
                  <button class="avatar-btn" type="button" @click.stop="openUser(it)" aria-label="查看作者文章">
                    <nut-image class="avatar" :src="assetUrl(it.owner?.avatar)" width="24px" height="24px" radius="12px" fit="cover" />
                  </button>
                  <span class="date">{{ formatDate(it.create_time) }}</span>
                </div>
                <div class="right">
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
                  <span class="more" aria-hidden="true">...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useArticlesStore } from '../stores/articlesStore'
import { useSettingsStore } from '../stores/settingsStore'
import { resolveBackendAssetUrl } from '../services/api'

const props = defineProps({
  onOpenComments: {
    type: Function,
    default: null
  },
  onOpenDetail: {
    type: Function,
    default: null
  },
  onOpenUser: {
    type: Function,
    default: null
  }
})

const articlesStore = useArticlesStore()
const settingsStore = useSettingsStore()

const scrollRef = ref(null)
const refreshing = ref(false)
const searchKeyword = ref('')
let searchTimer = null

const articles = computed(() => Array.isArray(articlesStore.all) ? articlesStore.all : [])
const keywordTrim = computed(() => searchKeyword.value.trim())
const visibleArticles = computed(() => {
  const list = articles.value
  const keyword = keywordTrim.value.toLowerCase()
  if (!keyword) return list
  return list.filter(it => {
    const title = String(it?.title || '').toLowerCase()
    const content = String(it?.content || '').toLowerCase()
    const desc = String(it?.description || '').toLowerCase()
    const ownerName = String(it?.owner?.name || '').toLowerCase()
    return title.includes(keyword) || content.includes(keyword) || desc.includes(keyword) || ownerName.includes(keyword)
  })
})
const emptyText = computed(() => keywordTrim.value ? '无匹配结果' : '暂无文章')
const errorText = computed(() => {
  const e = articlesStore.error
  if (!e) return ''
  if (typeof e === 'string') return e
  try {
    return JSON.stringify(e)
  } catch {
    return String(e)
  }
})

const STORAGE_KEY = 'scroll_all_articles'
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

const onSearch = async () => {
  if (searchTimer) window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(async () => {
    try {
      const keyword = keywordTrim.value
      await articlesStore.fetchList({ keyword })
      localStorage.setItem(STORAGE_KEY, '0')
      if (scrollRef.value) scrollRef.value.scrollTop = 0
    } catch (e) {
    }
  }, 300)
}

const onClearSearch = async () => {
  searchKeyword.value = ''
  try {
    await articlesStore.fetchList({ keyword: '' })
    localStorage.setItem(STORAGE_KEY, '0')
    if (scrollRef.value) scrollRef.value.scrollTop = 0
  } catch (e) {
  }
}

onMounted(async () => {
  try {
    await articlesStore.fetchList()
  } catch (e) {
  }
  await restoreScroll()
})

onBeforeUnmount(() => {
  if (scrollSaveTimer) window.clearTimeout(scrollSaveTimer)
  if (searchTimer) window.clearTimeout(searchTimer)
})

const onRefresh = async () => {
  settingsStore.incArticlesCounter()
  try {
    await articlesStore.fetchList()
  } catch (e) {
  }
  refreshing.value = false
}

const assetUrl = (p) => resolveBackendAssetUrl(p)

const openComments = (it) => {
  if (!it) return
  if (props.onOpenComments) props.onOpenComments(it)
}

const openDetail = (it) => {
  if (!it) return
  if (props.onOpenDetail) props.onOpenDetail(it)
}

const openUser = (it) => {
  if (!it) return
  const userId = it?.owner_id ?? it?.owner?.uuid ?? it?.owner?.id ?? null
  if (!userId) return
  const userName = it?.owner?.name || ''
  if (props.onOpenUser) props.onOpenUser({ userId, userName })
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
  padding: 8px 12px;
  background: #fff;
  border-bottom: 1px solid #eee;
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

.title {
  font-size: 15px;
  font-weight: 600;
  color: #111;
  margin-bottom: 6px;
}

.subtitle {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.excerpt {
  font-size: 13px;
  color: #333;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f1f1f1;
}

.left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.avatar {
  flex: 0 0 auto;
}

.avatar-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  cursor: pointer;
  line-height: 0;
}

.author-link {
  color: #1677ff;
  cursor: pointer;
  user-select: none;
}

.author-link:active,
.avatar-btn:active {
  opacity: 0.85;
}

.date {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
}

.right {
  display: flex;
  align-items: center;
  gap: 10px;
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

.more {
  letter-spacing: 2px;
  font-weight: 700;
}

</style>
