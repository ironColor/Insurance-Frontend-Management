import request from '@/utils/request';
import { getDicts } from '@/api/system/dict/data';
import { listDept } from '@/api/system/dept';
import type { DeptVO } from '@/api/system/dept/types';
import type { ApiBlockConfig, ApiDoc, ApiMedia, ApiPlanGroup, ApiProduct, ApiServicePhone, ProductId } from './apiTypes';
import type { ProductConfig, ProductConfigSection, ProductDictionaries, ProductQuery } from './types';
import { createProductConfig, toAgreement, toProductConfig, toProductRequest, toProductRow } from './mapper';
import { toBusinessDepartmentTree } from './business-departments';

const productUrl = '/product/product';

export const listProducts = async (query: ProductQuery) => {
  const response = await request<ApiProduct[]>({
    url: `${productUrl}/list`,
    method: 'get',
    params: {
      pageNum: query.pageNum,
      pageSize: query.pageSize,
      productCode: query.productCode || undefined,
      productName: query.productName || undefined,
      businessDeptId: query.businessDeptId,
      businessDeptName: query.businessUnit || undefined,
      status: query.status
    }
  });
  return { rows: (response.rows || []).map(toProductRow), total: response.total || 0 };
};

export const changeProductStatus = (productId: ProductId, status: '0' | '1') =>
  request({ url: `${productUrl}/editStatus`, method: 'put', data: { productId, status } });

const productPath = (id: ProductId) => `${productUrl}/${encodeURIComponent(String(id))}`;

const readProductList = async <T extends object>(url: string, params?: { classify: string }): Promise<T[]> => {
  const { data } = await request<T[]>({ url, method: 'get', ...(params ? { params } : {}) });
  if (!Array.isArray(data) || data.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('产品配置接口返回的列表格式异常');
  }
  return data;
};

const readProductDocuments = async (id: ProductId, classify: '1' | '2' | '3'): Promise<ApiDoc[]> => {
  const path = classify === '1' ? 'forceDoc' : 'doc';
  const documents = await readProductList<ApiDoc>(`${productPath(id)}/${path}`, { classify });
  if (documents.some((doc) => doc.classify != null && String(doc.classify) !== classify)) {
    throw new Error('产品文件接口返回的分类与请求不一致');
  }
  return documents.map((doc) => ({ ...doc, classify }));
};

export const listProductDocuments = async (productId: ProductId, classify: '2' | '3') =>
  (await readProductDocuments(productId, classify)).map(toAgreement);

export const getProductBlocks = (id: ProductId) => readProductList<ApiBlockConfig>(`${productPath(id)}/block`);

export const getProductDocument = async (docId: ProductId) => {
  const response = await request<ApiDoc>({ url: `/product/doc/${docId}`, method: 'get' });
  return toAgreement(response.data);
};

export const saveProductDocument = (doc: ApiDoc) => request({ url: '/product/doc', method: doc.docId == null ? 'post' : 'put', data: doc });

export const deleteProductDocument = (docId: ProductId) => request({ url: `/product/doc/${docId}`, method: 'delete' });

const readProductBase = async (id: ProductId): Promise<ApiProduct> => {
  const { data } = await request<ApiProduct>({ url: `${productPath(id)}/base`, method: 'get' });
  if (!data || String(data.productId) !== String(id)) throw new Error('产品基本信息与请求的产品不一致');
  // 子配置由独立接口返回，避免基础信息回读覆盖其他页签。
  const { media, planGroupList, blockConfigList, servicePhoneList, forceDocList, docList, ...base } = data;
  if (base.isEdit == null) {
    const summary = await request<ApiProduct[]>({
      url: `${productUrl}/list`,
      method: 'get',
      params: { productId: id, productCode: base.productCode, pageNum: 1, pageSize: 100 }
    });
    const row = summary.rows?.find((item) => String(item.productId) === String(id));
    if (!row || row.isEdit == null) throw new Error('接口未返回产品编辑状态，无法确认当前配置是否允许修改');
    base.isEdit = row.isEdit;
    base.orderNum = row.orderNum;
  }
  return base;
};

