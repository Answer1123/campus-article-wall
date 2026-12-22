<template>
  <div class="profile-view">
    <!-- <nut-navbar :title="title" :left-show="showBack" @click-back="onBack"></nut-navbar> -->

    <div class="content">
      <div class="card">
        <div class="avatar-row">
          <nut-image
            class="avatar"
            :src="displayAvatar"
            width="72px"
            height="72px"
            radius="36px"
            fit="cover"
          />
          <div class="avatar-actions">
            <input ref="fileInputRef" class="file-input" type="file" accept="image/*" @change="onPickAvatar" />
            <nut-button size="small" type="primary" @click="openFilePicker">选择头像</nut-button>
            <nut-button size="small" :loading="uploadingAvatar" :disabled="!pickedAvatarFile" @click="uploadAvatar">
              上传图片
            </nut-button>
          </div>
        </div>

        <nut-form>
          <nut-form-item label="UUID">
            <nut-input :model-value="userStore.user.uuid" disabled />
          </nut-form-item>
          <nut-form-item label="邮箱">
            <nut-input :model-value="userStore.user.email" disabled />
          </nut-form-item>
          <nut-form-item label="姓名">
            <nut-input v-model="name" type="text" placeholder="请输入姓名" />
          </nut-form-item>
        </nut-form>

        <div class="stats">
          <nut-cell title="发表文章数" :desc="String(itemsCount)" />
          <nut-cell title="发表评论数" :desc="String(commentsCount)" />
        </div>

        <div class="row">
          <nut-button block type="primary" :loading="savingProfile" @click="saveProfile">保存资料</nut-button>
        </div>
      </div>

      <div class="card">
        <div class="section-title">修改密码</div>
        <nut-form>
          <nut-form-item label="旧密码">
            <nut-input v-model="oldPassword" type="password" placeholder="请输入旧密码" />
          </nut-form-item>
          <nut-form-item label="新密码">
            <nut-input v-model="newPassword" type="password" placeholder="请输入新密码" />
          </nut-form-item>
          <nut-form-item label="确认新密码">
            <nut-input v-model="confirmNewPassword" type="password" placeholder="请再次输入新密码" />
          </nut-form-item>
        </nut-form>
        <div class="row">
          <nut-button block type="primary" :loading="changingPassword" @click="changePassword">修改密码</nut-button>
        </div>
      </div>

      <div class="card card-list">
        <nut-cell title="参数设置" is-link @click="openSettings" />
      </div>

      <div class="card">
        <nut-button block type="danger" :loading="loggingOut" @click="logout">登出</nut-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { showToast } from '@nutui/nutui'
import { useUserStore } from '../stores/userStore'
import { authApi, fileApi, userApi } from '../services/api'

const props = defineProps({
  title: {
    type: String,
    default: '个人信息'
  },
  showBack: {
    type: Boolean,
    default: false
  },
  onOpenSettings: {
    type: Function,
    default: null
  },
  onBack: {
    type: Function,
    default: null
  }
})

const userStore = useUserStore()

const name = ref('')
const avatarPreviewUrl = ref('')
const pickedAvatarFile = ref(null)
const fileInputRef = ref(null)
const pendingAvatarSrc = ref('')

const uploadingAvatar = ref(false)
const savingProfile = ref(false)
const loggingOut = ref(false)
const changingPassword = ref(false)

const oldPassword = ref('')
const newPassword = ref('')
const confirmNewPassword = ref('')

const displayAvatar = computed(() => {
  return avatarPreviewUrl.value || pendingAvatarSrc.value || userStore.user.avatar || ''
})

const itemsCount = computed(() => Array.isArray(userStore.user.items) ? userStore.user.items.length : 0)
const commentsCount = computed(() => Array.isArray(userStore.user.comments) ? userStore.user.comments.length : 0)

const getErrorText = (e, fallback) => {
  const detail = e?.response?.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (detail && typeof detail === 'object') return JSON.stringify(detail)
  const msg = e?.message
  if (typeof msg === 'string' && msg) return msg
  return fallback
}

const cleanupAvatarPreview = () => {
  if (avatarPreviewUrl.value) {
    URL.revokeObjectURL(avatarPreviewUrl.value)
    avatarPreviewUrl.value = ''
  }
}

onBeforeUnmount(() => {
  cleanupAvatarPreview()
})

