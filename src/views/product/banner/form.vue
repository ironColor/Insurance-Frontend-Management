<template>
  <product-form-page
    :loading="loading"
    :load-failed="loadFailed"
    :saving="saving"
    :save-disabled="uploading"
    @retry="loadForm"
    @cancel="returnToList"
    @save="submitForm"
  >
    <el-form
      ref="bannerFormRef"
      :model="form"
      :disabled="loading || saving"
      :rules="rules"
      label-position="top"
      require-asterisk-position="right"
      @submit.prevent
    >
      <el-form-item label="Banner 图" prop="image">
        <div class="banner-upload-field">
          <div class="banner-preview-box">
            <img v-if="form.image" class="banner-preview" :src="form.image" alt="Banner 图预览" />
            <div v-else class="banner-placeholder">
              <el-icon><Picture /></el-icon>
              <span>暂无图片</span>
            </div>
          </div>
          <div class="banner-upload-block">
            <el-upload accept=".jpg,.jpeg,.png" :auto-upload="false" :show-file-list="false" :on-change="handleBannerChange">
              <el-button :loading="uploading">上传图片</el-button>
            </el-upload>
            <div class="upload-tip">仅支持 JPG / PNG 格式，大小不超过 2MB</div>
            <div v-if="imageError" class="upload-error">{{ imageError }}</div>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="跳转页面" prop="jumpUrl">
        <el-input v-model="form.jumpUrl" maxlength="200" placeholder="请输入点击 Banner 后跳转的页面地址" />
      </el-form-item>
      <el-form-item label="关联产品" prop="productId">
        <el-select v-model="form.productId" class="product-select" placeholder="请选择关联产品" clearable>
          <el-option v-for="product in productOptions" :key="product.productId" :label="product.productName" :value="product.productId" />
        </el-select>
        <div class="product-tip">下拉列表展示所有已启用状态的产品</div>
      </el-form-item>
    </el-form>
  </product-form-page>
</template>

<script setup lang="ts">
import { addBanner, getBanner, listEnabledBannerProducts, updateBanner } from '@/api/product/banner';
import type { BannerProductOption, BannerForm } from '@/api/product/banner/types';
import { uploadProductImage } from '@/api/product/uploadImage';
import { Picture } from '@element-plus/icons-vue';
import ProductFormPage from '../components/ProductFormPage.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const id = typeof route.params.id === 'string' ? route.params.id : undefined;
const bannerFormRef = ref<ElFormInstance>();
const loading = ref(false);
const loadFailed = ref(false);
const saving = ref(false);
const uploading = ref(false);
const imageError = ref('');
const productOptions = ref<BannerProductOption[]>([]);
let uploadSequence = 0;

const form = ref<BannerForm>({
  bannerId: undefined,
  image: '',
  jumpUrl: '',
  productId: undefined,
  status: '0'
});

const validateJumpUrl = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value || value.startsWith('/')) return callback();
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    callback();
  } catch {
    callback(new Error('请输入以 /、http:// 或 https:// 开头的有效地址'));
  }
};

const rules = {
  image: [{ required: true, message: '请上传 Banner 图', trigger: 'change' }],
  jumpUrl: [{ validator: validateJumpUrl, trigger: 'blur' }]
};

const loadForm = async () => {
  loading.value = true;
  loadFailed.value = false;
  try {
    const [products, banner] = await Promise.all([listEnabledBannerProducts(), id ? getBanner(id) : undefined]);
    productOptions.value = products;
    if (banner) {
      const { bannerId, image, jumpUrl, productId, status } = banner;
      form.value = { bannerId, image, jumpUrl, productId, status };
    }
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
};

const handleBannerChange = async (uploadFile: UploadFile) => {
  const file = uploadFile.raw;
  imageError.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    imageError.value = '图片格式不支持，请上传 JPG 或 PNG 图片';
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    imageError.value = '图片大小超出限制，请上传不超过 2MB 的图片';
    return;
  }
  const sequence = ++uploadSequence;
  uploading.value = true;
  try {
    const url = await uploadProductImage(file);
    if (sequence !== uploadSequence) return;
    form.value.image = url;
    bannerFormRef.value?.clearValidate('image');
  } catch {
    if (sequence === uploadSequence) imageError.value = '上传失败，请重试';
  } finally {
    if (sequence === uploadSequence) uploading.value = false;
  }
};

const returnToList = () => proxy?.$tab.closeOpenPage({ path: route.meta.activeMenu || '/index', replace: true });

const submitForm = async () => {
  if (!bannerFormRef.value || loading.value || loadFailed.value || saving.value || uploading.value || imageError.value) return;
  const currentRoute = router.currentRoute.value;
  saving.value = true;
  try {
    const valid = await bannerFormRef.value.validate().catch(() => false);
    if (!valid || router.currentRoute.value !== currentRoute) return;
    if (id) {
      await updateBanner(form.value);
    } else {
      await addBanner(form.value);
    }
    proxy?.$modal.msgSuccess('保存成功');
    if (router.currentRoute.value === currentRoute) returnToList();
  } finally {
    saving.value = false;
  }
};

onMounted(loadForm);
onBeforeUnmount(() => {
  uploadSequence++;
});
</script>

<style lang="scss" scoped>
.banner-upload-field {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  width: 100%;
}

.banner-preview-box {
  display: flex;
  overflow: hidden;
  align-items: center;
  justify-content: center;
  width: 240px;
  height: 104px;
  flex: 0 0 240px;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.banner-preview {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.banner-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: var(--el-text-color-secondary);
  font-size: 13px;

  .el-icon {
    font-size: 32px;
  }
}

.banner-upload-block {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;

  :deep(.el-button) {
    height: 38px;
    padding: 0 16px;
    border-radius: 6px;
  }
}

.upload-tip,
.product-tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 18px;
}

.upload-tip {
  margin-top: 6px;
}

.upload-error {
  margin-top: 2px;
  color: var(--el-color-danger);
  font-size: 12px;
  line-height: 18px;
}

.product-tip {
  margin-top: 6px;
}

.product-select {
  width: 100%;
}

@media (max-width: 767px) {
  .banner-upload-field {
    flex-direction: column;
  }

  .banner-preview-box {
    width: 100%;
    max-width: 240px;
    flex-basis: auto;
  }
}
</style>
