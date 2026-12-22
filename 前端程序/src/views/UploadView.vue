<template>
  <div class="upload-view">
    <nut-navbar title="Image Upload Demo" left-show @click-back="onClickBack"></nut-navbar>
    
    <div class="content">
      <div class="user-info">
        <p>Welcome, {{ userStore.user?.name || 'User' }}</p>
      </div>

      <div class="control-panel">
        <nut-cell title="Enable Compression">
          <template #link>
            <nut-switch v-model="isCompressionEnabled" />
          </template>
        </nut-cell>
      </div>

      <div class="upload-section">
        <h3>郑浩</h3>
        <h3>23211860108</h3>
        <!-- <p class="hint">Current Mode: {{ isCompressionEnabled ? 'Compressed' : 'Original' }}</p> -->
        
        <SimpleUploader
          :compress="isCompressionEnabled"
        />
      </div>

      <div class="actions">
        <nut-button type="danger" block @click="handleLogout">Logout</nut-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useUserStore } from '../stores/userStore';
import SimpleUploader from '../components/SimpleUploader.vue';

const userStore = useUserStore();
const isCompressionEnabled = ref(false);

const handleLogout = async () => {
  await userStore.logout();
};

const onClickBack = () => {
  // Handle back navigation if needed
};
</script>

<style scoped>
.upload-view {
  height: 100vh;
  background-color: #f5f5f5;
}
.content {
  padding: 16px;
}
.user-info {
  margin-bottom: 20px;
  text-align: center;
}
.control-panel {
  margin-bottom: 20px;
  background: white;
  border-radius: 8px;
  overflow: hidden;
}
.upload-section {
  background: white;
  padding: 16px;
  border-radius: 8px;
  margin-bottom: 20px;
}
.hint {
  font-size: 12px;
  color: #999;
  margin-bottom: 10px;
}
</style>
