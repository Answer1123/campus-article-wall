<template>
  <MyRegister v-if="showRegister" @back="showRegister = false" />
  <div v-else class="login-container">
    <nut-navbar title="用户登录" left-show @click-back="dealNavBack"></nut-navbar>
    
    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <nut-image :src="logoSrc" width="100%" height="50vh" fit="cover" radius="10px"></nut-image>
      </nut-col>
    </nut-row>
    
    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <nut-form>
          <nut-form-item label="邮箱">
            <nut-input v-model="formData.username" type="text"></nut-input>
          </nut-form-item>
          <nut-form-item label="密码">
            <nut-input v-model="formData.password" type="password"></nut-input>
          </nut-form-item>
        </nut-form>
      </nut-col>
    </nut-row>
    
    <nut-row type="flex" justify="center">
      <nut-col :span="18">
        <div class="actions-row">
          <nut-button class="action-btn" type="info" @click="login">登录</nut-button>
          <nut-button class="action-btn" plain @click="showRegister = true">注册</nut-button>
        </div>
      </nut-col>
    </nut-row>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useUserStore } from '../stores/userStore'
import { alertSuccess, alertFail } from '../utils/showMessage'
import MyRegister from './MyRegister.vue'
import logoSrc from '../assets/login_logo.jpg'

const userStore = useUserStore()
const showRegister = ref(false)
const formData = ref({
  username: 'aa@wzu.edu.cn',
  password: '123456',
})

async function login() {
  try {
    await userStore.login(formData.value.username, formData.value.password)
    alertSuccess('Login Success', 'User logged in successfully')
  } catch (error) {
    alertFail('Login Failed', error.response?.data || error.message)
  }
}

function dealNavBack() {
  // 处理返回逻辑
  console.log('返回')
}
</script>

<style scoped>
.login-container {
  padding-bottom: 20px;
}

.actions-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.action-btn {
  flex: 1 1 0;
}
</style>
