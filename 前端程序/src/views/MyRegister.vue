<template>
  <div class="register-container">
    <nut-navbar title="用户注册" left-show @click-back="goBack"></nut-navbar>

    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <nut-form>
          <nut-form-item label="邮箱">
            <div class="field">
              <nut-input v-model="form.email" type="text" placeholder="请输入邮箱" @focus="touched.email = true"></nut-input>
              <div v-if="touched.email && errors.email" class="field-error">{{ errors.email }}</div>
            </div>
          </nut-form-item>
          <nut-form-item label="密码">
            <div class="field">
              <nut-input v-model="form.password" type="password" placeholder="请输入密码" @focus="touched.password = true"></nut-input>
              <div v-if="touched.password && errors.password" class="field-error">{{ errors.password }}</div>
            </div>
          </nut-form-item>
          <nut-form-item label="确认密码">
            <div class="field">
              <nut-input
                v-model="form.confirmPassword"
                type="password"
                placeholder="请再次输入密码"
                @focus="touched.confirmPassword = true"
              ></nut-input>
              <div v-if="touched.confirmPassword && errors.confirmPassword" class="field-error">
                {{ errors.confirmPassword }}
              </div>
            </div>
          </nut-form-item>
        </nut-form>
      </nut-col>
    </nut-row>

    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <div class="actions">
          <nut-button type="info" block :loading="submitting" @click="register">注册并登录</nut-button>
        </div>
      </nut-col>
    </nut-row>

    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <div class="actions">
          <nut-button block @click="goBack">返回登录</nut-button>
        </div>
      </nut-col>
    </nut-row>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { useUserStore } from '../stores/userStore'
import { showToast } from '@nutui/nutui'

const emit = defineEmits(['back'])

const userStore = useUserStore()
const submitting = ref(false)

const MIN_PASSWORD_LENGTH = 6

const form = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const touched = reactive({
  email: false,
  password: false,
  confirmPassword: false
})

const errors = reactive({
  email: '',
  password: '',
  confirmPassword: ''
})

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

const getErrorText = (e, fallback) => {
  const detail = e?.response?.data?.detail
  if (typeof detail === 'string' && detail) return detail
  if (detail && typeof detail === 'object') return JSON.stringify(detail)
  const msg = e?.message
  if (typeof msg === 'string' && msg) return msg
  return fallback
}

const validateEmail = () => {
  const email = (form.email || '').trim()
  if (!email) {
    errors.email = '邮箱不能为空'
    return
  }
  if (!isValidEmail(email)) {
    errors.email = '邮箱格式不正确'
    return
  }
  errors.email = ''
}

const validatePassword = () => {
  const password = form.password || ''
  if (!password) {
    errors.password = '请输入密码'
    return
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `密码至少 ${MIN_PASSWORD_LENGTH} 位`
    return
  }
  errors.password = ''
}

const validateConfirmPassword = () => {
  const password = form.password || ''
  const confirm = form.confirmPassword || ''
  if (!confirm) {
    errors.confirmPassword = '请再次输入密码'
    return
  }
  if (password !== confirm) {
    errors.confirmPassword = '两次输入的密码不一致'
    return
  }
  errors.confirmPassword = ''
}

watch(
  () => form.email,
  () => {
    if (touched.email) validateEmail()
  }
)

watch(
  () => form.password,
  () => {
    if (touched.password) validatePassword()
    if (touched.confirmPassword) validateConfirmPassword()
  }
)

watch(
  () => form.confirmPassword,
  () => {
    if (touched.confirmPassword) validateConfirmPassword()
  }
)

const validateAll = () => {
  touched.email = true
  touched.password = true
  touched.confirmPassword = true
  validateEmail()
  validatePassword()
  validateConfirmPassword()
  return !(errors.email || errors.password || errors.confirmPassword)
}

const register = async () => {
  if (!validateAll()) {
    showToast.fail('请修正表单错误')
    return
  }

  submitting.value = true
  try {
    await userStore.registerAndLogin((form.email || '').trim(), form.password)
    showToast.success('注册成功，已自动登录')
  } catch (e) {
    showToast.fail(getErrorText(e, '注册失败'))
  } finally {
    submitting.value = false
  }
}

const goBack = () => {
  emit('back')
}
</script>

<style scoped>
.register-container {
  padding-bottom: 20px;
}

.actions {
  margin-top: 10px;
}

.field {
  width: 100%;
}

.field-error {
  margin-top: 6px;
  font-size: 12px;
  color: #d93026;
  text-align: left;
}
</style>
