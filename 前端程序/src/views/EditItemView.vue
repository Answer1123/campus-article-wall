<template>
  <div class="page">
    <nut-navbar title="修改文章" left-show @click-back="onBack"></nut-navbar>

    <div class="scroll">
      <div class="content">
        <div v-if="loadingItem" class="empty">加载中...</div>
        <div v-else-if="errorText" class="empty">{{ errorText }}</div>

        <template v-else>
          <div class="card">
            <nut-form>
              <nut-form-item label="文章标题">
                <nut-input v-model="title" type="text" placeholder="请输入标题" />
              </nut-form-item>
              <nut-form-item label="简介">
                <nut-input v-model="description" type="text" placeholder="请输入简介" />
              </nut-form-item>
            </nut-form>
          </div>

          <div class="card">
            <div class="section-title">封面图片</div>
            <input ref="coverInputRef" class="file-input" type="file" accept="image/*" @change="onPickCover" />
            <div class="row">
              <nut-button size="small" type="primary" :loading="uploadingCover" @click="openCoverPicker">选择封面</nut-button>
              <nut-button size="small" plain :disabled="!coverSrc" @click="clearCover">清除</nut-button>
            </div>
            <nut-image
              v-if="coverSrc"
              class="cover-preview"
              :src="assetUrl(coverSrc)"
              width="100%"
              height="180px"
              fit="cover"
              radius="10px"
            />
          </div>

          <div class="card">
            <div class="section-title">正文</div>
            <input ref="contentImageInputRef" class="file-input" type="file" accept="image/*" @change="onPickPartImage" />
            <div class="row">
              <nut-button size="small" type="primary" @click="addTextPart">添加文本</nut-button>
              <nut-button size="small" plain @click="addImagePart">添加图片</nut-button>
            </div>
            <div v-if="parts.length === 0" class="empty-parts">暂无内容</div>
            <div v-else class="parts">
              <div v-for="(p, idx) in parts" :key="p.id" class="part">
                <div class="part-head">
                  <div class="part-title">{{ p.type === 'img' ? `图片块 ${idx + 1}` : `文本块 ${idx + 1}` }}</div>
                  <div class="part-head-actions">
                    <nut-button
                      v-if="p.type === 'text'"
                      size="small"
                      plain
                      :disabled="!canMoveTextUp(idx)"
                      @click="moveTextUp(idx)"
                    >
                      上移
                    </nut-button>
                    <nut-button
                      v-if="p.type === 'text'"
                      size="small"
                      plain
                      :disabled="!canMoveTextDown(idx)"
                      @click="moveTextDown(idx)"
                    >
                      下移
                    </nut-button>
                    <nut-button size="small" type="danger" plain @click="confirmDeletePart(idx)">删除</nut-button>
                  </div>
                </div>

                <textarea v-if="p.type === 'text'" v-model="p.value" class="textarea" placeholder="请输入内容"></textarea>

                <template v-else>
                  <div class="part-actions">
                    <button class="upload-link" type="button" :disabled="uploadingPartId === p.id" @click="openImagePicker(p.id)">
                      {{ uploadingPartId === p.id ? '上传中...' : (p.value ? '更换图片' : '上传图片') }}
                    </button>
                    <button v-if="p.value" class="upload-link" type="button" @click="clearImage(p.id)">移除图片</button>
                  </div>

                  <nut-image
                    v-if="p.value"
                    class="part-image"
                    :src="assetUrl(p.value)"
                    width="100%"
                    height="160px"
                    fit="cover"
                    radius="10px"
                  />
                </template>
              </div>
            </div>
          </div>

          <div class="card">
            <nut-button block type="primary" :loading="submitting" @click="submit">保存修改</nut-button>
          </div>
        </template>
      </div>
    </div>

    <nut-dialog
      v-model:visible="deleteDialogVisible"
      title="确认删除"
      content="确认删除该内容块吗？"
      @ok="doDeletePart"
      @cancel="cancelDeletePart"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { showToast } from '@nutui/nutui'
import { fileApi, itemsApi, resolveBackendAssetUrl } from '../services/api'

const props = defineProps({
  itemId: {
    type: [String, Number],
    required: true
  },
  onBack: {
    type: Function,
    default: null
  },
  onSaved: {
    type: Function,
    default: null
  }
})

