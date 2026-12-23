<template>
  <main class="sales-login">
    <h1>销售端登录</h1>
    <el-form ref="loginRef" :model="form" :rules="rules" label-position="top" @submit.prevent="submitLogin">
      <el-form-item v-if="tenant?.tenantEnabled" label="所属机构" prop="tenantId">
        <el-select v-model="form.tenantId" placeholder="请选择所属机构" filterable>
          <el-option v-for="item in tenant.voList" :key="item.tenantId" :label="item.companyName" :value="item.tenantId" />
        </el-select>
      </el-form-item>
      <el-form-item label="账号" prop="username">
        <el-input v-model="form.username" autocomplete="username" />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input v-model="form.password" type="password" autocomplete="current-password" />
      </el-form-item>
      <el-form-item v-if="captcha?.captchaEnabled" label="验证码" prop="code">
        <div class="sales-login__captcha">
          <el-input v-model="form.code" autocomplete="off" />
          <button type="button" aria-label="刷新验证码" :disabled="submitting || refreshingCaptcha" @click="refreshCaptcha">
            <img v-if="captcha.img" :src="`data:image/gif;base64,${captcha.img}`" alt="验证码" />
            <span v-else>刷新</span>
          </button>
        </div>
      </el-form-item>
      <el-button native-type="submit" type="primary" :loading="submitting" :disabled="!canSubmit">登录</el-button>
      <el-button v-if="!loadingOptions && (!tenant || !captcha)" @click="loadOptions">重新加载</el-button>
    </el-form>
  </main>
</template>

<script setup lang="ts">
import { getCodeImg, getTenantList } from '@/api/login';
import type { LoginData, TenantInfo, VerifyCodeResult } from '@/api/types';
import { useUserStore } from '@/store/modules/user';

const router = useRouter();
const userStore = useUserStore();
const loginRef = ref<ElFormInstance>();
const tenant = ref<TenantInfo>();
const captcha = ref<VerifyCodeResult>();
const loadingOptions = ref(true);
const refreshingCaptcha = ref(false);
const submitting = ref(false);
const canSubmit = computed(() => !loadingOptions.value && !refreshingCaptcha.value && !!tenant.value && !!captcha.value);

const form = reactive<LoginData>({
  tenantId: '000000',
  username: '',
  password: '',
  code: '',
  uuid: '',
  rememberMe: false,
  clientId: import.meta.env.VITE_APP_CLIENT_ID,
  grantType: 'password'
});

const rules: ElFormRules = {
  tenantId: [{ required: true, message: '请选择所属机构', trigger: 'change' }],
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  code: [{ required: true, message: '请输入验证码', trigger: 'blur' }]
};

const refreshCaptcha = async () => {
  refreshingCaptcha.value = true;
  form.code = '';
  const { data } = await getCodeImg().catch(() => ({ data: undefined }));
  captcha.value = data && { ...data, captchaEnabled: data.captchaEnabled ?? true };
  form.uuid = data?.uuid ?? '';
  refreshingCaptcha.value = false;
};

const loadOptions = async () => {
  loadingOptions.value = true;
  const [tenantResult] = await Promise.all([getTenantList(false).catch(() => undefined), refreshCaptcha()]);
  if (tenantResult?.data) {
    const { data } = tenantResult;
    tenant.value = { ...data, tenantEnabled: data.tenantEnabled ?? true };
    if (tenant.value.tenantEnabled) form.tenantId = data.voList?.[0]?.tenantId ?? '';
  }
  loadingOptions.value = false;
};

const submitLogin = async () => {
  if (submitting.value || !canSubmit.value) return;

  submitting.value = true;
  try {
    const valid = await loginRef.value?.validate().catch(() => false);
    if (!valid) return;

    const loggedIn = await userStore.login(form).then(
      () => true,
      () => false
    );
    if (loggedIn) {
      await router.replace({ name: 'SalesHome' });
    } else if (captcha.value?.captchaEnabled) {
      await refreshCaptcha();
    }
  } finally {
    submitting.value = false;
  }
};

onMounted(loadOptions);
</script>

<style scoped>
.sales-login {
  width: min(360px, calc(100% - 32px));
  margin: 64px auto;
}

.sales-login__captcha {
  display: flex;
  width: 100%;
  gap: 8px;
}

.sales-login__captcha button {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.sales-login__captcha img {
  display: block;
  width: 100px;
  height: 32px;
}
</style>
