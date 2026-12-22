<template>
  <div class="page">
    <nut-navbar title="评论" left-show @click-back="onBack"></nut-navbar>

    <div ref="scrollRef" class="scroll">
      <div class="content">
        <div v-if="loadingItem" class="empty">加载中...</div>
        <div v-else-if="itemErrorText" class="empty">{{ itemErrorText }}</div>
        <div v-else-if="!item" class="empty">未找到文章</div>
        <div v-else class="item-card">
          <nut-image class="cover" :src="assetUrl(item.src)" width="100%" height="160px" fit="cover" radius="10px" />
          <div class="title">{{ item.title }}</div>
          <div class="meta">发布作者：{{ item.owner?.name || '-' }}</div>
        </div>

        <nut-pull-refresh v-if="!settingsStore.autoRefreshComments" v-model="refreshing" @refresh="onRefresh">
          <div v-if="loadingComments" class="empty">加载中...</div>
          <!-- <div v-else-if="commentsErrorText" class="empty">{{ commentsErrorText }}</div> -->
          <div v-else-if="comments.length === 0" class="empty">暂无评论</div>
          <div v-else class="comments">
            <div v-for="c in comments" :key="c.id" class="comment-card">
              <div class="row">
                <nut-image class="avatar" :src="assetUrl(c.owner?.avatar)" width="28px" height="28px" radius="14px" fit="cover" />
                <div class="info">
                  <div class="name">{{ c.owner?.name || '-' }}</div>
                  <div class="time">{{ formatDateTime(c.create_time) }}</div>
                </div>
              </div>
              <div class="body">{{ c.content }}</div>
            </div>
          </div>
        </nut-pull-refresh>

        <div v-else>
          <div v-if="loadingComments" class="empty">加载中...</div>
          <div v-else-if="commentsErrorText" class="empty">{{ commentsErrorText }}</div>
          <div v-else-if="comments.length === 0" class="empty">暂无评论</div>
          <div v-else class="comments">
            <div v-for="c in comments" :key="c.id" class="comment-card">
              <div class="row">
                <nut-image class="avatar" :src="assetUrl(c.owner?.avatar)" width="28px" height="28px" radius="14px" fit="cover" />
                <div class="info">
                  <div class="name">{{ c.owner?.name || '-' }}</div>
                  <div class="time">{{ formatDateTime(c.create_time) }}</div>
                </div>
              </div>
              <div class="body">{{ c.content }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="composer">
      <div class="composer-inner">
        <nut-input
          v-model="draft"
          type="text"
          placeholder="发表评论..."
          :disabled="posting"
          @keyup.enter="submitComment"
        />
        <nut-button type="primary" size="small" :loading="posting" :disabled="!canSubmit" @click="submitComment">
          发送
        </nut-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { commentsApi, itemsApi, resolveBackendAssetUrl } from '../services/api'
import { showToast } from '@nutui/nutui'
import { useSettingsStore } from '../stores/settingsStore'

const props = defineProps({
  itemId: {
    type: [String, Number],
    required: true
  },
  onBack: {
    type: Function,
    default: null
  }
})

const settingsStore = useSettingsStore()
const scrollRef = ref(null)
const refreshing = ref(false)

const item = ref(null)
const loadingItem = ref(false)
const itemError = ref(null)

const comments = ref([])
const loadingComments = ref(false)
const commentsError = ref(null)

const itemErrorText = computed(() => stringifyError(itemError.value))
const commentsErrorText = computed(() => stringifyError(commentsError.value))

const assetUrl = (p) => resolveBackendAssetUrl(p)

const draft = ref('')
const posting = ref(false)
const canSubmit = computed(() => {
  const v = (draft.value || '').trim()
  return !!v && !posting.value
})

const loadItem = async () => {
  loadingItem.value = true
  itemError.value = null
  try {
    const res = await itemsApi.detail(props.itemId)
    item.value = res || null
  } catch (e) {
    itemError.value = e?.response?.data || e?.message || e
  } finally {
    loadingItem.value = false
  }
}

const loadComments = async () => {
  loadingComments.value = true
  commentsError.value = null
  try {
    const list = await commentsApi.listByItemId(props.itemId)
    comments.value = Array.isArray(list) ? list : []
  } catch (e) {
    commentsError.value = e?.response?.data || e?.message || e
  } finally {
    loadingComments.value = false
  }
}

const loadCommentsAuto = async () => {
  loadingComments.value = true
  commentsError.value = null
  try {
    const list = await commentsApi.autoRefreshByItemId(props.itemId, settingsStore.commentsCounter)
    comments.value = Array.isArray(list) ? list : []
  } catch (e) {
    commentsError.value = e?.response?.data || e?.message || e
  } finally {
    loadingComments.value = false
  }
}

const onRefresh = async () => {
  settingsStore.incCommentsCounter()
  await loadComments()
  refreshing.value = false
}

const submitComment = async () => {
  if (!canSubmit.value) return
  posting.value = true
  try {
    const content = (draft.value || '').trim()
    const res = await commentsApi.create(props.itemId, { content, order: 0, hint: '' })
    const list = Array.isArray(res) ? res : null
    if (list) {
      comments.value = list
    } else {
      await loadComments()
    }
    draft.value = ''
    settingsStore.incCommentsCounter()
    if (scrollRef.value) {
      scrollRef.value.scrollTop = scrollRef.value.scrollHeight
    }
    showToast.success('已发表')
  } catch (e) {
    const detail = e?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (e?.message || '发表评论失败')
    showToast.fail(msg)
  } finally {
    posting.value = false
  }
}

let commentsTimer = null

const restartCommentsTimer = () => {
  if (commentsTimer) window.clearInterval(commentsTimer)
  commentsTimer = null
  if (!settingsStore.autoRefreshComments) return
  const ms = Number(settingsStore.refreshIntervalMs) || 3000
  commentsTimer = window.setInterval(async () => {
    settingsStore.incCommentsCounter()
    await loadCommentsAuto()
  }, ms)
}

watch(
  () => [settingsStore.autoRefreshComments, settingsStore.refreshIntervalMs],
  restartCommentsTimer,
  { immediate: true }
)

onMounted(async () => {
  await loadItem()
  await loadComments()
})

onBeforeUnmount(() => {
  if (commentsTimer) window.clearInterval(commentsTimer)
})

const stringifyError = (e) => {
  if (!e) return ''
  if (typeof e === 'string') return e
  try {
    return JSON.stringify(e)
  } catch {
    return String(e)
  }
}

const formatDateTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

const onBack = () => {
  if (props.onBack) props.onBack()
}
</script>

<style scoped>
.page {
  height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
}

.scroll {
  flex: 1;
  overflow: auto;
  -webkit-overflow-scrolling: touch;
}

.content {
  padding: 16px;
  padding-bottom: calc(16px + 64px + env(safe-area-inset-bottom));
}

.empty {
  font-size: 14px;
  color: #666;
  padding: 16px 0;
  text-align: center;
}

.item-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  margin-bottom: 12px;
}

.cover {
  margin-bottom: 10px;
}

.title {
  font-size: 15px;
  font-weight: 600;
  color: #111;
  text-align: left;
  margin-bottom: 6px;
}

.meta {
  font-size: 12px;
  color: #666;
  text-align: left;
}

.comments {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.comment-card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.avatar {
  flex: 0 0 auto;
}

.info {
  min-width: 0;
}

.name {
  font-size: 13px;
  color: #111;
  font-weight: 600;
  text-align: left;
}

.time {
  font-size: 12px;
  color: #666;
  margin-top: 2px;
  text-align: left;
}

.body {
  margin-top: 10px;
  font-size: 13px;
  color: #333;
  line-height: 1.5;
  text-align: left;
}


.composer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #ffffff;
  border-top: 1px solid #eee;
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 20;
}

.composer-inner {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  max-width: 540px;
  margin: 0 auto;
}
</style>
