<template>
  <div class="product-form-page">
    <el-card shadow="never" class="product-form-card">
      <template #header>
        <h1 class="product-form-title">{{ route.meta.title }}</h1>
      </template>
      <div class="product-form-content">
        <div v-loading="props.loading" class="product-form-body">
          <div v-if="props.loadFailed" class="product-form-error">
            <el-alert title="加载失败，请重试" type="error" :closable="false" show-icon />
            <el-button @click="emit('retry')">重试</el-button>
          </div>
          <slot v-else />
        </div>
        <footer class="product-form-actions">
          <el-button :disabled="props.saving" @click="emit('cancel')">取消</el-button>
          <el-button :loading="props.saving" :disabled="props.loading || props.loadFailed || props.saveDisabled" type="primary" @click="emit('save')">
            保存
          </el-button>
        </footer>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
const route = useRoute();
const props = defineProps<{
  loading: boolean;
  loadFailed: boolean;
  saving: boolean;
  saveDisabled: boolean;
}>();
const emit = defineEmits<{
  retry: [];
  cancel: [];
  save: [];
}>();
</script>

<style lang="scss" scoped>
.product-form-page {
  padding: 12px;
}

.product-form-card {
  --el-card-padding: 24px;
  border-color: var(--el-border-color-lighter);
}

.product-form-title {
  margin: 0;
  color: var(--el-text-color-primary);
  font-size: 18px;
  font-weight: 600;
  line-height: 24px;
}

.product-form-content {
  max-width: 680px;
}

.product-form-body {
  :deep(.el-form-item) {
    margin-bottom: 20px;
  }
}

.product-form-error {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
}

.product-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-lighter);

  .el-button {
    margin-left: 0;
  }
}

@media (max-width: 767px) {
  .product-form-page {
    padding: 8px;
  }

  .product-form-card {
    --el-card-padding: 16px;
  }
}
</style>
