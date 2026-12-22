<template>
  <div class="simple-uploader">
    <div class="row">
      <input class="file-input" type="file" accept="image/*" @change="onSelectFile" />
      <div class="mode">压缩：{{ compress ? '开启' : '关闭' }}</div>
    </div>

    <div v-if="selectedFile" class="meta">
      <div>已选择：{{ selectedFile.name }}（{{ formatBytes(selectedFile.size) }}）</div>
      <div v-if="compressing">压缩中...</div>
    </div>

    <div class="panes">
      <div class="pane">
        <div class="pane-title">原图</div>
        <div v-if="originalUrl" class="pane-body">
          <img class="preview-img" :src="originalUrl" alt="original" />
        </div>
        <div v-else class="empty">请选择一张图片</div>
      </div>

      <div class="pane">
        <div class="pane-title">压缩结果</div>
        <div class="pane-body" v-if="originalUrl">
          <template v-if="compress">
            <a v-if="compressedUrl" class="link" :href="compressedUrl" target="_blank" rel="noreferrer">
              压缩后图片链接（{{ compressedMeta }}）
            </a>
            <div v-else class="empty">压缩中或压缩失败</div>
          </template>
          <template v-else>
            <img class="preview-img" :src="originalUrl" alt="same-as-original" />
          </template>
        </div>
        <div v-else class="empty">请选择一张图片</div>
      </div>
    </div>

    <div v-if="errorText" class="error">{{ errorText }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount, watch } from 'vue'
import { compressImage } from '../utils/compress'

const props = defineProps({
  compress: {
    type: Boolean,
    default: false
  }
})

const selectedFile = ref(null)
const originalUrl = ref('')
const compressedUrl = ref('')
const compressedSize = ref(0)
const compressing = ref(false)
const errorText = ref('')

const compressedMeta = computed(() => {
  if (!compressedSize.value) return ''
  return formatBytes(compressedSize.value)
})

const cleanupUrl = (urlRef) => {
  if (urlRef.value) URL.revokeObjectURL(urlRef.value)
  urlRef.value = ''
}

onBeforeUnmount(() => {
  cleanupUrl(originalUrl)
  cleanupUrl(compressedUrl)
})

const onSelectFile = (e) => {
  errorText.value = ''
  cleanupUrl(originalUrl)
  cleanupUrl(compressedUrl)
  compressedSize.value = 0

  const file = e.target.files?.[0] || null
  selectedFile.value = file
  if (file) {
    originalUrl.value = URL.createObjectURL(file)
  }
}

const refreshCompression = async () => {
  cleanupUrl(compressedUrl)
  compressedSize.value = 0

  if (!props.compress) return
  if (!selectedFile.value) return

  compressing.value = true
  try {
    const file = selectedFile.value
    const compressedFile = await compressImage(file)
    compressedSize.value = compressedFile.size
    compressedUrl.value = URL.createObjectURL(compressedFile)
  } catch (err) {
    errorText.value = err?.message || '压缩失败'
  } finally {
    compressing.value = false
  }
}

watch(
  () => props.compress,
  () => {
    errorText.value = ''
    refreshCompression()
  }
)

watch(
  selectedFile,
  () => {
    errorText.value = ''
    refreshCompression()
  }
)

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, idx)
  return `${value.toFixed(idx === 0 ? 0 : 2)}${units[idx]}`
}
</script>

<style scoped>
.simple-uploader {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.file-input {
  flex: 1;
}

.mode {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
}

.meta {
  color: #666;
  font-size: 12px;
  text-align: left;
}

.panes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.pane {
  border: 1px solid #eee;
  border-radius: 8px;
  background: #fff;
  padding: 8px;
  text-align: left;
}

.pane-title {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.pane-body {
  height: 170px;
  min-height: 170px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty {
  font-size: 12px;
  color: #999;
}

.link {
  color: #2563eb;
  text-decoration: underline;
  font-size: 12px;
}

.preview-img {
  max-width: 100%;
  max-height: 150px;
  border-radius: 8px;
  border: 1px solid #eee;
  display: block;
  object-fit: contain;
}

.error {
  color: #d93026;
  font-size: 12px;
  text-align: left;
}

@media (max-width: 720px) {
  .panes {
    grid-template-columns: 1fr;
  }
}
</style>
