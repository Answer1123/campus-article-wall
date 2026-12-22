<template>
  <div class="page">
    <nut-navbar title="文章详情" left-show @click-back="onBack"></nut-navbar>

    <div class="scroll">
      <div class="content">
        <div v-if="loading" class="empty">加载中...</div>
        <div v-else-if="errorText" class="empty">{{ errorText }}</div>
        <div v-else-if="!item" class="empty">未找到文章</div>
        <div v-else class="card">
          <nut-image
            class="cover previewable"
            :src="assetUrl(item.src)"
            width="100%"
            height="180px"
            fit="cover"
            radius="10px"
            @click="openPreview(item.src)"
          />
          <div class="title-row">
            <div class="title">{{ item.title || '未命名' }}</div>
            <button v-if="canEdit" class="edit-btn" type="button" @click="openEdit" aria-label="修改文章">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm2.92 2.33H5v-.92l9.06-9.06.92.92L5.92 19.58ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"
                />
              </svg>
            </button>
          </div>
          <div class="meta">
            <span class="author">{{ item.owner?.name || '-' }}</span>
            <span class="dot">·</span>
            <span class="date">{{ formatDateTime(item.create_time) }}</span>
          </div>
          <div v-if="item.description" class="desc">{{ item.description }}</div>

          <div v-if="contentParts.length > 0" class="article">
            <template v-for="(p, idx) in contentParts" :key="idx">
              <div v-if="p.type === 'text'" class="text">{{ p.value }}</div>
              <nut-image
                v-else
                class="inline-image previewable"
                :src="assetUrl(p.value)"
                width="100%"
                height="auto"
                fit="contain"
                radius="10px"
                @click="openPreview(p.value)"
              />
            </template>
          </div>

          <div v-else-if="item.content" class="article">
            <div class="text">{{ item.content }}</div>
          </div>

          <div v-if="Array.isArray(item.images) && item.images.length > 0" class="images">
            <div class="images-title">内容图片</div>
            <div class="images-grid">
              <nut-image
                v-for="img in item.images"
                :key="img.id || img.url"
                class="grid-image previewable"
                :src="assetUrl(img.url)"
                width="100%"
                height="120px"
                fit="cover"
                radius="10px"
                @click="openPreview(img.url)"
              />
            </div>
          </div>

          <div class="actions">
            <nut-button block type="primary" @click="openComments">查看评论</nut-button>
          </div>
        </div>
      </div>
    </div>

    <nut-popup
      v-model:visible="previewVisible"
      position="center"
      :overlay-style="{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }"
      :style="{ width: '100vw', height: '100vh', background: 'transparent' }"
    >
      <div class="preview">
        <div class="preview-top">
          <div class="preview-count">{{ previewIndex + 1 }} / {{ previewSrcList.length }}</div>
          <button class="icon-btn" type="button" @click="closePreview" aria-label="关闭">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7a1 1 0 1 0-1.41 1.42L10.59 12l-4.9 4.89a1 1 0 1 0 1.41 1.42L12 13.41l4.89 4.9a1 1 0 0 0 1.42-1.41L13.41 12l4.9-4.89a1 1 0 0 0-.01-1.4Z"
              />
            </svg>
          </button>
        </div>

        <div class="preview-stage">
          <div class="preview-nav">
            <button class="icon-btn" type="button" :disabled="previewIndex <= 0" @click="prevImage" aria-label="上一张">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M15.5 5.5a1 1 0 0 1 0 1.4L10.4 12l5.1 5.1a1 1 0 1 1-1.4 1.4l-5.8-5.8a1 1 0 0 1 0-1.4l5.8-5.8a1 1 0 0 1 1.4 0Z" />
              </svg>
            </button>
            <button class="icon-btn" type="button" :disabled="previewIndex >= previewSrcList.length - 1" @click="nextImage" aria-label="下一张">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M8.5 18.5a1 1 0 0 1 0-1.4l5.1-5.1-5.1-5.1a1 1 0 1 1 1.4-1.4l5.8 5.8a1 1 0 0 1 0 1.4l-5.8 5.8a1 1 0 0 1-1.4 0Z" />
              </svg>
            </button>
          </div>

          <img
            v-if="currentPreviewSrc"
            class="preview-img"
            :src="currentPreviewSrc"
            :style="{ transform: `rotate(${previewRotate}deg) scale(${previewScale})` }"
            alt=""
          />
        </div>

        <div class="preview-toolbar">
          <button class="icon-btn" type="button" @click="rotateLeft" aria-label="逆时针旋转">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 5V2L7 6l5 4V7c2.76 0 5 2.24 5 5a5 5 0 0 1-5 5 5 5 0 0 1-4.9-4H6.02A7 7 0 0 0 12 19a7 7 0 0 0 0-14Z"
              />
            </svg>
          </button>
          <button class="icon-btn" type="button" @click="rotateRight" aria-label="顺时针旋转">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 5V2l5 4-5 4V7a5 5 0 0 0-5 5 5 5 0 0 0 5 5 5 5 0 0 0 4.9-4h2.08A7 7 0 0 1 12 19a7 7 0 0 1 0-14Z"
              />
            </svg>
          </button>
          <button class="icon-btn" type="button" @click="zoomOut" aria-label="缩小">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M11 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0-2a7 7 0 0 0 0 14c1.5 0 2.9-.47 4.04-1.27l3.61 3.6a1 1 0 0 0 1.41-1.41l-3.6-3.61A6.96 6.96 0 0 0 18 11a7 7 0 0 0-7-7Zm-3 6a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H8Z" />
            </svg>
          </button>
          <button class="icon-btn" type="button" @click="zoomIn" aria-label="放大">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M11 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0-2a7 7 0 0 0 0 14c1.5 0 2.9-.47 4.04-1.27l3.61 3.6a1 1 0 0 0 1.41-1.41l-3.6-3.61A6.96 6.96 0 0 0 18 11a7 7 0 0 0-7-7Zm-1 5a1 1 0 0 0 0 2H9a1 1 0 1 0 0 2h1a1 1 0 1 0 2 0v-1h1a1 1 0 1 0 0-2h-1V9a1 1 0 0 0-2 0v1h0Z" />
            </svg>
          </button>
          <button class="icon-btn" type="button" @click="resetTransform" aria-label="重置">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 6a6 6 0 0 1 5.65 4h-1.9a1 1 0 0 0 0 2h3.5a1 1 0 0 0 1-1V7.5a1 1 0 0 0-2 0v1.37A8 8 0 1 0 20 12a1 1 0 1 0-2 0 6 6 0 1 1-6-6Z"
              />
            </svg>
          </button>
        </div>
      </div>
    </nut-popup>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { itemsApi, resolveBackendAssetUrl } from '../services/api'
