<template>
  <div class="page">
    <nut-navbar title="我的评论"></nut-navbar>
    <div class="search-bar">
      <nut-searchbar v-model="searchKeyword" placeholder="搜索评论内容" @clear="onClearSearch" />
    </div>
    <div class="content">
      <div v-if="loading" class="empty">加载中...</div>
      <div v-else-if="errorText" class="empty">{{ errorText }}</div>
      <div v-else-if="comments.length === 0" class="empty">{{ emptyText }}</div>
      <div v-else class="cards">
        <div v-for="c in comments" :key="c.id" class="comment-card">
          <div class="top">
            <div class="top-left">
              <nut-image class="avatar" :src="assetUrl(c.owner?.avatar)" width="32px" height="32px" radius="16px" fit="cover" />
              <div class="title-wrap">
                <div class="item-title">{{ getItemTitle(c) }}</div>
                <div class="time">{{ formatDateTime(c.create_time) }}</div>
              </div>
            </div>

            <nut-button
              type="danger"
              size="small"
              plain
              :loading="deletingId === c.id"
              :disabled="deletingId === c.id"
              @click="confirmDelete(c)"
            >
              删除
            </nut-button>
          </div>

          <div class="body">{{ c.content }}</div>
        </div>
      </div>
    </div>

    <nut-dialog
      v-model:visible="deleteDialogVisible"
      title="确认删除"
      :content="deleteDialogContent"
      @ok="doDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { showToast } from '@nutui/nutui'
import { commentsApi, itemsApi, resolveBackendAssetUrl } from '../services/api'

const loading = ref(false)
const error = ref(null)
const deletingId = ref(null)
const deleteDialogVisible = ref(false)
const pendingDeleteComment = ref(null)
const searchKeyword = ref('')

const rawComments = ref([])
const itemTitleMap = ref({})

const keywordTrim = computed(() => searchKeyword.value.trim())
const comments = computed(() => {
  const list = Array.isArray(rawComments.value) ? rawComments.value : []
  const keyword = keywordTrim.value.toLowerCase()
  if (!keyword) return list
  return list.filter(c => {
    const content = String(c?.content || '').toLowerCase()
    const title = String(getItemTitle(c) || '').toLowerCase()
    return content.includes(keyword) || title.includes(keyword)
  })
})

const emptyText = computed(() => keywordTrim.value ? '无匹配结果' : '暂无评论')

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

const assetUrl = (p) => resolveBackendAssetUrl(p)

const getItemId = (c) => {
  return c?.item_id ?? c?.itemId ?? c?.item?.id ?? c?.item?.item_id ?? null
}

const getItemTitle = (c) => {
  const direct = c?.item_title ?? c?.itemTitle ?? c?.item?.title ?? null
  if (typeof direct === 'string' && direct) return direct
  const id = getItemId(c)
  if (!id) return '文章'
  const map = itemTitleMap.value || {}
  const hit = map[String(id)]
  return hit || '文章'
}

const loadComments = async () => {
  loading.value = true
  error.value = null
  try {
    const list = await commentsApi.mine()
    rawComments.value = Array.isArray(list) ? list : []
    await loadItemTitlesForComments(rawComments.value)
  } catch (e) {
    error.value = e?.response?.data || e?.message || e
  } finally {
    loading.value = false
  }
}

const loadItemTitlesForComments = async (list) => {
  if (!Array.isArray(list) || list.length === 0) return
  const existing = itemTitleMap.value || {}
  const ids = []
  const seen = new Set()

  for (const c of list) {
    const id = getItemId(c)
    if (!id) continue
    const key = String(id)
    if (existing[key]) continue
    if (seen.has(key)) continue
    seen.add(key)
    ids.push(id)
  }

  if (ids.length === 0) return

  const pairs = await Promise.all(
    ids.map(async (id) => {
      try {
        const item = await itemsApi.detail(id)
        const title = item?.title
        return [String(id), typeof title === 'string' && title ? title : '文章']
      } catch {
        return [String(id), '文章']
      }
    })
  )

  const next = { ...(itemTitleMap.value || {}) }
  for (const [k, v] of pairs) next[k] = v
  itemTitleMap.value = next
}

const deleteDialogContent = computed(() => '确认删除这条评论吗？')

const confirmDelete = (c) => {
  if (!c?.id) return
  pendingDeleteComment.value = c
  deleteDialogVisible.value = true
}

const cancelDelete = () => {
  deleteDialogVisible.value = false
  pendingDeleteComment.value = null
}

const onClearSearch = () => {
  searchKeyword.value = ''
}

const doDelete = async () => {
  const c = pendingDeleteComment.value
  if (!c?.id) {
    cancelDelete()
    return
  }

  deletingId.value = c.id
  try {
    await commentsApi.delete(c.id)
    rawComments.value = (Array.isArray(rawComments.value) ? rawComments.value : []).filter(x => x?.id !== c.id)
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

const formatDateTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const yy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${yy}-${mm}-${dd} ${hh}:${mi}`
}

onMounted(async () => {
  await loadComments()
})
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f5f5;
}

.search-bar {
  padding: 8px 12px;
  background: #fff;
  border-bottom: 1px solid #eee;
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

.comment-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.top-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.avatar {
  flex: 0 0 auto;
}

.title-wrap {
  min-width: 0;
}

.item-title {
  font-size: 14px;
  font-weight: 600;
  color: #111;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 260px;
}

.time {
  margin-top: 2px;
  font-size: 12px;
  color: #666;
  text-align: left;
}

.body {
  margin-top: 10px;
  font-size: 13px;
  color: #333;
  line-height: 1.5;
  text-align: left;
}
</style>
