<template>
  <div class="app-container order-page">
    <h2>订单管理</h2>
    <el-alert v-if="!productId" title="请从产品管理的订单入口选择产品；接口不支持全局订单列表。" type="info" :closable="false" />
    <el-button v-if="!productId" @click="router.push('/product/productManagement')">前往产品管理</el-button>
    <template v-else>
      <p>产品 ID：{{ productId }} · 统计为该产品全部订单，不随列表筛选变化。</p>
      <el-alert title="金额单位：元。未支付统计包含待支付、已取消、已关闭订单；日期筛选包含起止边界。" type="info" :closable="false" />
      <section class="statistics">
        <el-card v-for="item in statisticFields" :key="item.key" shadow="never">
          <div>{{ item.label }}</div><strong>{{ statistics[item.key] ?? '未知' }}</strong>
        </el-card>
      </section>
      <el-form class="order-filters" inline label-width="80px" @submit.prevent="search">
        <el-form-item label="订单编号"><el-input v-model="query.orderNo" clearable placeholder="订单编号" /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="query.orderData" clearable placeholder="请输入姓名" /></el-form-item>
        <el-form-item label="支付状态">
          <el-select v-model="query.payStatus" clearable placeholder="全部" style="width: 160px">
            <el-option v-for="item in dictionaries.payStatus" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间">
          <el-date-picker v-model="dateRange" type="datetimerange" value-format="YYYY-MM-DD HH:mm:ss" start-placeholder="开始时间" end-placeholder="结束时间" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="search">查询</el-button>
          <el-button @click="reset">重置</el-button>
          <el-button v-hasPermi="['product:product:exportOrder']" :loading="exporting" @click="download">导出</el-button>
        </el-form-item>
      </el-form>
      <el-alert v-if="error" :title="error" type="error" :closable="false" />
      <el-table v-loading="loading" :data="orders" row-key="orderId">
        <el-table-column prop="orderNo" label="订单编号" min-width="220" />
        <el-table-column
          v-for="field in tableColumns"
          :key="field.name"
          :label="field.groupLabel ? `${field.groupLabel} · ${field.label}` : field.label"
          :min-width="field.isIdentityNumber ? 200 : 160"
        >
          <template #default="{ row }">
            <span :class="{ 'identity-number': field.isIdentityNumber }">{{ orderFieldValue(row, field.name) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="businessDeptName" label="业务归属" min-width="130" />
        <el-table-column prop="productCode" label="产品编码" min-width="130" />
        <el-table-column prop="productName" label="产品名称" min-width="150" />
        <el-table-column label="总金额（元）" width="150"><template #default="{ row }">{{ displayAmount(row.totalAmount) }}</template></el-table-column>
        <el-table-column label="支付金额（元）" width="150"><template #default="{ row }">{{ displayAmount(row.payAmount) }}</template></el-table-column>
        <el-table-column label="支付状态" width="130"><template #default="{ row }">{{ statusText(row.payStatus, dictionaries.payStatus) }}</template></el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180" />
        <el-table-column prop="payTime" label="支付时间" width="180" />
        <el-table-column label="操作" fixed="right" width="80"><template #default="{ row }"><el-button link type="primary" @click="showDetail(row)">详情</el-button></template></el-table-column>
      </el-table>
      <el-pagination v-model:current-page="query.pageNum" v-model:page-size="query.pageSize" :total="total" :page-sizes="[10,20,50]" layout="total, sizes, prev, pager, next" @current-change="load" @size-change="search" />
    </template>
    <el-drawer v-model="drawerVisible" title="订单详情" size="min(680px, 100%)" @closed="detailSequence++">
      <div v-loading="detailLoading">
        <el-alert v-if="detailError" :title="detailError" type="error" :closable="false" />
        <template v-if="selected">
          <h3>订单信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="订单ID">{{ selected.orderId }}</el-descriptions-item>
            <el-descriptions-item label="订单编号">{{ selected.orderNo ?? '未知' }}</el-descriptions-item>
            <el-descriptions-item label="订单状态">{{ statusText(selected.orderStatus, dictionaries.orderStatus) }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ selected.createTime ?? '未知' }}</el-descriptions-item>
          </el-descriptions>
          <h3>产品信息</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="产品名称">{{ selected.productName ?? '未知' }}</el-descriptions-item>
            <el-descriptions-item label="业务归属">{{ selected.businessDeptName ?? '未知' }}</el-descriptions-item>
            <el-descriptions-item label="保费总额（元）">{{ displayAmount(selected.totalAmount) }}</el-descriptions-item>
            <el-descriptions-item v-if="!selectedProductGroups.some((group) => group.period)" label="保障期">
              {{ selectedCoverage[0]?.period || '未知' }}
            </el-descriptions-item>
          </el-descriptions>
          <section v-for="(group, index) in selectedProductGroups" :key="index">
            <h4>{{ group.name || `产品 ${index + 1}` }}</h4>
            <el-descriptions :column="1" border>
              <el-descriptions-item label="保障期">{{ group.period || '未知' }}</el-descriptions-item>
              <el-descriptions-item v-for="(plan, planIndex) in group.plans" :key="planIndex" label="产品方案">
                {{ plan.name || '未知' }} · 保费 {{ plan.premium === '—' ? '未知' : `${plan.premium} 元` }}
              </el-descriptions-item>
              <el-descriptions-item v-if="!group.plans.length" label="产品方案">未知</el-descriptions-item>
            </el-descriptions>
          </section>
          <h3>投保信息</h3>
          <el-empty v-if="!selectedSections.length" description="暂无有效投保信息" />
          <section v-for="(section, index) in selectedSections" :key="index">
            <h4>{{ section.name }}</h4>
            <el-descriptions :column="1" border>
              <el-descriptions-item v-for="field in section.fields" :key="field.name" :label="field.label">{{ field.value }}</el-descriptions-item>
            </el-descriptions>
          </section>
          <h3>支付记录</h3>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="支付状态">{{ statusText(selected.payStatus, dictionaries.payStatus) }}</el-descriptions-item>
            <el-descriptions-item label="支付金额（元）">{{ displayAmount(selected.payAmount) }}</el-descriptions-item>
            <el-descriptions-item label="优惠金额（元）">{{ displayAmount(selected.discountAmount) }}</el-descriptions-item>
            <el-descriptions-item v-for="item in paymentFields" :key="item.key" :label="item.label">{{ safeRecordValue(selected.pay, item.key) }}</el-descriptions-item>
          </el-descriptions>
          <template v-if="selected.refundList?.length && (selected.orderStatus === 'REFUNDING' || selected.orderStatus === 'REFUNDED')">
            <h3>退款记录</h3>
            <el-descriptions v-for="(refund, index) in selected.refundList" :key="index" :column="1" border>
              <el-descriptions-item v-for="item in refundFields" :key="item.key" :label="item.label">
                {{ safeRecordValue(refund, item.key) }}
              </el-descriptions-item>
              <el-descriptions-item label="退款状态">{{ statusText(refund.refundStatus, refundStatuses) }}</el-descriptions-item>
            </el-descriptions>
          </template>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup name="OrderList" lang="ts">
import { computed, reactive, ref, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import FileSaver from 'file-saver';
import { listOrders, getOrderStatistics, getOrder, exportOrders } from '@/api/order';
import { displayAmount, statusText, orderCoveragePeriods, orderProductGroups, orderSections, orderFieldValue, safeRecordValue, refundStatusDefaults, type OrderField } from '@/api/order/contract';
import { getDicts } from '@/api/system/dict/data';
import type { OrderQuery, OrderStatistics, OrderVO } from '@/api/order/types';
const route = useRoute();
const router = useRouter();
const productId = computed(() => typeof route.query.productId === 'string' && /^[1-9]\d*$/.test(route.query.productId) ? route.query.productId : '');
const query = reactive<OrderQuery>({ productId: '', pageNum: 1, pageSize: 10, orderNo: '', orderData: '', payStatus: '' });
const dateRange = ref<string[]>([]);
const orders = ref<OrderVO[]>([]);
const total = ref(0);
const columns = ref<OrderField[]>([]);
const tableColumns = computed(() => columns.value.map((field) => ({
  ...field,
  isIdentityNumber: field.label.includes('身份证')
})));
const statistics = ref<OrderStatistics>({});
const loading = ref(false);
const exporting = ref(false);
const error = ref('');
const drawerVisible = ref(false);
const detailLoading = ref(false);
const detailError = ref('');
const selected = ref<OrderVO>();
const selectedProductGroups = computed(() => orderProductGroups(selected.value?.orderData));
const selectedCoverage = computed(() => selected.value ? orderCoveragePeriods(selected.value) : []);
const detailFieldLabels = ref<OrderField[]>([]);
const selectedSections = computed(() => selected.value ? orderSections(selected.value, detailFieldLabels.value) : []);
let sequence = 0;
let detailSequence = 0;
const dictionaries = reactive<Record<'payStatus' | 'orderStatus', {label: string; value: string}[]>>({ payStatus: [], orderStatus: [] });
// Never expose gateway requests, responses or callback payloads.
const paymentFields = [{key: 'paymentNo', label: '支付编号'}, {key: 'payChannelName', label: '渠道名称'}, {key: 'transactionId', label: '第三方交易号'}, {key: 'payAmount', label: '金额（元）'}, {key: 'payTime', label: '支付时间'}];
const refundFields = [{key: 'refundNo', label: '退款编号'}, {key: 'transactionId', label: '第三方退款交易号'}, {key: 'refundAmount', label: '退款金额（元）'}, {key: 'refundTime', label: '退款时间'}];
const refundStatuses = ref(refundStatusDefaults);
const statisticFields: {key: keyof OrderStatistics; label: string}[] = [
  { key: 'totalNum', label: '订单总数' }, { key: 'payNum', label: '已支付' }, { key: 'unPayNum', label: '未支付（含取消、关闭）' },
  { key: 'refundNum', label: '已退款' }, { key: 'payAmount', label: '已支付金额（元）' },
  { key: 'refundAmount', label: '已退款金额（元）' }
];
const snapshot = (): OrderQuery => ({ ...query, productId: productId.value, beginCreateTime: dateRange.value?.[0], endCreateTime: dateRange.value?.[1] });
const message = (e: unknown) => e instanceof Error ? e.message : '请求失败，请重试';
const load = async () => {
  const current = ++sequence;
  error.value = '';
  if (!productId.value) {
    orders.value = []; columns.value = []; total.value = 0; statistics.value = {};
    loading.value = false;
    return;
  }
  loading.value = true;
  const params = snapshot();
  const [list, stats] = await Promise.allSettled([listOrders(params), getOrderStatistics(params.productId)]);
  if (current !== sequence) return;
  if (list.status === 'fulfilled') {
    orders.value = list.value.rows;
    columns.value = list.value.columns;
    total.value = list.value.total;
  } else {
    orders.value = [];
    columns.value = [];
    error.value = message(list.reason);
  }
  if (stats.status === 'fulfilled') statistics.value = stats.value;
  else error.value = [error.value, '统计加载失败'].filter(Boolean).join('；');
  loading.value = false;
};
const search = () => { query.pageNum = 1; void load(); };
const reset = () => { query.orderNo = ''; query.orderData = ''; query.payStatus = ''; dateRange.value = []; search(); };
const showDetail = async (row: OrderVO) => {
  const current = ++detailSequence;
  // Keep this opening's labels stable even if the background list is refreshed or paginated.
  detailFieldLabels.value = columns.value.map((field) => ({ ...field }));
  selected.value = undefined; detailError.value = ''; drawerVisible.value = true; detailLoading.value = true;
  try { const result = await getOrder(row.orderId); if (current === detailSequence) selected.value = result; }
  catch (e) { if (current === detailSequence) detailError.value = message(e); }
  finally { if (current === detailSequence) detailLoading.value = false; }
};
const download = async () => {
  if (exporting.value || !productId.value) return;
  exporting.value = true;
  const params = snapshot();
  try { const file = await exportOrders(params); FileSaver.saveAs(file.blob, `订单_${params.productId}.${file.extension}`); }
  catch (e) { ElMessage.error(message(e)); }
  finally { exporting.value = false; }
};
watch(productId, () => {
  detailSequence++;
  drawerVisible.value = false;
  selected.value = undefined;
  query.pageNum = 1;
  orders.value = [];
  columns.value = [];
  total.value = 0;
  statistics.value = {};
  reset();
}, { immediate: true });
onMounted(async () => {
  void getDicts('pay_refund_status').then((result) => {
    const options = (result.data || []).filter((item) => /^[A-Z_]+$/.test(String(item.dictValue))).map((item) => ({ label: item.dictLabel, value: String(item.dictValue) }));
    refundStatuses.value = [...options, ...refundStatusDefaults.filter((fallback) => !options.some((item) => item.value === fallback.value))];
  }).catch(() => { /* Keep confirmed SUCCESS fallback; other codes remain unknown. */ });
  await Promise.allSettled((Object.keys(dictionaries) as (keyof typeof dictionaries)[]).map(async (key) => {
    const names = {payStatus: 'pay_status', orderStatus: 'pay_order_status'};
    const result = await getDicts(names[key]);
    dictionaries[key] = (result.data || []).map((item) => ({ label: item.dictLabel, value: String(item.dictValue) }));
  }));
});
</script>
<style scoped>
.identity-number { white-space: nowrap; }
.order-filters { display: flex; flex-wrap: wrap; gap: 16px 24px; margin-bottom: 18px; }
.order-filters :deep(.el-form-item) { margin: 0; max-width: 100%; }
.order-filters :deep(.el-form-item__label) { flex-shrink: 0; white-space: nowrap; }
.statistics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 16px 0; }
.statistics strong { font-size: 24px; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; background: #f5f7fa; padding: 12px; }
.el-pagination { margin-top: 20px; flex-wrap: wrap; }
</style>
