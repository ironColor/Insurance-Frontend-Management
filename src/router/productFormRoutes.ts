import type { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';

const insuranceCompanyForm = {
  createTitle: '新增合作保险公司',
  editTitle: '编辑合作保险公司',
  component: () => import('@/views/product/insuranceCompany/form.vue')
};

const productForms = new Map([
  ['product/insCompany/index', insuranceCompanyForm],
  ['product/insuranceCompany/index', insuranceCompanyForm],
  [
    'product/banner/index',
    {
      createTitle: '新增 Banner 图',
      editTitle: '编辑 Banner 图',
      component: () => import('@/views/product/banner/form.vue')
    }
  ]
]);

// 从有权访问的菜单生成隐藏表单路由，并沿用服务端配置的列表地址。
export const getProductFormRoutes = (routes: RouteRecordRaw[], parentPath = ''): RouteRecordRaw[] =>
  routes.flatMap((route) => {
    const path = route.path.startsWith('/') ? route.path : `${parentPath}/${route.path}`;
    const listPath = path.replace(/\/$/, '');
    if (route.children?.length) return getProductFormRoutes(route.children, listPath);

    const form = typeof route.component === 'string' ? productForms.get(route.component) : undefined;
    if (!form) return [];

    return [
      {
        path: `${listPath}/form`,
        component: Layout,
        hidden: true,
        children: [
          {
            path: 'new',
            name: `${listPath}/form/new`,
            component: form.component,
            meta: { title: form.createTitle, activeMenu: listPath, noCache: true }
          },
          {
            path: 'edit/:id',
            name: `${listPath}/form/edit`,
            component: form.component,
            meta: { title: form.editTitle, activeMenu: listPath, noCache: true }
          }
        ]
      }
    ];
  });
