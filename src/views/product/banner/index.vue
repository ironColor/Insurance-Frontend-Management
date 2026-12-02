<template>
  <div class="banner-management-page">
    <el-card class="search-card" shadow="never">
      <el-form ref="queryFormRef" :model="queryParams" label-position="top" :inline="true" class="search-form">
        <el-form-item label="跳转页面" prop="jumpUrl">
          <el-input v-model="queryParams.jumpUrl" placeholder="请输入跳转页面" clearable @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item label="关联产品" prop="productId">
          <el-select v-model="queryParams.productId" placeholder="全部" clearable>
            <el-option label="全部" value="" />
            <el-option v-for="product in productOptions" :key="product.productId" :label="product.productName" :value="product.productId" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部" clearable>
            <el-option label="全部" value="" />
            <el-option label="启用" value="0" />
            <el-option label="停用" value="1" />
          </el-select>
        </el-form-item>
        <el-form-item class="search-actions">
          <el-button type="primary" icon="Search" @click="handleQuery">查询</el-button>
          <el-button icon="Refresh" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="list-card" shadow="never">
      <template #header>
        <div class="list-header">
          <div class="list-title">
            <span>Banner 图列表</span>
            <span class="record-count">共 {{ total }} 条记录</span>
          </div>
          <el-button type="primary" icon="Plus" @click="handleAdd">新增</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="bannerList" border>
        <el-table-column label="序号" type="index" width="72" align="center">
          <template #default="scope">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="Banner 图预览" width="220" align="center">
          <template #default="scope">
            <img class="banner-thumbnail" :src="scope.row.image" alt="Banner 图预览" />
          </template>
        </el-table-column>
        <el-table-column label="跳转页面" prop="jumpUrl" min-width="280" show-overflow-tooltip>
          <template #default="scope">
            <span v-if="scope.row.jumpUrl" class="banner-link">{{ scope.row.jumpUrl }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="关联产品" prop="productName" min-width="220" show-overflow-tooltip>
          <template #default="scope">{{ scope.row.productName || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center">
          <template #default="scope">
            <el-switch
              v-model="scope.row.status"
              active-value="0"
              inactive-value="1"
              inline-prompt
              active-text="启"
              inactive-text="停"
              @change="handleStatusChange(scope.row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="handleUpdate(scope.row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination
        v-show="total > 0"
        v-model:page="queryParams.pageNum"
        v-model:limit="queryParams.pageSize"
        :page-sizes="[5, 10, 20]"
        :total="total"
        @pagination="getList"
      />
    </el-card>
  </div>
</template>

<script setup name="BannerManagement" lang="ts">
import { changeBannerStatus, deleteBanner, listBanner, listEnabledBannerProducts } from '@/api/product/banner';
import type { BannerProductOption, BannerQuery, BannerVO } from '@/api/product/banner/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();

const bannerList = ref<BannerVO[]>([]);
const productOptions = ref<BannerProductOption[]>([]);
const loading = ref(false);
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<BannerQuery>({
  pageNum: 1,
  pageSize: 10,
  jumpUrl: '',
  productId: '',
  status: ''
});

const getList = async () => {
  loading.value = true;
  try {
    const result = await listBanner(queryParams.value);
    bannerList.value = result.rows;
    total.value = result.total;
  } finally {
    loading.value = false;
  }
};

const getProductOptions = async () => {
  productOptions.value = await listEnabledBannerProducts();
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.value.productId = '';
  queryParams.value.status = '';
  handleQuery();
};

const getFormPath = () => route.path.replace(/\/$/, '') + '/form';
const handleAdd = () => router.push(getFormPath() + '/new');
const handleUpdate = (row: BannerVO) => router.push(getFormPath() + '/edit/' + encodeURIComponent(row.bannerId));

const handleStatusChange = async (row: BannerVO) => {
  try {
    await changeBannerStatus(row.bannerId, row.status);
    proxy?.$modal.msgSuccess(`已${row.status === '0' ? '启用' : '停用'}该 Banner 图`);
  } catch {
    row.status = row.status === '0' ? '1' : '0';
  }
};

const handleDelete = async (row: BannerVO) => {
  await proxy?.$modal.confirm('确认删除该 Banner 图吗？删除后不可恢复。');
  await deleteBanner(row.bannerId);
  if (bannerList.value.length === 1 && queryParams.value.pageNum > 1) {
    queryParams.value.pageNum--;
  }
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(async () => {
  await Promise.all([getProductOptions(), getList()]);
});
onActivated(() => {
  if (!loading.value) void getList();
});
</script>

<style lang="scss" scoped>
.banner-management-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 100%;
  padding: 12px;
  background: var(--el-bg-color-page);
}

.search-card,
.list-card {
  border-color: var(--el-border-color-lighter);
}

.search-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0 16px;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    height: auto;
    margin-bottom: 6px;
    padding: 0;
    line-height: 20px;
  }

  :deep(.el-input) {
    width: 220px;
  }

  :deep(.el-select) {
    width: 200px;
  }
}

.search-actions {
  :deep(.el-form-item__content) {
    height: 32px;
  }
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.list-title {
  display: flex;
  align-items: baseline;
  gap: 12px;
  color: var(--el-text-color-primary);
  font-size: 16px;
  font-weight: 600;
}

.record-count {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  font-weight: 400;
}

.banner-thumbnail {
  display: block;
  width: 140px;
  height: 60px;
  margin: 0 auto;
  border-radius: 8px;
  object-fit: cover;
}

.banner-link {
  color: var(--el-color-primary);
}

@media (max-width: 767px) {
  .banner-management-page {
    padding: 8px;
  }

  .search-form {
    display: block;

    :deep(.el-form-item) {
      display: flex;
      margin-bottom: 14px;
    }

    :deep(.el-form-item__content),
    :deep(.el-input),
    :deep(.el-select) {
      width: 100%;
    }

    .search-actions {
      margin-bottom: 0;
    }
  }

  .list-header,
  .list-title {
    align-items: flex-start;
  }

  .list-title {
    flex-direction: column;
    gap: 4px;
  }

  .list-card {
    :deep(.el-pagination__total),
    :deep(.el-pagination__jump) {
      display: none;
    }
  }
}
</style>
