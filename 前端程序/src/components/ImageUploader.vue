<template>
  <div class="image-uploader">
    <nut-uploader
      :url="uploadUrl"
      :headers="headers"
      name="file"
      :file-list="fileList"
      @update:file-list="fileList = $event"
      :before-upload="beforeUpload"
      @success="onSuccess"
      @failure="onFailure"
      accept="image/*"
    >
    </nut-uploader>
    <div v-if="compress" class="compress-hint">
      <small>Compression Enabled</small>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { showToast } from '@nutui/nutui';
import { compressImage } from '../utils/compress';
import axios from 'axios';

const props = defineProps({
  headers: {
    type: Object,
    default: () => ({})
  },
  compress: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['success', 'failure']);

const fileList = ref([]);

const beforeUpload = (files) => {
  const fileToProcess = files.length ? files[0] : files;
  if (!(fileToProcess instanceof File)) {
    return false;
  }
  return Promise.resolve(fileToProcess);
};

const customUpload = (options) => {
  const { fileItem } = options;
  console.log('customUpload triggered with fileItem:', fileItem);

  const fileToUpload = fileItem.file;

  const processAndUpload = (file) => {
    const formData = new FormData();
    formData.append('file', file);

    axios.post('/api/uploadimage/', formData, {
      headers: {
        ...props.headers,
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        const index = fileList.value.findIndex(item => item.uid === fileItem.uid);
        if (index !== -1) {
          fileList.value[index].status = 'uploading';
          fileList.value[index].percentage = percentCompleted;
        }
      },
    }).then(response => {
      console.log('axios.post success:', response);
      onSuccess({
        responseText: JSON.stringify(response.data),
        option: options,
        fileItem: fileItem,
      });
    }).catch(error => {
      console.error('axios.post error:', error.toJSON ? error.toJSON() : error);
      onFailure({
        responseText: error.message,
        option: options,
        fileItem: fileItem,
      });
    });
  };

  if (props.compress) {
    showToast.loading('Compressing...', { duration: 0 });
    compressImage(fileToUpload)
      .then(compressedFile => {
        showToast.hide();
        console.log(`Original size: ${fileToUpload.size}, Compressed size: ${compressedFile.size}`);
        processAndUpload(compressedFile);
      })
      .catch(error => {
        showToast.hide();
        console.error('Compression failed:', error);
        showToast.fail('Compression failed');
        processAndUpload(fileToUpload); // Fallback to original file
      });
  } else {
    processAndUpload(fileToUpload);
  }
};

const onSuccess = ({ responseText, option, fileItem }) => {
  console.log('Upload success:', responseText);
  let imageUrl = '';
  try {
    const response = JSON.parse(responseText);
    if (response.src) {
      imageUrl = response.src;
    }
  } catch (e) {
    console.warn('Failed to parse response as JSON');
  }

  const index = fileList.value.findIndex(item => item.uid === fileItem.uid);
  if (index !== -1) {
    fileList.value[index].status = 'success';
    fileList.value[index].message = '上传成功';
    if (imageUrl) {
      fileList.value[index].url = imageUrl;
    }
  }

  emit('success', { responseText, fileItem, imageUrl });
  showToast.success('Upload successful');
};

const onFailure = ({ responseText, option, fileItem }) => {
  console.error('Upload failed:', responseText);
  const index = fileList.value.findIndex(item => item.uid === fileItem.uid);
  if (index !== -1) {
    fileList.value[index].status = 'fail';
    fileList.value[index].message = '上传失败';
  }
  emit('failure', { responseText, fileItem });
  showToast.fail('Upload failed');
};
</script>

<style scoped>
.image-uploader {
  margin: 10px 0;
}
.compress-hint {
  color: #666;
  margin-top: 5px;
}
</style>
