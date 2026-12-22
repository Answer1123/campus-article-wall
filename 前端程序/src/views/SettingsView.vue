<template>
  <div class="settings-page">
    <nut-navbar title="参数设置" left-show @click-back="onBack"></nut-navbar>

    <div class="content">
      <div class="card">
        <nut-cell title="开启评论自动刷新">
          <template #link>
            <nut-switch v-model="settingsStore.autoRefreshComments" />
          </template>
        </nut-cell>
        <nut-cell title="当前评论计数器值" :desc="String(settingsStore.commentsCounter)" />
      </div>

      <div class="card">
        <nut-cell title="开启文章自动刷新">
          <template #link>
            <nut-switch v-model="settingsStore.autoRefreshArticles" />
          </template>
        </nut-cell>
        <nut-cell title="当前文章计数器值" :desc="String(settingsStore.articlesCounter)" />
      </div>

      <div class="card">
        <nut-form>
          <nut-form-item label="设置刷新间隔(ms)">
            <nut-input
              v-model="intervalText"
              type="number"
              inputmode="numeric"
              placeholder="例如 3000"
              @blur="commitInterval"
            />
          </nut-form-item>
        </nut-form>
        <div class="hint">范围：300 ~ 60000</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useSettingsStore } from '../stores/settingsStore'

const props = defineProps({
  onBack: {
    type: Function,
    default: null
  }
})

const settingsStore = useSettingsStore()
const intervalText = ref(String(settingsStore.refreshIntervalMs))

watch(
  () => settingsStore.refreshIntervalMs,
  (v) => {
    intervalText.value = String(v)
  }
)

const commitInterval = () => {
  settingsStore.setRefreshIntervalMs(intervalText.value)
  intervalText.value = String(settingsStore.refreshIntervalMs)
}

const onBack = () => {
  if (props.onBack) props.onBack()
}
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.content {
  padding: 16px;
}

.card {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 12px;
}

.hint {
  padding: 10px 12px 12px;
  font-size: 12px;
  color: #666;
}
</style>

