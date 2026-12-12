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
      ref="companyFormRef"
      :model="form"
      :disabled="loading || saving"
      :rules="rules"
      label-position="top"
      require-asterisk-position="right"
      @submit.prevent
    >
      <el-form-item label="Logo" prop="logo">
        <div class="logo-field">
          <div class="logo-preview-box">
            <img v-if="form.logo" class="logo-preview" :src="form.logo" alt="保险公司 Logo 预览" />
            <span v-else class="logo-placeholder">暂无图片</span>
          </div>
          <div class="logo-upload-block">
            <el-upload accept=".jpg,.jpeg,.png" :auto-upload="false" :show-file-list="false" :on-change="handleLogoChange">
              <el-button :loading="uploading">上传 Logo</el-button>
            </el-upload>
            <div class="upload-tip">支持 JPG / PNG，最大 2 MB</div>
            <div v-if="logoError" class="upload-error">{{ logoError }}</div>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="保险公司名称" prop="companyName">
        <el-input v-model="form.companyName" maxlength="50" placeholder="请输入保险公司名称" />
      </el-form-item>
      <el-form-item label="跳转地址" prop="website">
        <el-input v-model="form.website" placeholder="请输入跳转地址，如 https://www.example.com" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="200" placeholder="请输入补充说明信息" />
      </el-form-item>
    </el-form>
  </product-form-page>
</template>

<script setup lang="ts">
import { addInsuranceCompany, getInsuranceCompany, updateInsuranceCompany } from '@/api/product/insuranceCompany';
import type { InsuranceCompanyForm } from '@/api/product/insuranceCompany/types';
import { uploadProductImage } from '@/api/product/uploadImage';
import ProductFormPage from '../components/ProductFormPage.vue';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();
const id = typeof route.params.id === 'string' ? route.params.id : undefined;
const companyFormRef = ref<ElFormInstance>();
const loading = ref(false);
const loadFailed = ref(false);
const saving = ref(false);
const uploading = ref(false);
const logoError = ref('');
let uploadSequence = 0;

const form = ref<InsuranceCompanyForm>({
  companyId: undefined,
  logo: '',
  companyName: '',
  website: '',
  remark: '',
  status: '0'
});

const validateWebsite = (_rule: unknown, value: string, callback: (error?: Error) => void) => {
  if (!value) return callback();
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    callback();
  } catch {
    callback(new Error('请输入以 http:// 或 https:// 开头的有效地址'));
  }
};

const rules = {
  companyName: [{ required: true, message: '请输入保险公司名称', trigger: 'blur' }],
  website: [{ validator: validateWebsite, trigger: 'blur' }]
};

const loadForm = async () => {
  if (!id) return;
  loading.value = true;
  loadFailed.value = false;
  try {
    form.value = await getInsuranceCompany(id);
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
};

const handleLogoChange = async (uploadFile: UploadFile) => {
  const file = uploadFile.raw;
  logoError.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    logoError.value = '图片格式不支持，请上传 JPG 或 PNG 图片';
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    logoError.value = '图片大小超出限制，请上传不超过 2MB 的图片';
    return;
  }
  const sequence = ++uploadSequence;
  uploading.value = true;
  try {
    const url = await uploadProductImage(file);
    if (sequence !== uploadSequence) return;
    form.value.logo = url;
    companyFormRef.value?.clearValidate('logo');
  } catch {
    if (sequence === uploadSequence) logoError.value = '上传失败，请重试';
  } finally {
    if (sequence === uploadSequence) uploading.value = false;
  }
};

const returnToList = () => proxy?.$tab.closeOpenPage({ path: route.meta.activeMenu || '/index', replace: true });

const submitForm = async () => {
  if (!companyFormRef.value || loading.value || loadFailed.value || saving.value || uploading.value || logoError.value) return;
  const currentRoute = router.currentRoute.value;
  saving.value = true;
  try {
    const valid = await companyFormRef.value.validate().catch(() => false);
    if (!valid || router.currentRoute.value !== currentRoute) return;
    if (id) {
      await updateInsuranceCompany(form.value);
    } else {
      await addInsuranceCompany(form.value);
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
.logo-field {
  display: grid;
  grid-template-columns: 90px minmax(0, 1fr);
  align-items: center;
  gap: 24px;
  width: 100%;
  padding: 12px 16px;
  border-radius: 10px;
  background: var(--el-fill-color-extra-light);
}

.logo-preview-box {
  display: flex;
  overflow: hidden;
  align-items: center;
  justify-content: center;
  width: 90px;
  height: 90px;
  flex: 0 0 90px;
  justify-self: center;
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
}

.logo-preview {
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  padding: 4px;
  object-fit: contain;
}

.logo-placeholder {
  color: var(--el-text-color-secondary);
  font-size: 14px;
}

.logo-upload-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;

  :deep(.el-button) {
    min-width: 132px;
    height: 42px;
    padding: 0 20px;
    border-radius: 8px;
    font-size: 16px;
  }
}

@media (max-width: 540px) {
  .logo-field {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .logo-preview-box {
    justify-self: start;
  }
}

.upload-tip {
  margin-top: 8px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
  line-height: 22px;
}

.upload-error {
  color: var(--el-color-danger);
  font-size: 12px;
  line-height: 20px;
}
</style>
