# AGENT.md 项目上下文文档

> 二期开发先读[二期开发入口](./docs/二期开发入口.md)，内含产品结论、待确认项、原型链接及代码位置。

> 2026-12-23 更新业务阅读入口。先读 [PC 开发交接入口](./docs/开发交接入口.md) 和 [项目说明](./项目说明.md)。以下依赖清单保留自技术栈快照。

## 项目简介

本仓库是正方形保险项目的 PC 管理前端，基于 RuoYi-Vue-Plus，包含产品配置、横幅、合作保险公司及订单页面。当前指定的 84 项本地测试有 83 项通过，真实账号权限和端到端验收仍待完成。独立销售端登录及登录成功页已在二期分支提交。

包名称：`ruoyi-vue-plus`；版本：`5.6.2-2.6.2`；独立仓库；根配置未声明 workspaces。

## 技术栈

- 框架：Vue 3.5.30、Vue Router 5.0.3、RuoYi-Vue-Plus。
- 语言：TypeScript；`compilerOptions.strict` 已开启。 `noImplicitAny`、`strictFunctionTypes`、`strictNullChecks` 被单独关闭。
- 样式方案：SCSS、UnoCSS、Element Plus 样式。
- 状态管理：Pinia 3.0.4。
- UI 组件库：Element Plus 2.13.5；另有 vxe-table、图标及富文本组件。
- 构建工具：Vite 7.3.2，Vue 自动导入及组件插件。
- 测试工具：Vitest 4.0.18；工作区存在 `vitest.config.ts`。
- 包管理与 Monorepo：README 使用 npm，仓库存在 `yarn.lock`；没有 packageManager 或 workspaces 声明，团队实际锁文件策略【待人工补充】。

### 可用脚本

| 名称 | 实际命令 |
| --- | --- |
| `dev` | `vite serve --mode development` |
| `build:prod` | `vite build --mode production` |
| `build:dev` | `vite build --mode development` |
| `preview` | `vite preview` |
| `lint:eslint` | `eslint` |
| `lint:eslint:fix` | `eslint --fix` |
| `prettier` | `prettier --write .` |

## 目录概览

```text
Insurance-mana-front/
  AGENT.md
  项目说明.md
  bin/
  docs/
    原型与功能索引.md
    接口与数据模型.md
    后续开发指南.md
  html/
  public/
  src/
    App.vue
    animate.ts
    api/
    assets/
    components/
    directive/
    enums/
    hooks/
    lang/
    layout/
    main.ts
    permission.ts
    plugins/
    router/
    settings.ts
    store/
    types/
    utils/
    views/
  vite/
```

构建产物、缓存、依赖目录与隐藏配置目录未展开。

## 项目编码规范

- `tsconfig.json`：`@/*` 映射 `src/*`，模块解析为 Bundler；启用大小写一致性。
- `.prettierrc`：单引号、分号、2 空格、行宽 150、无末尾逗号；产品配置页面单独使用 4 空格。
- `.editorconfig`：UTF-8、2 空格、LF；Markdown 有单独换行和空白规则。
- `eslint.config.ts`：Vue 基础规则、TypeScript 推荐规则和 Prettier 错误检查；显式关闭部分 any、未使用变量及组件多词名称限制。
- 现有代码惯例：Vue 单文件组件、Composition API、`script setup`、scoped SCSS；请求集中在 API 模块。

## 项目依赖 & 内置组件库

以下为根 `package.json` 的全部直接声明版本，未列出传递依赖。

### 运行依赖

| 依赖 | 声明版本 |
| --- | --- |
| `@element-plus/icons-vue` | `2.3.2` |
| `@highlightjs/vue-plugin` | `2.1.2` |
| `@vueup/vue-quill` | `1.2.0` |
| `@vueuse/core` | `14.2.1` |
| `animate.css` | `4.1.1` |
| `await-to-js` | `3.0.0` |
| `axios` | `1.13.6` |
| `crypto-js` | `4.2.0` |
| `echarts` | `6.0.0` |
| `element-plus` | `2.13.5` |
| `file-saver` | `2.0.5` |
| `highlight.js` | `11.11.1` |
| `image-conversion` | `2.1.1` |
| `js-cookie` | `3.0.5` |
| `jsencrypt` | `3.5.4` |
| `nprogress` | `0.2.0` |
| `pinia` | `3.0.4` |
| `screenfull` | `6.0.2` |
| `vue` | `3.5.30` |
| `vue-cropper` | `1.1.4` |
| `vue-i18n` | `11.3.0` |
| `vue-json-pretty` | `2.6.0` |
| `vue-router` | `5.0.3` |
| `vue-types` | `6.0.0` |
| `vxe-table` | `4.18.1` |

### 开发依赖

| 依赖 | 声明版本 |
| --- | --- |
| `@iconify/json` | `^2.2.448` |
| `@types/crypto-js` | `4.2.2` |
| `@types/file-saver` | `2.0.7` |
| `@types/js-cookie` | `3.0.6` |
| `@types/node` | `^25.4.0` |
| `@types/nprogress` | `0.2.3` |
| `@unocss/preset-attributify` | `66.6.6` |
| `@unocss/preset-icons` | `66.6.6` |
| `@unocss/preset-uno` | `66.6.6` |
| `@vitejs/plugin-vue` | `6.0.4` |
| `@vue/compiler-sfc` | `3.5.30` |
| `@vue/eslint-config-prettier` | `10.2.0` |
| `@vue/eslint-config-typescript` | `14.6.0` |
| `autoprefixer` | `10.4.27` |
| `eslint` | `9.39.1` |
| `eslint-plugin-prettier` | `5.5.5` |
| `eslint-plugin-vue` | `9.33.0` |
| `globals` | `17.4.0` |
| `prettier` | `3.8.1` |
| `sass` | `1.98.0` |
| `typescript` | `~5.9.3` |
| `unocss` | `66.6.6` |
| `unplugin-auto-import` | `21.0.0` |
| `unplugin-icons` | `23.0.1` |
| `unplugin-vue-components` | `31.0.0` |
| `unplugin-vue-setup-extend-plus` | `1.0.1` |
| `vite` | `7.3.2` |
| `vite-plugin-svg-icons-ng` | `^1.5.2` |
| `vite-plugin-vue-devtools` | `8.0.7` |
| `vitest` | `4.0.18` |
| `vue-tsc` | `^3.2.5` |

### 同级依赖

未声明。

### 可选依赖

未声明。

### 已确认的组件与工具能力

- Element Plus 与 `@element-plus/icons-vue`：表格、表单、弹窗、上传、分页和图标。
- `@vueup/vue-quill`：富文本；`@vueuse/core`：组合式工具；FileSaver：下载；Axios：请求。
- `src/components`：本地组件目录；公开业务用法详见源码及跨端文档，没有独立内部组件包声明。
- `vite/plugins`：自动导入、组件、图标、SVG 与 UnoCSS 等插件。

## 业务边界 & 业务特殊规则

跨端业务规则、原型差异和当前实现状态详见[项目说明](./项目说明.md)；本仓库 `AGENT.md` 不替代业务规格。

待确认事项包括正式条款和费率、学校数据源、投保去重规则、交易契约边界、发布规则和数据权限。