export const getProductConfig = async (id?: ProductId, section: ProductConfigSection | 'all' = 'all'): Promise<ProductConfig> => {
  if (id == null) return createProductConfig();
  const path = productPath(id);
  const readers: Record<ProductConfigSection, () => Promise<Partial<ApiProduct>>> = {
    basic: () => readProductBase(id),
    plan: async () => ({ planGroupList: await readProductList<ApiPlanGroup>(`${path}/plan`) }),
    intro: async () => {
      const [{ data: media }, servicePhoneList] = await Promise.all([
        request<ApiMedia>({ url: `${path}/media`, method: 'get' }),
        readProductList<ApiServicePhone>(`${path}/phone`)
      ]);
      if (media != null && (typeof media !== 'object' || Array.isArray(media))) throw new Error('宣传介绍接口返回的数据格式异常');
      return { media: media ?? undefined, servicePhoneList };
    },
    fields: async () => ({ blockConfigList: await getProductBlocks(id) }),
    read: async () => ({ forceDocList: await readProductDocuments(id, '1') }),
    agreement: async () => ({ docList: (await Promise.all([readProductDocuments(id, '2'), readProductDocuments(id, '3')])).flat() })
  };
  const parts = await Promise.all((section === 'all' ? Object.values(readers) : [readers[section]]).map((read) => read()));
  return toProductConfig(Object.assign({ productId: id }, ...parts));
};

/** 临时保存提交整个配置；普通保存提交当前页签，新增配置由后端返回主键。 */
export const saveProductConfig = async (config: ProductConfig, section: ProductConfigSection | 'all' = 'all'): Promise<ProductId> => {
  const data = toProductRequest(config);
  if (config.productId == null) {
    const response = await request<ApiProduct>({ url: section === 'basic' ? productUrl : `${productUrl}/addAll`, method: 'post', data });
    const productId = response.data?.productId;
    if (productId == null) throw new Error('保存接口未返回产品ID，请检查后端响应');
    return productId;
  }
  const sectionPaths: Record<ProductConfigSection, string> = {
    basic: productUrl,
    plan: `${productUrl}/${config.productId}/plan`,
    intro: `${productUrl}/${config.productId}/media`,
    fields: `${productUrl}/${config.productId}/block`,
    read: `${productUrl}/${config.productId}/forceDoc`,
    agreement: `${productUrl}/${config.productId}/doc`
  };
  if (section !== 'basic' && section !== 'all') delete data.logoUrl;
  await request({ url: section === 'all' ? `${productUrl}/editAll` : sectionPaths[section], method: 'put', data });
  return config.productId;
};

export const getProductQrCode = async (productId: ProductId): Promise<Blob> => {
  const blob = await request<never, Blob>({
    url: `${productUrl}/${productId}/qrcode`,
    method: 'post',
    data: {
      productId,
      page: 'pages/index/index',
      params: { productId: String(productId) },
      encodeMode: 'SHORT_CODE',
      width: 430
    },
    responseType: 'blob'
  });
  if (blob.type.includes('json') || blob.type.startsWith('text/')) {
    let message = '二维码生成失败';
    const body = await blob.text();
    try {
      const response = JSON.parse(body);
      message = response.msg || message;
    } catch {
      message = body.trim() || message;
    }
    throw new Error(message);
  }
  if (!blob.size) throw new Error('二维码接口返回了空图片');
  return blob;
};

export const listBusinessDepartments = async (): Promise<DeptVO[]> => {
  const response = await listDept();
  return (response.data || []).filter((dept: DeptVO) => dept.status === '0');
};

export const listBusinessDepartmentTree = async () => {
  const response = await listDept();
  return toBusinessDepartmentTree(response.data || []);
};

export const getProductDictionaries = async (): Promise<ProductDictionaries> => {
  const dictionaryNames = ['pro_field_type', 'pro_valid_type', 'pro_busi_valid_type', 'pro_agreement_type'];
  const results = await Promise.all(dictionaryNames.map((name) => getDicts(name)));
  const [fieldTypes, formatRules, businessRules, agreementTypes] = results.map((response) =>
    (response.data || []).map((item) => ({ label: item.dictLabel, value: item.dictValue }))
  );
  return { fieldTypes, formatRules, businessRules, agreementTypes };
};