import { useUserStore } from '../stores/userStore'

const props = defineProps({
  itemId: {
    type: [String, Number],
    required: true
  },
  refreshTag: {
    type: [String, Number],
    default: 0
  },
  onBack: {
    type: Function,
    default: null
  },
  onOpenComments: {
    type: Function,
    default: null
  },
  onOpenEdit: {
    type: Function,
    default: null
  }
})

const userStore = useUserStore()
const item = ref(null)
const loading = ref(false)
const error = ref(null)
const previewVisible = ref(false)
const previewIndex = ref(0)
const previewSrcList = ref([])
const previewScale = ref(1)
const previewRotate = ref(0)

const errorText = computed(() => stringifyError(error.value))
const assetUrl = (p) => resolveBackendAssetUrl(p)

const load = async () => {
  loading.value = true
  error.value = null
  try {
    const res = await itemsApi.detail(props.itemId)
    item.value = res || null
  } catch (e) {
    error.value = e?.response?.data || e?.message || e
  } finally {
    loading.value = false
  }
}

watch(
  () => props.itemId,
  async () => {
    await load()
  }
)

watch(
  () => props.refreshTag,
  async () => {
    await load()
  }
)

onMounted(async () => {
  await load()
})

const canEdit = computed(() => {
  const my = userStore.user?.uuid
  const owner = item.value?.owner_id
  return !!my && !!owner && String(my) === String(owner)
})

const contentParts = computed(() => {
  const raw = item.value?.content
  if (typeof raw !== 'string' || !raw.trim()) return []
  const re = /!\[[^\]]*\]\(([^)]+)\)/g
  const parts = []
  let lastIndex = 0
  let m
  while ((m = re.exec(raw)) !== null) {
    const start = m.index
    const end = re.lastIndex
    const before = raw.slice(lastIndex, start)
    if (before.trim()) parts.push({ type: 'text', value: before.trim() })
    const url = m[1]
    if (url && url.trim()) parts.push({ type: 'img', value: url.trim() })
    lastIndex = end
  }
  const after = raw.slice(lastIndex)
  if (after.trim()) parts.push({ type: 'text', value: after.trim() })
  return parts
})

