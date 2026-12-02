<template>
  <div class="insurance-company-page">
    <el-card class="search-card" shadow="never">
      <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="search-form">
        <el-form-item label="保险公司名称" prop="companyName">
          <el-input v-model="queryParams.companyName" placeholder="请输入保险公司名称" clearable @keyup.enter="handleQuery" />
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
            <span>合作保险公司列表</span>
            <span class="record-count">共 {{ total }} 条记录</span>
          </div>
          <el-button type="primary" icon="Plus" @click="handleAdd">新增</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="companyList" border>
        <el-table-column label="序号" type="index" width="72" align="center">
          <template #default="scope">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column label="Logo" width="100" align="center">
          <template #default="scope">
            <img class="company-logo" :src="scope.row.logo" :alt="`${scope.row.companyName} Logo`" />
          </template>
        </el-table-column>
        <el-table-column label="保险公司名称" prop="companyName" min-width="170" show-overflow-tooltip />
        <el-table-column label="跳转地址" prop="website" min-width="230" show-overflow-tooltip>
          <template #default="scope">
            <a v-if="scope.row.website" class="company-link" :href="scope.row.website" target="_blank" rel="noopener noreferrer">
              {{ scope.row.website }}
            </a>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="190" show-overflow-tooltip>
          <template #default="scope">{{ scope.row.remark || '-' }}</template>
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

<script setup name="InsuranceCompany" lang="ts">
import { changeInsuranceCompanyStatus, deleteInsuranceCompany, listInsuranceCompany } from '@/api/product/insuranceCompany';
import type { InsuranceCompanyQuery, InsuranceCompanyVO } from '@/api/product/insuranceCompany/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const route = useRoute();
const router = useRouter();

const companyList = ref<InsuranceCompanyVO[]>([]);
const loading = ref(false);
const total = ref(0);
const queryFormRef = ref<ElFormInstance>();
const queryParams = ref<InsuranceCompanyQuery>({
  pageNum: 1,
  pageSize: 10,
  companyName: '',
  status: ''
});

const getList = async () => {
  loading.value = true;
  try {
    const result = await listInsuranceCompany(queryParams.value);
    companyList.value = result.rows;
    total.value = result.total;
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

const resetQuery = () => {
  queryFormRef.value?.resetFields();
  queryParams.value.status = '';
  handleQuery();
};

const getFormPath = () => route.path.replace(/\/$/, '') + '/form';
const handleAdd = () => router.push(getFormPath() + '/new');
const handleUpdate = (row: InsuranceCompanyVO) => router.push(getFormPath() + '/edit/' + encodeURIComponent(row.companyId));

const handleStatusChange = async (row: InsuranceCompanyVO) => {
  try {
    await changeInsuranceCompanyStatus(row.companyId, row.status);
    proxy?.$modal.msgSuccess(`已${row.status === '0' ? '启用' : '停用'}${row.companyName}`);
  } catch {
    row.status = row.status === '0' ? '1' : '0';
  }
};

const handleDelete = async (row: InsuranceCompanyVO) => {
  if (row.status === '0') {
    proxy?.$modal.msgWarning('启用状态的保险公司不可删除，请先停用');
    return;
  }
  await proxy?.$modal.confirm(`确认删除“${row.companyName}”吗？删除后不可恢复。`);
  await deleteInsuranceCompany(row.companyId);
  if (companyList.value.length === 1 && queryParams.value.pageNum > 1) {
    queryParams.value.pageNum--;
  }
  await getList();
  proxy?.$modal.msgSuccess('删除成功');
};

onMounted(getList);
onActivated(() => {
  if (!loading.value) void getList();
});
</script>

<style lang="scss" scoped>
.insurance-company-page {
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
  gap: 0 20px;

  :deep(.el-form-item) {
    margin-bottom: 0;
  }

  :deep(.el-form-item__label) {
    width: auto !important;
    flex: 0 0 auto;
    white-space: nowrap;
  }

  :deep(.el-input) {
    width: 240px;
  }

  :deep(.el-select) {
    width: 180px;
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

.company-logo {
  display: block;
  width: 38px;
  height: 38px;
  margin: 0 auto;
  border-radius: 8px;
  object-fit: cover;
}

.company-link {
  color: var(--el-color-primary);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

@media (max-width: 767px) {
  .insurance-company-page {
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
      flex: 1;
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