const title = ref('')
const description = ref('')
const coverSrc = ref('')

const parts = ref([])
const uploadingCover = ref(false)
const uploadingPartId = ref(null)
const activePartId = ref(null)
const submitting = ref(false)

const loadingItem = ref(false)
const error = ref(null)

const deleteDialogVisible = ref(false)
const pendingDeleteIndex = ref(null)

const coverInputRef = ref(null)
const contentImageInputRef = ref(null)

const assetUrl = (p) => resolveBackendAssetUrl(p)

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

const createTextPart = (seed) => ({
  id: seed?.id || `${Date.now()}_${Math.random().toString(16).slice(2)}`,
  type: 'text',
  value: seed?.value || ''
})

const createImagePart = (seed) => ({
  id: seed?.id || `${Date.now()}_${Math.random().toString(16).slice(2)}`,
  type: 'img',
  value: seed?.value || ''
})

const parsePartsFromContent = (raw) => {
  const content = typeof raw === 'string' ? raw : ''
  if (!content.trim()) return [createTextPart()]
  const re = /!\[[^\]]*\]\(([^)]+)\)/g
  const pieces = []
  let lastIndex = 0
  let m
  while ((m = re.exec(content)) !== null) {
    const start = m.index
    const end = re.lastIndex
    const before = content.slice(lastIndex, start)
    if (before.trim()) pieces.push({ type: 'text', value: before.trim() })
    const url = m[1]
    if (url && url.trim()) pieces.push({ type: 'img', value: url.trim() })
    lastIndex = end
  }
  const after = content.slice(lastIndex)
  if (after.trim()) pieces.push({ type: 'text', value: after.trim() })

  const out = []
  for (const p of pieces) {
    if (p.type === 'text') {
      const t = String(p.value || '').trim()
      if (t) out.push(createTextPart({ value: t }))
      continue
    }
    if (p.type === 'img') {
      const img = String(p.value || '').trim()
      if (img) out.push(createImagePart({ value: img }))
    }
  }
  return out.length > 0 ? out : [createTextPart()]
}

const loadItem = async () => {
  loadingItem.value = true
  error.value = null
  try {
    const it = await itemsApi.detail(props.itemId)
    title.value = it?.title || ''
    description.value = it?.description || ''
    coverSrc.value = it?.src || ''
    parts.value = parsePartsFromContent(it?.content)
  } catch (e) {
    error.value = e?.response?.data || e?.message || e
  } finally {
    loadingItem.value = false
  }
}

watch(
  () => props.itemId,
  async () => {
    await loadItem()
  }
)

onMounted(async () => {
  await loadItem()
})

const openCoverPicker = () => {
  coverInputRef.value?.click?.()
}

const onPickCover = async (e) => {
  const file = e?.target?.files?.[0] || null
  if (!file) return
  uploadingCover.value = true
  try {
    const res = await fileApi.uploadImage(file)
    const src = res?.src
    if (typeof src === 'string' && src) {
      coverSrc.value = src
      showToast.success('封面已上传')
    } else {
      showToast.fail('上传失败')
    }
  } catch (err) {
    const detail = err?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (err?.message || '上传失败')
    showToast.fail(msg)
  } finally {
    uploadingCover.value = false
    if (coverInputRef.value) coverInputRef.value.value = ''
  }
}

const clearCover = () => {
  coverSrc.value = ''
  if (coverInputRef.value) coverInputRef.value.value = ''
}

const addTextPart = () => {
  parts.value = [...(parts.value || []), createTextPart()]
}

const addImagePart = () => {
  const p = createImagePart()
  parts.value = [...(parts.value || []), p]
  openImagePicker(p.id)
}

const openImagePicker = (partId) => {
  activePartId.value = partId
  contentImageInputRef.value?.click?.()
}

const onPickPartImage = async (e) => {
  const file = e?.target?.files?.[0] || null
  if (!file) return
  const id = activePartId.value
  if (!id) return
  uploadingPartId.value = id
  try {
    const res = await fileApi.uploadImage(file)
    const src = res?.src
    if (typeof src === 'string' && src) {
      const idx = (parts.value || []).findIndex(p => p?.id === id)
      if (idx >= 0) parts.value[idx].value = src
      showToast.success('图片已上传')
    } else {
      showToast.fail('上传失败')
    }
  } catch (err) {
    const detail = err?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (err?.message || '上传失败')
    showToast.fail(msg)
  } finally {
    uploadingPartId.value = null
    activePartId.value = null
    if (contentImageInputRef.value) contentImageInputRef.value.value = ''
  }
}