const buildPreviewSrcList = () => {
  const list = []
  const cover = item.value?.src
  if (typeof cover === 'string' && cover) list.push(assetUrl(cover))

  for (const p of (contentParts.value || [])) {
    if (p?.type !== 'img') continue
    const v = p?.value
    if (typeof v === 'string' && v) list.push(assetUrl(v))
  }

  const imgs = item.value?.images
  if (Array.isArray(imgs)) {
    for (const img of imgs) {
      const v = img?.url
      if (typeof v === 'string' && v) list.push(assetUrl(v))
    }
  }

  const deduped = []
  const seen = new Set()
  for (const src of list) {
    if (seen.has(src)) continue
    seen.add(src)
    deduped.push(src)
  }
  return deduped
}

const openPreview = (rawSrc) => {
  const src = assetUrl(rawSrc)
  const srcList = buildPreviewSrcList()
  previewSrcList.value = srcList
  previewIndex.value = Math.max(0, srcList.indexOf(src))
  previewScale.value = 1
  previewRotate.value = 0
  previewVisible.value = true
}

const closePreview = () => {
  previewVisible.value = false
}

const currentPreviewSrc = computed(() => {
  const list = previewSrcList.value
  const idx = previewIndex.value
  if (!Array.isArray(list) || list.length === 0) return ''
  if (idx < 0 || idx >= list.length) return ''
  return list[idx]
})

const prevImage = () => {
  if (previewIndex.value <= 0) return
  previewIndex.value -= 1
  resetTransform()
}

const nextImage = () => {
  if (previewIndex.value >= previewSrcList.value.length - 1) return
  previewIndex.value += 1
  resetTransform()
}

const rotateLeft = () => {
  previewRotate.value -= 90
}

const rotateRight = () => {
  previewRotate.value += 90
}

const zoomIn = () => {
  previewScale.value = Math.min(6, Number(previewScale.value || 1) + 0.25)
}

const zoomOut = () => {
  previewScale.value = Math.max(0.25, Number(previewScale.value || 1) - 0.25)
}

const resetTransform = () => {
  previewScale.value = 1
  previewRotate.value = 0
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

const stringifyError = (e) => {
  if (!e) return ''
  if (typeof e === 'string') return e
  try {
    return JSON.stringify(e)
  } catch {
    return String(e)
  }
}

const openComments = () => {
  if (props.onOpenComments) props.onOpenComments({ id: props.itemId })
}

const openEdit = () => {
  if (!canEdit.value) return
  if (props.onOpenEdit) props.onOpenEdit({ id: props.itemId })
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
  padding-bottom: calc(16px + env(safe-area-inset-bottom));
}

.empty {
  font-size: 14px;
  color: #666;
  padding: 16px 0;
  text-align: center;
}

.card {
  background: #fff;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.cover {
  margin-bottom: 12px;
}

.title {
  font-size: 18px;
  font-weight: 700;
  color: #111;
  line-height: 1.4;
  text-align: left;
  margin-bottom: 8px;
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.edit-btn {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 2px;
  color: #1677ff;
  line-height: 0;
  flex: 0 0 auto;
}

.edit-btn svg {
  width: 20px;
  height: 20px;
  display: block;
}

.meta {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666;
  font-size: 12px;
  text-align: left;
  margin-bottom: 10px;
}

.dot {
  opacity: 0.7;
}

.desc {
  font-size: 14px;
  color: #444;
  line-height: 1.6;
  text-align: left;
  padding: 10px 12px;
  background: #fafafa;
  border-radius: 10px;
  margin-bottom: 12px;
  white-space: pre-wrap;
  word-break: break-word;
}

.article {
  text-align: left;
}

.text {
  font-size: 15px;
  color: #222;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  margin: 10px 0;
}

.inline-image {
  margin: 10px 0;
}

.previewable {
  cursor: pointer;
}

.previewable:active {
  opacity: 0.85;
}

.preview {
  width: 100%;
  height: 100%;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.preview-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  color: #fff;
}

.preview-count {
  font-size: 13px;
}

.preview-stage {
  flex: 1;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-img {
  max-width: 92vw;
  max-height: 72vh;
  object-fit: contain;
  transition: transform 120ms ease;
}

.preview-nav {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  pointer-events: auto;
}

.preview-toolbar {
  padding: 12px;
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.icon-btn {
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(0, 0, 0, 0.25);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.icon-btn svg {
  width: 20px;
  height: 20px;
  display: block;
}

.icon-btn:disabled {
  opacity: 0.35;
}

.images {
  margin-top: 14px;
}

.images-title {
  font-size: 14px;
  font-weight: 600;
  color: #111;
  text-align: left;
  margin-bottom: 10px;
}

.images-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.actions {
  margin-top: 14px;
}
</style>
