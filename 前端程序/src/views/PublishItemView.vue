<template>
  <div class="page">
    <nut-navbar title="发布文章" left-show @click-back="onBack"></nut-navbar>

    <div class="scroll">
      <div class="content">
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
            <nut-button
              size="small"
              plain
              :disabled="!coverPreviewUrl && !coverSrc"
              @click="clearCover"
            >
              清除
            </nut-button>
          </div>
          <nut-image
            v-if="coverPreviewUrl || coverSrc"
            class="cover-preview"
            :src="coverPreviewUrl || assetUrl(coverSrc)"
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
            <nut-button size="small" type="primary" @click="addPart">
              添加内容
            </nut-button>
          </div>
          <div v-if="parts.length === 0" class="empty-parts">暂无内容</div>
          <div v-else class="parts">
            <div v-for="(p, idx) in parts" :key="p.id" class="part">
              <div class="part-head">
                <div class="part-title">内容块 {{ idx + 1 }}</div>
                <nut-button size="small" type="danger" plain @click="confirmDeletePart(idx)">删除</nut-button>
              </div>

              <textarea v-model="p.text" class="textarea" placeholder="请输入内容"></textarea>

              <div class="part-actions">
                <button class="upload-link" type="button" :disabled="uploadingPartId === p.id" @click="openPartImagePicker(p.id)">
                  {{ uploadingPartId === p.id ? '上传中...' : (p.imageSrc ? '更换图片' : '上传图片') }}
                </button>
                <button v-if="p.imageSrc" class="upload-link" type="button" @click="clearPartImage(p.id)">移除图片</button>
              </div>

              <nut-image
                v-if="p.imageSrc"
                class="part-image"
                :src="assetUrl(p.imageSrc)"
                width="100%"
                height="160px"
                fit="cover"
                radius="10px"
              />
            </div>
          </div>
        </div>

        <div class="card">
          <nut-button block type="primary" :loading="submitting" :disabled="!canSubmit" @click="submit">
            提交
          </nut-button>
        </div>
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
import { computed, onBeforeUnmount, ref } from 'vue'
import { showToast } from '@nutui/nutui'
import { fileApi, itemsApi, resolveBackendAssetUrl } from '../services/api'

const props = defineProps({
  onBack: {
    type: Function,
    default: null
  },
  onPublished: {
    type: Function,
    default: null
  }
})

const title = ref('')
const description = ref('')
const coverSrc = ref('')
const coverPreviewUrl = ref('')
const pickedCoverFile = ref(null)
const uploadingCover = ref(false)

const submitting = ref(false)
const uploadingPartId = ref(null)
const activePartId = ref(null)
const deleteDialogVisible = ref(false)
const pendingDeleteIndex = ref(null)

const coverInputRef = ref(null)
const contentImageInputRef = ref(null)

const assetUrl = (p) => resolveBackendAssetUrl(p)

const createPart = () => ({
  id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
  text: '',
  imageSrc: ''
})

const parts = ref([createPart()])

const canSubmit = computed(() => {
  return !submitting.value
})

const openCoverPicker = () => {
  coverInputRef.value?.click?.()
}

const clearCover = () => {
  if (coverPreviewUrl.value) URL.revokeObjectURL(coverPreviewUrl.value)
  coverPreviewUrl.value = ''
  coverSrc.value = ''
  pickedCoverFile.value = null
  if (coverInputRef.value) coverInputRef.value.value = ''
}

const onPickCover = async (e) => {
  const file = e?.target?.files?.[0] || null
  if (!file) return
  pickedCoverFile.value = file
  if (coverPreviewUrl.value) URL.revokeObjectURL(coverPreviewUrl.value)
  coverPreviewUrl.value = URL.createObjectURL(file)
  uploadingCover.value = true
  try {
    const res = await fileApi.uploadImage(file)
    coverSrc.value = res?.src || ''
    showToast.success('封面已上传')
  } catch (err) {
    const detail = err?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (err?.message || '上传失败')
    showToast.fail(msg)
  } finally {
    uploadingCover.value = false
  }
}

const addPart = () => {
  parts.value = [...(parts.value || []), createPart()]
}

const openPartImagePicker = (partId) => {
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
      if (idx >= 0) {
        parts.value[idx].imageSrc = src
      }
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

const clearPartImage = (partId) => {
  const idx = (parts.value || []).findIndex(p => p?.id === partId)
  if (idx >= 0) {
    parts.value[idx].imageSrc = ''
  }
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
  parts.value = next.length > 0 ? next : [createPart()]
  cancelDeletePart()
}

const submit = async () => {
  if (!canSubmit.value) return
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
      const text = String(p?.text || '').trim()
      const img = String(p?.imageSrc || '').trim()
      if (text) blocks.push(text)
      if (img) blocks.push(`![image](${img})`)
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
    await itemsApi.create(payload)
    showToast.success('发布成功')
    if (props.onPublished) props.onPublished()
  } catch (err) {
    const detail = err?.response?.data?.detail
    const msg = (typeof detail === 'string' && detail) ? detail : (err?.message || '发布失败')
    showToast.fail(msg)
  } finally {
    submitting.value = false
  }
}

const onBack = () => {
  if (props.onBack) props.onBack()
}

onBeforeUnmount(() => {
  if (coverPreviewUrl.value) URL.revokeObjectURL(coverPreviewUrl.value)
})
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

.textarea {
  width: 100%;
  min-height: 180px;
  resize: none;
  border: 1px solid #e6e6e6;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  line-height: 1.6;
  outline: none;
  box-sizing: border-box;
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

.part-title {
  font-size: 13px;
  font-weight: 600;
  color: #111;
  text-align: left;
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