const clearImage = (partId) => {
  const idx = (parts.value || []).findIndex(p => p?.id === partId)
  if (idx >= 0) parts.value[idx].value = ''
}

const canMoveTextUp = (idx) => {
  const list = parts.value || []
  if (!Array.isArray(list)) return false
  if (idx <= 0 || idx >= list.length) return false
  const cur = list[idx]
  const prev = list[idx - 1]
  return cur?.type === 'text' && prev?.type === 'img'
}

const canMoveTextDown = (idx) => {
  const list = parts.value || []
  if (!Array.isArray(list)) return false
  if (idx < 0 || idx >= list.length - 1) return false
  const cur = list[idx]
  return cur?.type === 'text'
}

const moveTextUp = (idx) => {
  if (!canMoveTextUp(idx)) return
  const next = [...(parts.value || [])]
  const tmp = next[idx - 1]
  next[idx - 1] = next[idx]
  next[idx] = tmp
  parts.value = next
}

const moveTextDown = (idx) => {
  if (!canMoveTextDown(idx)) return
  const next = [...(parts.value || [])]
  const tmp = next[idx + 1]
  next[idx + 1] = next[idx]
  next[idx] = tmp
  parts.value = next
}

const confirmDeletePart = (idx) => {
  pendingDeleteIndex.value = idx
  deleteDialogVisible.value = true
}

const cancelDeletePart = () => {
  deleteDialogVisible.value = false
  pendingDeleteIndex.value = null
}

const doDeletePart = () => {
  const idx = pendingDeleteIndex.value
  if (typeof idx !== 'number') {
    cancelDeletePart()
    return
  }
  const next = (parts.value || []).filter((_, i) => i !== idx)
  parts.value = next.length > 0 ? next : [createTextPart()]
  cancelDeletePart()
}

const submit = async () => {
  if (submitting.value) return
  const t = (title.value || '').trim()
  const d = (description.value || '').trim()
  if (!t) {
    showToast.fail('请输入标题')
    return
  }
  if (!d) {
    showToast.fail('请输入简介')
    return
  }
  submitting.value = true
  try {
    const blocks = []
    for (const p of (parts.value || [])) {
      const v = String(p?.value || '').trim()
      if (!v) continue
      if (p?.type === 'text') blocks.push(v)
      if (p?.type === 'img') blocks.push(`![image](${v})`)
    }
    const finalContent = blocks.join('\n\n').trim() || null
    const payload = {
      title: t,
      description: d,
      src: coverSrc.value || null,
      price: 0,
      vipPrice: 0,
      content: finalContent
    }
    await itemsApi.update(props.itemId, payload)
    showToast.success('已保存')
    if (props.onSaved) props.onSaved()
  } catch (err) {
    const detail = err?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (err?.message || '保存失败')
    showToast.fail(msg)
  } finally {
    submitting.value = false
  }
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
  margin-bottom: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #111;
  margin-bottom: 10px;
  text-align: left;
}

.row {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 10px;
}

.cover-preview {
  margin-top: 6px;
}

.empty-parts {
  font-size: 13px;
  color: #666;
  padding: 6px 2px 0;
  text-align: left;
}

.parts {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.part {
  border: 1px solid #eee;
  border-radius: 10px;
  padding: 10px;
}

.part-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.part-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.part-title {
  font-size: 13px;
  font-weight: 600;
  color: #111;
  text-align: left;
}

.textarea {
  width: 100%;
  min-height: 140px;
  resize: none;
  border: 1px solid #e6e6e6;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  line-height: 1.6;
  outline: none;
  box-sizing: border-box;
}

.part-actions {
  margin-top: 10px;
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.upload-link {
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0;
  color: #1677ff;
  font-size: 13px;
}

.upload-link:disabled {
  opacity: 0.5;
}

.part-image {
  margin-top: 10px;
}

.file-input {
  display: none;
}
</style>