onMounted(async () => {
  try {
    await userStore.fetchUserInfo()
  } catch (e) {
  }
})

watch(
  () => userStore.user.name,
  (v) => {
    if (typeof v === 'string') name.value = v
  },
  { immediate: true }
)

const openFilePicker = () => {
  fileInputRef.value?.click?.()
}

const onPickAvatar = (e) => {
  cleanupAvatarPreview()
  pickedAvatarFile.value = e.target.files?.[0] || null
  pendingAvatarSrc.value = ''
  if (pickedAvatarFile.value) {
    avatarPreviewUrl.value = URL.createObjectURL(pickedAvatarFile.value)
  }
}

const uploadAvatar = async () => {
  if (!pickedAvatarFile.value) return
  uploadingAvatar.value = true
  try {
    const res = await fileApi.uploadImage(pickedAvatarFile.value)
    const src = res?.src
    if (!src) {
      throw new Error('上传返回缺少 src')
    }
    pendingAvatarSrc.value = src
    await userStore.updateProfile({ avatar: src })
    pickedAvatarFile.value = null
    cleanupAvatarPreview()
    pendingAvatarSrc.value = ''
    showToast.success('头像已更新')
  } catch (e) {
    showToast.fail(getErrorText(e, '头像上传失败'))
  } finally {
    uploadingAvatar.value = false
  }
}

const saveProfile = async () => {
  savingProfile.value = true
  try {
    const payload = {}
    const nextName = name.value || ''
    if (nextName !== (userStore.user.name || '')) payload.name = nextName
    if (pendingAvatarSrc.value && pendingAvatarSrc.value !== (userStore.user.avatar || '')) {
      payload.avatar = pendingAvatarSrc.value
    }
    if (Object.keys(payload).length > 0) {
      await userStore.updateProfile(payload)
    }
    pendingAvatarSrc.value = ''
    showToast.success('资料已保存')
  } catch (e) {
    showToast.fail(getErrorText(e, '保存失败'))
  } finally {
    savingProfile.value = false
  }
}

const resetPassword = async () => {
  return
}

const changePassword = async () => {
  const email = userStore.user?.email
  if (!email) {
    showToast.fail('缺少邮箱信息')
    return
  }
  const oldPwd = String(oldPassword.value || '')
  const nextPwd = String(newPassword.value || '')
  const confirmPwd = String(confirmNewPassword.value || '')

  if (!oldPwd) {
    showToast.fail('请输入旧密码')
    return
  }
  if (!nextPwd) {
    showToast.fail('请输入新密码')
    return
  }
  if (nextPwd !== confirmPwd) {
    showToast.fail('两次输入的新密码不一致')
    return
  }

  changingPassword.value = true
  try {
    const verifyRes = await authApi.login(email, oldPwd)
    const verifyToken = verifyRes?.access_token
    if (!verifyToken) {
      throw new Error('旧密码校验失败')
    }
    await userApi.updateMe({ password: nextPwd }, { headers: { Authorization: `Bearer ${verifyToken}` } })
    oldPassword.value = ''
    newPassword.value = ''
    confirmNewPassword.value = ''
    userStore.resetSession()
    showToast.success('密码已修改，请重新登录')
  } catch (e) {
    showToast.fail(getErrorText(e, '修改失败'))
  } finally {
    changingPassword.value = false
  }
}

const logout = async () => {
  loggingOut.value = true
  try {
    await userStore.logout()
  } finally {
    loggingOut.value = false
  }
}

const openSettings = () => {
  if (props.onOpenSettings) props.onOpenSettings()
}

const onBack = () => {
  if (props.onBack) props.onBack()
}
</script>

<style scoped>
.profile-view {
  height: 100vh;
  background-color: #f5f5f5;
}

.content {
  padding: 16px;
  padding-bottom: calc(16px + 56px + env(safe-area-inset-bottom));
}

.card {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 12px;
}

.card-list {
  padding: 0;
  overflow: hidden;
}

.avatar-row {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.avatar {
  flex: 0 0 auto;
}

.avatar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.file-input {
  display: none;
}

.row {
  margin-top: 10px;
}

.stats {
  margin-top: 10px;
  border: 1px solid #eee;
  border-radius: 8px;
  overflow: hidden;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 6px;
}

.desc {
  font-size: 12px;
  color: #666;
  margin-bottom: 10px;
}
</style>
