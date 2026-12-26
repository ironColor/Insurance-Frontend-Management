<template>
    <div v-loading="loading || saving" class="config-page">
        <div class="config-shell">
            <header class="config-header">
                <div>
                    <div class="config-title">产品配置 <el-tag v-if="isCopy" type="warning" effect="plain">复制新增</el-tag></div>
                    <div class="config-subtitle">配置共用基本信息、各产品方案及前端展示内容</div>
                </div>
            </header>

            <nav class="config-nav">
                <button v-for="item in tabs" :key="item.name" :class="{ active: activeTab === item.name }" @click="activeTab = item.name">
                    {{ item.label }}
                </button>
            </nav>

            <el-alert v-if="loadFailed" :title="loadError" type="error" :closable="false" show-icon />
            <main class="config-body">
                <section v-show="activeTab === 'basic'" class="plan-content">
                    <el-alert
                        v-if="hasOrders"
                        class="order-lock-tip"
                        title="该产品已有订单，产品名称、产品编码和业务归属已锁定"
                        type="warning"
                        :closable="false"
                        show-icon
                    />
                    <div class="basic-card">
                        <div class="section-title blue-title">基本信息</div>
                        <el-form :model="form" label-position="top" class="basic-grid">
                            <el-form-item label="产品名称" required
                                ><el-input
                                    v-model="form.name"
                                    :disabled="hasOrders"
                                    :maxlength="PRODUCT_NAME_MAX_LENGTH"
                                    show-word-limit
                                    placeholder="请输入产品名称"
                            /></el-form-item>
                            <el-form-item label="产品编码" required
                                ><el-input v-model="form.code" :disabled="hasOrders" placeholder="请输入产品编码"
                            /></el-form-item>
                            <el-form-item label="业务归属" required>
                                <el-tree-select
                                    v-model="selectedDepartmentId"
                                    :data="departmentTree"
                                    :cache-data="currentDepartmentLabel"
                                    :props="{ label: 'deptName', children: 'children' }"
                                    node-key="deptId"
                                    check-strictly
                                    default-expand-all
                                    :disabled="hasOrders"
                                    placeholder="请选择业务归属"
                                    filterable
                                />
                            </el-form-item>
                            <el-form-item label="产品缩略图">
                                <div class="product-thumbnail">
                                    <img v-if="form.logoUrl" :src="form.logoUrl" alt="产品缩略图预览" />
                                    <div>
                                        <div class="product-thumbnail-actions">
                                            <el-upload
                                                accept="image/jpeg,image/png,image/webp"
                                                :auto-upload="false"
                                                :show-file-list="false"
                                                :disabled="thumbnailControlsDisabled"
                                                :on-change="handleThumbnailChange"
                                            >
                                                <el-button link type="primary" :disabled="thumbnailControlsDisabled" :loading="Boolean(thumbnailUpload)">
                                                    {{ form.logoUrl ? '更换缩略图' : '上传缩略图' }}
                                                </el-button>
                                            </el-upload>
                                            <el-button
                                                v-if="form.logoUrl"
                                                link
                                                type="danger"
                                                :disabled="thumbnailControlsDisabled"
                                                @click="form.logoUrl = ''"
                                            >
                                                移除
                                            </el-button>
                                        </div>
                                        <small>展示在小程序首页产品卡片，建议使用 16:9 的图片。</small>
                                    </div>
                                </div>
                            </el-form-item>
                        </el-form>
                    </div>

                    <div class="block-title"><b>页面展示配置</b><span>方案详情页顶部</span></div>
                    <el-form label-position="top"
                        ><el-form-item label="顶部横幅副标题"
                            ><Editor v-model="form.subtitle" :height="160" :min-height="160" /></el-form-item
                    ></el-form>
                </section>

                <section v-show="activeTab === 'plan'" class="plan-content">
                    <el-alert
                        v-if="hasOrders"
                        class="order-lock-tip"
                        title="该产品已有订单，可修改保障期、保障责任和方案详情"
                        type="warning"
                        :closable="false"
                        show-icon
                    />
                    <div class="horizontal-tabs product-tabs">
                        <button
                            v-for="(product, index) in form.products"
                            :key="index"
                            :class="{ active: productIndex === index }"
                            @click="selectProduct(index)"
                        >
                            <span class="number-dot">{{ index + 1 }}</span
                            >{{ product.name || `产品${index + 1}` }}<el-icon v-if="!hasOrders" @click.stop="removeProduct(index)"><Close /></el-icon>
                        </button>
                        <button v-if="!hasOrders" class="add-tab" @click="addProduct()">＋ 添加产品</button>
                    </div>

                    <template v-if="currentProduct">
                        <div class="block-title"><b>产品信息</b><span>该产品独立配置</span></div>
                        <el-form label-position="top" class="product-info-grid">
                            <el-form-item label="产品名称" required
                                ><el-input v-model="currentProduct.name" :disabled="hasOrders" placeholder="请输入产品名称"
                            /></el-form-item>
                            <el-form-item label="险种类别" required
                                ><el-select v-model="currentProduct.type" :disabled="hasOrders" placeholder="请选择险种"
                                    ><el-option label="主险" value="主险" /><el-option label="附加险" value="附加险" /></el-select
                            ></el-form-item>
                            <el-form-item label="承保公司" required>
                                <el-select
                                    v-model="currentProduct.companyId"
                                    filterable
                                    :disabled="hasOrders"
                                    :loading="companyLoading"
                                    @change="changeCompany"
                                    placeholder="请选择承保公司"
                                >
                                    <el-option
                                        v-for="company in companyOptions"
                                        :key="company.companyId"
                                        :label="company.companyName"
                                        :value="company.companyId"
                                    />
                                </el-select>
                            </el-form-item>
                            <el-form-item label="是否必选"
                                ><el-checkbox v-model="currentProduct.required" :disabled="hasOrders">必选</el-checkbox></el-form-item
                            >
                            <el-form-item label="保障期" class="coverage-period-field">
                                <el-date-picker
                                    v-model="coverageRange"
                                    type="daterange"
                                    value-format="YYYY-MM-DD"
                                    format="YYYY-MM-DD"
                                    range-separator="至"
                                    start-placeholder="开始日期"
                                    end-placeholder="结束日期"
                                />
                            </el-form-item>
                        </el-form>

                        <div class="horizontal-tabs scheme-tabs">
                            <button
                                v-for="(plan, index) in currentProduct.plans"
                                :key="index"
                                :class="{ active: planIndex === index }"
                                @click="planIndex = index"
                            >
                                {{ plan.name || `方案${index + 1}` }}<el-icon v-if="!hasOrders" @click.stop="removePlan(index)"><Close /></el-icon>
                            </button>
                            <button v-if="!hasOrders" class="add-tab dashed" @click="addPlan">＋ 添加方案</button>
                        </div>

                        <template v-if="currentPlan">
                            <div class="scheme-card">
                                <label>方案名称</label><el-input v-model="currentPlan.name" :disabled="hasOrders" placeholder="请输入方案名称" />
                                <label for="plan-premium">保费</label>
                                <el-input
                                    id="plan-premium"
                                    v-model="planPremiumInput"
                                    class="premium-input"
                                    inputmode="decimal"
                                    input-style="text-align: center"
                                    :disabled="hasOrders"
                                    @blur="resetPremiumDraft"
                                />
                                <span class="unit">元/年</span>
                            </div>

                            <div class="table-title">
                                <div><b>保障责任</b><span>该方案的保障项目</span></div>
                                <el-button link type="primary" @click="currentPlan.protections.push({ name: '', amount: '' })"
                                    >＋ 添加保障项</el-button
                                >
                            </div>
                            <el-table :data="currentPlan.protections" border empty-text="暂无保障责任，请点击添加保障项">
                                <el-table-column type="index" label="序号" width="68" align="center" />
                                <el-table-column label="保障项目"
                                    ><template #default="s"><el-input v-model="s.row.name" placeholder="请输入保障项目" /></template
                                ></el-table-column>
                                <el-table-column label="保障金额" width="240"
                                    ><template #default="s"><el-input v-model="s.row.amount" placeholder="请输入金额" /></template
                                ></el-table-column>
                                <el-table-column label="操作" width="86" align="center"
                                    ><template #default="s"
                                        ><el-button link type="danger" @click="currentPlan.protections.splice(s.$index, 1)">删除</el-button></template
                                    ></el-table-column
                                >
                            </el-table>
                            <div class="block-title detail-title"><b>方案详情</b><span>支持富文本、图片和视频</span></div>
                            <Editor v-model="currentPlan.description" :height="220" :min-height="220" video-upload table-paste :video-file-size="100" />
                        </template>
                        <el-empty v-else :image-size="72" :description="hasOrders ? '暂无方案' : '暂无方案，请点击添加方案'" />
                    </template>
                    <el-empty v-else :image-size="88" :description="hasOrders ? '暂无产品' : '暂无产品，请点击添加产品'" />
                </section>

                <section v-show="activeTab === 'intro'" class="normal-section intro-section">
                    <IntroductionConfig v-model="form" @uploading="mediaUploading = $event" />
                </section>

                <section v-show="activeTab === 'fields'" class="normal-section">
                    <InsuredFieldsConfig v-model="form.fieldGroups" :disabled="hasOrders" :dictionaries="dictionaries" />
                </section>

                <section v-show="activeTab === 'read'" class="normal-section">
                    <el-alert
                        class="read-tip"
                        title="强制阅读内容将在投保流程中展示，用户必须完成阅读（滑到底部或阅读满指定时长）后方可继续投保。内容使用富文本编辑，支持字体大小、颜色、对齐等格式。"
                        type="info"
                        :closable="false"
                        show-icon
                    />

                    <section class="read-rule-card" aria-labelledby="read-rule-title">
                        <div class="read-rule-heading">
                            <div>
                                <h3 id="read-rule-title">其他协议统一阅读规则</h3>
                                <p>下面所有强制阅读文档统一使用此规则，新添加的文档也会自动继承。</p>
                            </div>
                            <el-tag type="primary" effect="light">统一设置</el-tag>
                        </div>
                        <div class="read-mode-group global-read-mode">
                            <el-checkbox
                                v-model="form.forceReadRule.requireScroll"
                                @change="syncForceReadRule"
                                :disabled="form.forceReadRule.requireScroll && !form.forceReadRule.requireDuration"
                                >强制滑到底部</el-checkbox
                            >
                            <span class="duration-option">
                                <el-checkbox
                                    v-model="form.forceReadRule.requireDuration"
                                    @change="syncForceReadRule"
                                    :disabled="form.forceReadRule.requireDuration && !form.forceReadRule.requireScroll"
                                    >阅读满</el-checkbox
                                >
                                <el-input-number
                                    v-model="form.forceReadRule.seconds"
                                    @change="syncForceReadRule"
                                    :min="1"
                                    :controls="false"
                                    :disabled="!form.forceReadRule.requireDuration"
                                />
                                <span class="unit">秒</span>
                            </span>
                        </div>
                        <p class="read-rule-summary">当前规则：{{ forceReadRuleSummary }}</p>
                    </section>

                    <el-card v-for="(x, i) in form.forceRead" :key="i" shadow="never" class="read-card" :class="{ 'is-important': x.important }">
                        <template #header>
                            <div class="read-card-header">
                                <div class="read-card-name">
                                    <span class="read-index">{{ i + 1 }}</span>
                                    <b>{{ x.important ? '重要提示信息' : x.title || `阅读内容${i + 1}` }}</b>
                                    <el-tag v-if="x.important" type="danger" effect="light" size="small">重要</el-tag>
                                </div>
                                <div v-if="x.important" class="read-mode-header">
                                    <span class="read-mode-label">展示方式：</span>
                                    <span class="read-mode-static"><span class="read-mode-dot"></span>悬浮展示</span>
                                </div>
                                <div v-if="!x.important" class="read-card-actions">
                                    <el-button link :disabled="i === 0 || form.forceRead[i - 1]?.important" @click="moveForceRead(i, -1)"
                                        ><el-icon><ArrowUp /></el-icon>上移</el-button
                                    >
                                    <el-button link :disabled="i === form.forceRead.length - 1" @click="moveForceRead(i, 1)"
                                        ><el-icon><ArrowDown /></el-icon>下移</el-button
                                    >
                                    <el-button v-if="!x.important" link type="danger" @click="removeForceRead(i)"
                                        ><el-icon><Delete /></el-icon>删除</el-button
                                    >
                                </div>
                            </div>
                        </template>

                        <el-form :model="x" label-position="top" class="read-form">
                            <el-form-item label="内容标题" required>
                                <el-input v-model="x.title" placeholder="请输入内容标题" />
                            </el-form-item>
                            <el-form-item label="阅读内容" required class="read-content-item">
                                <Editor v-model="x.content" :min-height="120" auto-height table-paste />
                            </el-form-item>
                            <div class="read-settings-grid">
                                <el-form-item v-if="!x.important" label="排序" class="read-sort-item">
                                    <el-input-number v-model="x.sort" :min="1" :controls="false" />
                                </el-form-item>
                                <el-form-item :label="x.important ? '是否展示' : '是否启用'">
                                    <div class="read-switch">
                                        <el-switch v-model="x.enabled" />
                                        <span>{{ forceReadStatusText(x) }}</span>
                                    </div>
                                </el-form-item>
                            </div>
                        </el-form>
                    </el-card>

                    <button type="button" class="add-read-card" @click="addForceRead">
                        <span class="add-read-icon">＋</span>
                        <b>添加阅读内容</b>
                        <small>使用富文本编辑，自动应用上方统一阅读规则</small>
                    </button>
                </section>

                <section v-show="activeTab === 'productFile' || activeTab === 'agreement'" class="normal-section">
                    <div class="agreement-heading">
                        <div class="section-title">{{ isProductFileTab ? '产品文件管理' : '协议配置管理' }}</div>
                    </div>

                    <div class="agreement-toolbar">
                        <el-input
                            v-model="documentFilters[documentTab].keyword"
                            clearable
                            :placeholder="isProductFileTab ? '搜索文件名称/编号' : '搜索协议标题/编号'"
                            @keyup.enter="searchAgreements"
                        />
                        <el-select
                            v-model="documentFilters[documentTab].agreementType"
                            clearable
                            :placeholder="isProductFileTab ? '全部文件类型' : '全部协议类型'"
                        >
                            <el-option v-for="item in dictionaries.agreementTypes" :key="item.value" :label="item.label" :value="item.value" />
                        </el-select>
                        <div class="agreement-query-actions">
                            <el-button type="primary" @click="searchAgreements">查询</el-button>
                            <el-button @click="resetAgreementFilters">重置</el-button>
                        </div>
                        <el-button class="agreement-add-button" type="primary" @click="openAgreementDialog()">
                            ＋ {{ isProductFileTab ? '新增产品文件' : '新增协议' }}
                        </el-button>
                    </div>

                    <div class="agreement-table-wrap">
                        <el-table
                            :key="documentTab"
                            :data="filteredAgreements"
                            border
                            :empty-text="isProductFileTab ? '暂无符合条件的产品文件' : '暂无符合条件的协议'"
                        >
                            <el-table-column label="序号" width="66" align="center">
                                <template #default="s">{{ s.$index + 1 }}</template>
                            </el-table-column>
                            <el-table-column prop="name" :label="isProductFileTab ? '文件名称' : '协议标题'" min-width="210" show-overflow-tooltip />
                            <el-table-column :label="isProductFileTab ? '文件类型' : '协议类型'" width="120">
                                <template #default="s"
                                    ><el-tag type="info" effect="plain">{{ agreementTypeLabel(s.row.agreementType) }}</el-tag></template
                                >
                            </el-table-column>
                            <el-table-column v-if="!isProductFileTab" label="版本号" width="90" align="center">
                                <template #default="s">{{ s.row.version || '-' }}</template>
                            </el-table-column>
                            <el-table-column label="内容类型" width="90" align="center">
                                <template #default="s">{{ agreementContentTypeText(s.row.contentType) }}</template>
                            </el-table-column>
                            <el-table-column label="是否启用" width="90" align="center">
                                <template #default="s">
                                    <span class="agreement-status" :class="{ disabled: !s.row.enabled }">
                                        <span class="agreement-status-dot"></span>{{ s.row.enabled ? '启用' : '停用' }}
                                    </span>
                                </template>
                            </el-table-column>
                            <el-table-column v-if="isProductFileTab" label="排序" width="70" align="center">
                                <template #default="s">{{ s.row.sort ?? '-' }}</template>
                            </el-table-column>
                            <el-table-column prop="updatedAt" label="更新时间" width="168" />
                            <el-table-column label="操作" width="118" fixed="right" align="center">
                                <template #default="s">
                                    <el-button link type="primary" @click="openAgreementDialog(s.row)">编辑</el-button>
                                    <el-button link type="danger" @click="deleteAgreement(s.row)">删除</el-button>
                                </template>
                            </el-table-column>
                        </el-table>
                    </div>

                    <el-dialog
                        v-model="agreementDialogVisible"
                        :title="`${editingAgreementIndex >= 0 ? '编辑' : '新增'}${isProductFileForm ? '产品文件' : '协议'}`"
                        width="min(860px, calc(100vw - 32px))"
                        append-to-body
                        destroy-on-close
                    >
                        <div v-loading="documentLoading" class="agreement-dialog-body">
                            <el-form :model="agreementForm" label-position="top" class="agreement-form">
                                <template v-if="isProductFileForm">
                                    <div class="agreement-form-grid">
                                        <el-form-item label="文件编号">
                                            <el-input v-model="agreementForm.code" placeholder="请输入文件编号（选填）" />
                                        </el-form-item>
                                        <el-form-item label="文件名称" required>
                                            <el-input v-model="agreementForm.name" placeholder="请输入文件名称" />
                                        </el-form-item>
                                    </div>

                                    <el-form-item label="内容类型" required>
                                        <el-radio-group v-model="agreementForm.contentType" class="content-type-options">
                                            <el-radio-button value="text">文字</el-radio-button>
                                            <el-radio-button value="link">链接</el-radio-button>
                                            <el-radio-button value="attachment">附件</el-radio-button>
                                        </el-radio-group>
                                    </el-form-item>
                                </template>

                                <div v-else class="agreement-form-grid formal-agreement-grid">
                                    <el-form-item label="协议类型" required>
                                        <el-select v-model="agreementForm.agreementType" placeholder="请选择协议类型">
                                            <el-option
                                                v-for="item in dictionaries.agreementTypes"
                                                :key="item.value"
                                                :label="item.label"
                                                :value="item.value"
                                            />
                                        </el-select>
                                    </el-form-item>
                                    <el-form-item label="协议标题" required>
                                        <el-input v-model="agreementForm.name" placeholder="请输入协议标题" />
                                    </el-form-item>
                                    <el-form-item label="协议版本号">
                                        <el-input v-model="agreementForm.version" placeholder="例如 V2.1.0" />
                                        <small class="field-tip">修改协议内容时，建议同步更新版本号</small>
                                    </el-form-item>
                                    <el-form-item label="是否启用">
                                        <div class="agreement-switch">
                                            <el-switch v-model="agreementForm.enabled" /><span>{{ agreementForm.enabled ? '启用' : '停用' }}</span>
                                        </div>
                                    </el-form-item>
                                </div>

                                <el-form-item v-if="agreementForm.contentType === 'link'" label="链接" required>
                                    <div class="agreement-link-editor">
                                        <div v-if="!agreementForm.links.length" class="agreement-link-empty">暂无链接，请点击下方“添加链接”</div>
                                        <div v-for="(link, linkIndex) in agreementForm.links" :key="linkIndex" class="agreement-link-row">
                                            <el-input v-model="link.linkName" placeholder="请输入链接名称" />
                                            <el-input v-model="link.linkUrl" placeholder="请输入以 http:// 或 https:// 开头的完整地址" />
                                            <el-button @click="testAgreementLink(link.linkUrl)">测试</el-button>
                                            <el-button link type="danger" @click="removeAgreementLink(linkIndex)">删除</el-button>
                                        </div>
                                        <el-button class="agreement-link-add" @click="addAgreementLink">＋ 添加链接</el-button>
                                    </div>
                                </el-form-item>
                                <el-form-item v-else-if="agreementForm.contentType === 'attachment'" label="上传附件" required>
                                    <el-upload
                                        class="agreement-upload"
                                        drag
                                        :auto-upload="false"
                                        :show-file-list="false"
                                        :on-change="handleAgreementFileChange"
                                    >
                                        <div class="upload-symbol">⇧</div>
                                        <div class="upload-copy">
                                            <b>{{ agreementForm.fileName || '点击或拖拽文件到此处上传' }}</b>
                                            <small>支持 PDF、Word、JPG、PNG，单个文件不超过 20MB</small>
                                        </div>
                                    </el-upload>
                                </el-form-item>
                                <el-form-item v-else :label="isProductFileForm ? '文件内容' : '协议内容'" required class="agreement-editor-item">
                                    <Editor v-model="agreementForm.content" :min-height="isProductFileForm ? 250 : 320" table-paste />
                                </el-form-item>

                                <div v-if="isProductFileForm" class="agreement-form-grid agreement-meta-grid">
                                    <el-form-item label="文件类型" required>
                                        <el-select v-model="agreementForm.agreementType" placeholder="请选择文件类型">
                                            <el-option
                                                v-for="item in dictionaries.agreementTypes"
                                                :key="item.value"
                                                :label="item.label"
                                                :value="item.value"
                                            />
                                        </el-select>
                                    </el-form-item>
                                    <el-form-item label="排序">
                                        <el-input-number v-model="agreementForm.sort" :min="1" :controls="false" />
                                    </el-form-item>
                                    <el-form-item label="是否启用">
                                        <div class="agreement-switch">
                                            <el-switch v-model="agreementForm.enabled" /><span>{{ agreementForm.enabled ? '启用' : '停用' }}</span>
                                        </div>
                                    </el-form-item>
                                    <el-form-item label="备注" class="agreement-remark-item">
                                        <el-input v-model="agreementForm.remark" type="textarea" :rows="3" placeholder="请输入备注信息" />
                                    </el-form-item>
                                </div>
                            </el-form>
                        </div>

                        <template #footer>
                            <el-button @click="agreementDialogVisible = false">取消</el-button>
                            <el-button
                                type="primary"
                                :disabled="agreementUploading || documentLoading"
                                :loading="documentSaving"
                                @click="saveAgreementConfig"
                                >保存配置</el-button
                            >
                        </template>
                    </el-dialog>
                </section>
            </main>

            <footer class="config-footer">
                <el-button @click="cancelConfiguration">取消</el-button>
                <el-button
                    :loading="saving"
                    :disabled="saveDisabled"
                    @click="save(true)"
                    >临时保存</el-button
                >
                <el-button
                    type="primary"
                    :loading="saving"
                    :disabled="saveDisabled"
                    @click="save(false)"
                    >{{ '保存配置' }}</el-button
                >
            </footer>
        </div>
    </div>
</template>

<script setup name="ProductConfig" lang="ts">
import { ArrowDown, ArrowUp, Close, Delete } from '@element-plus/icons-vue';
import InsuredFieldsConfig from './components/InsuredFieldsConfig.vue';
import IntroductionConfig from './components/IntroductionConfig.vue';
import { listEnabledInsuranceCompanies } from '@/api/product/insuranceCompany';
import type { InsuranceCompanyVO } from '@/api/product/insuranceCompany/types';
import {
    deleteProductDocument,
    getProductConfig,
    getProductDictionaries,
    getProductDocument,
    listBusinessDepartmentTree,
    listProductDocuments,
    saveProductConfig,
    saveProductDocument
} from '@/api/product/productManagement';
import { findBusinessDepartment, type BusinessDepartmentOption } from '@/api/product/productManagement/business-departments';
import { createFieldGroup } from '@/api/product/productManagement/fieldDefaults';
import { createProductConfig, toProductRequest } from '@/api/product/productManagement/mapper';
import { findUnconfirmedCoverageGroup } from '@/api/product/productManagement/coverage';
import { findInvalidCoveragePeriod, findInvalidProtectionAmount, productImageError } from '@/api/product/productManagement/validation';
import { uploadProductFile } from '@/api/product/uploadImage';
import { hasRequestErrorNotification } from '@/utils/request';
import type {
    AgreementConfigItem,
    AgreementConfigType,
    ForceReadItem,
    ProductConfig,
    ProductConfigSection,
    ProductDictionaries
} from '@/api/product/productManagement/types';
import type { UploadFile } from 'element-plus';

const route = useRoute();
const router = useRouter();
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
type ProductConfigTab = ProductConfigSection | 'productFile';
const tabs: { name: ProductConfigTab; label: string }[] = [
    { name: 'basic', label: '基础信息配置' },
    { name: 'plan', label: '产品配置' },
    { name: 'intro', label: '介绍页配置' },
    { name: 'fields', label: '投保信息配置' },
    { name: 'read', label: '强制阅读' },
    { name: 'productFile', label: '产品文件' },
    { name: 'agreement', label: '协议配置' }
];
const departmentTree = ref<BusinessDepartmentOption[]>([]);
const dictionaries = reactive<ProductDictionaries>({ fieldTypes: [], formatRules: [], businessRules: [], agreementTypes: [] });
const agreementTypeLabel = (value: string) => dictionaries.agreementTypes.find((item) => item.value === value)?.label || value;
const createEmptyAgreement = (configType: AgreementConfigType): AgreementConfigItem => ({
    apiData: undefined,
    id: undefined,
    configType,
    code: '',
    name: '',
    agreementType: dictionaries.agreementTypes[0]?.value || '',
    version: '',
    contentType: 'text',
    content: '',
    links: [],
    fileName: '',
    filePath: '',
    enabled: true,
    sort: 1,
    remark: '',
    updatedAt: ''
});
const getInitialTab = () => tabs.find((item) => item.name === route.query.tab)?.name ?? 'basic';
const activeTab = ref<ProductConfigTab>(getInitialTab());
const isProductFileTab = computed(() => activeTab.value === 'productFile');
const documentTab = computed<AgreementConfigType>(() => (isProductFileTab.value ? 'productFile' : 'agreement'));
const productIndex = ref(0);
const planIndex = ref(0);
const saving = ref(false);
const loading = ref(false);
const loadError = ref('');
const loadFailed = computed(() => Boolean(loadError.value));
const mediaUploading = ref(false);
const thumbnailUpload = shallowRef<Promise<string>>();
const agreementUploading = ref(false);
const documentSaving = ref(false);
const documentLoading = ref(false);
const thumbnailControlsDisabled = computed(() => loading.value || loadFailed.value || saving.value || Boolean(thumbnailUpload.value));
const saveDisabled = computed(
    () => loading.value || loadFailed.value || Boolean(thumbnailUpload.value) || mediaUploading.value || agreementUploading.value || documentSaving.value
);
let agreementUploadSequence = 0;
const companyLoading = ref(false);
const companyOptions = ref<InsuranceCompanyVO[]>([]);
const createDocumentFilter = () => ({ keyword: '', agreementType: '' });
const documentFilters = reactive({ productFile: createDocumentFilter(), agreement: createDocumentFilter() });
const documentQueries = reactive({ productFile: createDocumentFilter(), agreement: createDocumentFilter() });
const agreementDialogVisible = ref(false);
const editingAgreementIndex = ref(-1);
const agreementForm = reactive<AgreementConfigItem>(createEmptyAgreement('productFile'));
const ensureAgreementLinks = () => {
    if (!Array.isArray(agreementForm.links)) agreementForm.links = [];
    if (agreementForm.contentType === 'link' && !agreementForm.links.length) agreementForm.links.push({ linkName: '', linkUrl: '' });
};
watch(() => agreementForm.contentType, ensureAgreementLinks);
const isProductFileForm = computed(() => agreementForm.configType === 'productFile');
const isCopy = computed(() => Boolean(route.query.copy));
const PRODUCT_NAME_MAX_LENGTH = 50;
const form = reactive<ProductConfig>(createProductConfig());
const handleThumbnailChange = async ({ raw: file }: UploadFile) => {
    if (!file || thumbnailControlsDisabled.value) return;
    const message = productImageError(file);
    if (message) {
        proxy?.$modal.msgWarning(message);
        return;
    }
    const uploadRoute = router.currentRoute.value;
    const upload = uploadProductFile(file);
    thumbnailUpload.value = upload;
    try {
        const logoUrl = await upload;
        if (thumbnailUpload.value === upload && router.currentRoute.value === uploadRoute) form.logoUrl = logoUrl;
    } catch (error) {
        if (thumbnailUpload.value === upload && router.currentRoute.value === uploadRoute && error instanceof Error) proxy?.$modal.msgError(error.message);
    } finally {
        if (thumbnailUpload.value === upload) thumbnailUpload.value = undefined;
    }
};
const selectedDepartmentId = computed({
    get: () => (form.businessDeptId == null ? undefined : String(form.businessDeptId)),
    set: (deptId) => {
        form.businessDeptId = deptId;
        form.businessUnit = deptId == null ? '' : findBusinessDepartment(departmentTree.value, deptId)?.deptName || '';
    }
});
const currentDepartmentLabel = computed(() => {
    const deptId = selectedDepartmentId.value;
    if (deptId == null || !form.businessUnit || findBusinessDepartment(departmentTree.value, deptId)) return [];
    return [{ deptId, deptName: form.businessUnit }];
});
const changeCompany = () => {
    if (currentProduct.value)
        currentProduct.value.companyName =
            companyOptions.value.find((company) => company.companyId === currentProduct.value.companyId)?.companyName || '';
};
const hasOrders = computed(() => form.hasOrders && !isCopy.value);
const currentProduct = computed(() => form.products[productIndex.value]);
const currentPlan = computed(() => currentProduct.value?.plans[planIndex.value]);
const coverageRange = computed<[string, string] | null>({
    get: (): [string, string] | null => {
        const group = currentProduct.value;
        return group?.guaranteeTimeBegin && group.guaranteeTimeEnd ? [group.guaranteeTimeBegin, group.guaranteeTimeEnd] : null;
    },
    set: (range) => {
        const group = currentProduct.value;
        if (!group) return;
        group.guaranteeTimeBegin = range?.[0] || '';
        group.guaranteeTimeEnd = range?.[1] || '';
    }
});
const premiumDraft = ref<string>();
const resetPremiumDraft = () => {
    premiumDraft.value = undefined;
};
const planPremiumInput = computed({
    get: () => premiumDraft.value ?? String(currentPlan.value?.premium ?? 0),
    set: (value: string) => {
        const plan = currentPlan.value;
        if (!plan || !/^\d*\.?\d*$/.test(value)) return;
        const premium = Number(value) || 0;
        if (premium > Number.MAX_SAFE_INTEGER) return;
        // 保留输入中的小数点，提交时仍使用数值。
        premiumDraft.value = value;
        plan.premium = premium;
    }
});
watch(currentPlan, resetPremiumDraft);
const forceReadRuleSummary = computed(() => {
    const rules: string[] = [];
    if (form.forceReadRule.requireScroll) rules.push('滑到底部');
    if (form.forceReadRule.requireDuration) rules.push(`阅读满 ${form.forceReadRule.seconds} 秒`);
    return rules.join('并且');
});
const filteredAgreements = computed(() => {
    const configType = documentTab.value;
    const query = documentQueries[configType];
    const keyword = query.keyword.trim().toLowerCase();
    return form.agreements.filter((item) => {
        if (item.configType !== configType) return false;
        const matchesKeyword = !keyword || [item.name, item.code].some((value) => value?.toLowerCase().includes(keyword));
        const matchesAgreementType = !query.agreementType || item.agreementType === query.agreementType;
        return matchesKeyword && matchesAgreementType;
    });
});
const agreementContentTypeText = (type?: AgreementConfigItem['contentType']) => {
    if (!type) return '-';
    return { text: '文字', link: '链接', attachment: '附件' }[type];
};
const searchAgreements = () => {
    Object.assign(documentQueries[documentTab.value], documentFilters[documentTab.value]);
};
const resetAgreementFilters = () => {
    Object.assign(documentFilters[documentTab.value], createDocumentFilter());
    searchAgreements();
};
const openAgreementDialog = async (item?: AgreementConfigItem) => {
    if (loading.value || loadFailed.value || documentSaving.value || documentLoading.value) return;
    agreementUploadSequence += 1;
    agreementUploading.value = false;
    const configType = item?.configType ?? documentTab.value;
    editingAgreementIndex.value = item ? form.agreements.indexOf(item) : -1;
    Object.assign(agreementForm, createEmptyAgreement(configType), item);
    ensureAgreementLinks();
    agreementDialogVisible.value = true;
    if (form.productId != null && item?.apiData?.docId != null) {
        documentLoading.value = true;
        try {
            const detail = await getProductDocument(item.apiData.docId);
            if (agreementDialogVisible.value) {
                // 详情接口未返回 linkList 时，沿用列表中的本地链接，避免多条链接丢失。
                const links = detail.apiData?.linkList?.length ? detail.links : item.links?.length ? item.links : detail.links;
                Object.assign(agreementForm, detail, { configType, links });
                ensureAgreementLinks();
            }
        } catch {
            agreementDialogVisible.value = false;
        } finally {
            documentLoading.value = false;
        }
    }
};
const formatCurrentTime = () => {
    const date = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};
const hasEditorContent = (content = '', allowImageOnly = false) => {
    const template = document.createElement('template');
    template.innerHTML = content;
    return (
        Boolean(template.content.textContent?.trim()) ||
        (allowImageOnly && Array.from(template.content.querySelectorAll('img[src]')).some((image) => Boolean(image.getAttribute('src')?.trim())))
    );
};
const isHttpLink = (value: string) => {
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};
const validateAgreementLinks = () => {
    if (!agreementForm.links.length) return '请至少添加一个链接';
    const filledLinks = agreementForm.links
        .map((link, index) => ({ index, linkName: link.linkName.trim(), linkUrl: link.linkUrl.trim() }))
        .filter((link) => link.linkName || link.linkUrl);
    if (!filledLinks.length) return '请填写链接名称和链接地址';
    for (const link of filledLinks) {
        if (!link.linkName) return `请填写第 ${link.index + 1} 个链接的名称`;
        if (!link.linkUrl) return `请填写第 ${link.index + 1} 个链接的地址`;
        if (!isHttpLink(link.linkUrl)) return `第 ${link.index + 1} 个链接地址需以 http:// 或 https:// 开头`;
    }
    return '';
};
const addAgreementLink = () => agreementForm.links.push({ linkName: '', linkUrl: '' });
const removeAgreementLink = (index: number) => agreementForm.links.splice(index, 1);
const saveAgreementConfig = async () => {
    if (loading.value || loadFailed.value || documentSaving.value || documentLoading.value || agreementUploading.value) return;
    if (!agreementForm.name.trim() || !agreementForm.agreementType) {
        proxy?.$modal.msgWarning(isProductFileForm.value ? '请完整填写文件名称和文件类型' : '请完整填写协议类型和协议标题');
        return;
    }
    const contentType = agreementForm.contentType || 'text';
    if (contentType === 'text' && !hasEditorContent(agreementForm.content, isProductFileForm.value)) {
        proxy?.$modal.msgWarning(isProductFileForm.value ? '请填写文件内容' : '请填写协议内容');
        return;
    }
    if (contentType === 'link') {
        const linkMessage = validateAgreementLinks();
        if (linkMessage) {
            proxy?.$modal.msgWarning(linkMessage);
            return;
        }
        agreementForm.links = agreementForm.links
            .map((link) => ({ linkName: link.linkName.trim(), linkUrl: link.linkUrl.trim() }))
            .filter((link) => link.linkName || link.linkUrl);
    }
    if (contentType === 'attachment' && !agreementForm.filePath) {
        proxy?.$modal.msgWarning('请上传附件');
        return;
    }
    const documentName = isProductFileForm.value ? '产品文件' : '协议';
    const item: AgreementConfigItem = JSON.parse(JSON.stringify({ ...agreementForm, updatedAt: formatCurrentTime() }));
    documentSaving.value = true;
    let submitted = false;
    try {
        if (form.productId != null) {
            const doc = toProductRequest({ ...form, agreements: [item] }).docList![0];
            // 新增不能沿用上一次编辑的文件标识，否则会误发 PUT 覆盖旧文件。
            if (editingAgreementIndex.value < 0) delete doc.docId;
            await saveProductDocument(doc);
            submitted = true;
            agreementDialogVisible.value = false;
            const previousAgreements = form.agreements;
            const previousDocIds = new Set(previousAgreements.map((agreement) => String(agreement.apiData?.docId ?? '')).filter(Boolean));
            const savedDocId = String(item.apiData?.docId ?? '');
            const isNewDocument = editingAgreementIndex.value < 0;
            const documents = await listProductDocuments(form.productId, item.configType === 'productFile' ? '3' : '2');
            const reloaded = documents.map((document) => {
                const docId = String(document.apiData?.docId ?? '');
                const local = previousAgreements.find((agreement) => docId !== '' && String(agreement.apiData?.docId ?? '') === docId);
                const isSavedDocument = isNewDocument
                    ? docId !== '' && !previousDocIds.has(docId) && document.name === item.name && document.configType === item.configType
                    : docId !== '' && docId === savedDocId;
                // 列表接口可能不返回 linkList，合并本地链接，避免多条链接被 contentUrl 单条覆盖。
                const links = isSavedDocument && item.links.length ? item.links : local?.links?.length ? local.links : document.links;
                return { ...document, links };
            });
            form.agreements = [...previousAgreements.filter((agreement) => agreement.configType !== item.configType), ...reloaded];
        } else if (editingAgreementIndex.value >= 0) form.agreements.splice(editingAgreementIndex.value, 1, item);
        else form.agreements.unshift({ ...item, id: Date.now() });
        agreementDialogVisible.value = false;
        proxy?.$modal.msgSuccess(form.productId == null ? '已加入配置，请保存产品以提交' : `${documentName}保存成功`);
    } catch {
        if (submitted) {
            loadError.value = '产品配置加载失败，请刷新后重试';
            proxy?.$modal.msgWarning(`${documentName}已保存，但列表刷新失败，请刷新后继续编辑`);
        }
    } finally {
        documentSaving.value = false;
    }
};
const deleteAgreement = async (item: AgreementConfigItem) => {
    if (loading.value || loadFailed.value || documentSaving.value) return;
    try {
        await proxy?.$modal.confirm(`确认删除“${item.name}”吗？`);
        documentSaving.value = true;
        if (form.productId != null && item.apiData?.docId != null) await deleteProductDocument(item.apiData.docId);
        const index = form.agreements.indexOf(item);
        if (index >= 0) form.agreements.splice(index, 1);
        proxy?.$modal.msgSuccess(form.productId == null ? '已从当前配置移除' : '删除成功');
    } catch {
        /* 用户取消或接口失败时保留现有列表。 */
    } finally {
        documentSaving.value = false;
    }
};
const handleAgreementFileChange = async (uploadFile: UploadFile) => {
    const file = uploadFile.raw;
    if (!file) return;
    if (!/\.(pdf|doc|docx|jpg|jpeg|png)$/i.test(file.name)) {
        proxy?.$modal.msgWarning('请上传 PDF、Word 或图片附件');
        return;
    }
    if (file.size > 20 * 1024 * 1024) {
        proxy?.$modal.msgWarning('单个附件不能超过 20MB');
        return;
    }
    const sequence = ++agreementUploadSequence;
    agreementUploading.value = true;
    try {
        const url = await uploadProductFile(file);
        if (sequence !== agreementUploadSequence || !agreementDialogVisible.value) return;
        agreementForm.filePath = url;
        agreementForm.fileName = file.name;
    } catch {
        // 请求拦截器负责显示上传错误。
    } finally {
        if (sequence === agreementUploadSequence) agreementUploading.value = false;
    }
};
const testAgreementLink = (linkUrl: string) => {
    if (!isHttpLink(linkUrl?.trim())) {
        proxy?.$modal.msgWarning('请输入有效的 http:// 或 https:// 链接');
        return;
    }
    proxy?.$modal.msgSuccess('链接格式有效');
};
const selectProduct = (index: number) => {
    productIndex.value = index;
    planIndex.value = 0;
};
const addProduct = (name = `新产品${form.products.length + 1}`) => {
    if (hasOrders.value) return;
    form.products.push({ name, type: '', companyId: undefined, required: false, plans: [] });
    selectProduct(form.products.length - 1);
};
const removeProduct = (index: number) => {
    if (hasOrders.value) return;
    form.products.splice(index, 1);
    productIndex.value = Math.max(0, Math.min(productIndex.value, form.products.length - 1));
    planIndex.value = 0;
};
const addPlan = () => {
    if (hasOrders.value || !currentProduct.value) return;
    currentProduct.value.plans.push({ name: `方案${currentProduct.value.plans.length + 1}`, premium: 0, description: '', protections: [] });
    planIndex.value = currentProduct.value.plans.length - 1;
};
const removePlan = (index: number) => {
    if (hasOrders.value || !currentProduct.value) return;
    currentProduct.value.plans.splice(index, 1);
    planIndex.value = Math.max(0, Math.min(planIndex.value, currentProduct.value.plans.length - 1));
};
const syncForceReadSort = () => {
    form.forceRead.forEach((item, index) => {
        item.sort = index + 1;
    });
};
const syncForceReadRule = () => {
    form.forceRead.forEach((item) => {
        if (item.important) return;
        item.requireScroll = form.forceReadRule.requireScroll;
        item.requireDuration = form.forceReadRule.requireDuration;
        item.seconds = form.forceReadRule.requireDuration ? form.forceReadRule.seconds : 0;
    });
};
const moveForceRead = (index: number, offset: number) => {
    const targetIndex = index + offset;
    if (form.forceRead[index]?.important || targetIndex < 0 || targetIndex >= form.forceRead.length || form.forceRead[targetIndex]?.important) return;
    const [item] = form.forceRead.splice(index, 1);
    form.forceRead.splice(targetIndex, 0, item);
    syncForceReadSort();
};
const removeForceRead = (index: number) => {
    if (form.forceRead[index]?.important) return;
    form.forceRead.splice(index, 1);
    syncForceReadSort();
};
const addForceRead = () => {
    form.forceRead.push({
        title: '',
        content: '',
        seconds: form.forceReadRule.requireDuration ? form.forceReadRule.seconds : 0,
        enabled: true,
        requireScroll: form.forceReadRule.requireScroll,
        requireDuration: form.forceReadRule.requireDuration,
        sort: form.forceRead.length + 1,
        important: false
    });
};
const createImportantForceRead = (): ForceReadItem => ({
    title: '重要提示',
    content: '',
    seconds: 0,
    enabled: true,
    requireScroll: false,
    requireDuration: false,
    sort: 1,
    important: true
});
const forceReadStatusText = (item: ForceReadItem) => {
    if (item.important) return item.enabled ? '展示' : '隐藏';
    return item.enabled ? '启用' : '停用';
};
const validateFieldsConfig = () => {
    if (!form.fieldGroups.length) return '请至少添加一个字段分类';
    const invalidGroup = form.fieldGroups.findIndex((group) => !group.name.trim() || !group.fields.length);
    if (invalidGroup >= 0) return `请完善第 ${invalidGroup + 1} 个字段分类的名称并至少添加一个字段`;
    for (let groupIndex = 0; groupIndex < form.fieldGroups.length; groupIndex += 1) {
        const group = form.fieldGroups[groupIndex];
        const invalidField = group.fields.findIndex((field) => !field.name.trim() || !field.type || !field.placeholder.trim());
        if (invalidField >= 0) return `请完善“${group.name}”中的第 ${invalidField + 1} 个字段`;
        const invalidOptions = group.fields.findIndex(
            (field) => /单选|多选|下拉/.test(dictionaries.fieldTypes.find((item) => item.value === field.type)?.label || '') && !field.options?.length
        );
        if (invalidOptions >= 0) return `请为“${group.fields[invalidOptions].name}”配置选项值`;
    }
    return '';
};
const validateBasicConfig = () => {
    if (!form.name.trim() || !form.code.trim() || !form.businessUnit || form.businessDeptId == null) return '请完整填写产品名称、产品编码和业务归属';
    // 已有订单的产品名称不可编辑，历史数据可能超过长度限制，此时不再拦截保存。
    if (!hasOrders.value && form.name.trim().length > PRODUCT_NAME_MAX_LENGTH) return `产品名称不能超过${PRODUCT_NAME_MAX_LENGTH}个字符`;
    return '';
};
const validatePlanConfig = () => {
    if (!form.products.length) return '请至少添加一个产品';
    const invalidProductIndex = form.products.findIndex((product) => !product.name.trim() || !product.type || !product.companyId);
    if (invalidProductIndex >= 0) {
        selectProduct(invalidProductIndex);
        return `请完整填写第 ${invalidProductIndex + 1} 个产品的信息`;
    }
    const emptyPlanProductIndex = form.products.findIndex((product) => !product.plans.length);
    if (emptyPlanProductIndex >= 0) {
        selectProduct(emptyPlanProductIndex);
        return `请为第 ${emptyPlanProductIndex + 1} 个产品至少添加一个方案`;
    }
    for (let productOffset = 0; productOffset < form.products.length; productOffset += 1) {
        const invalidPlanIndex = form.products[productOffset].plans.findIndex((plan) => !plan.name.trim());
        if (invalidPlanIndex >= 0) {
            selectProduct(productOffset);
            planIndex.value = invalidPlanIndex;
            return `请填写第 ${productOffset + 1} 个产品的方案名称`;
        }
    }
    return '';
};
const validateIntroConfig = () => {
    if (!hasEditorContent(form.introduction)) return '请填写顶部介绍内容';
    if (form.introductionMediaType === 'video' && !form.introductionVideoUrl) return '请上传宣传视频';
    if (form.introductionMediaType === 'carousel' && !form.introductionCarouselImages.length) return '请至少添加一张轮播图片';
    return '';
};
const validateReadConfig = () => {
    const invalidIndex = form.forceRead.findIndex((item) => item.enabled && (!item.title.trim() || !hasEditorContent(item.content)));
    return invalidIndex >= 0 ? `请完善第 ${invalidIndex + 1} 项阅读内容的标题和正文` : '';
};
const validatePlanValues = () => {
    const invalidPeriod = findInvalidCoveragePeriod(form.products);
    if (invalidPeriod >= 0) {
        selectProduct(invalidPeriod);
        return '请选择有效的保障起止日期，结束日期不能早于开始日期';
    }
    const invalidAmount = findInvalidProtectionAmount(form.products);
    if (invalidAmount) {
        selectProduct(invalidAmount.productIndex);
        planIndex.value = invalidAmount.planIndex;
        return invalidAmount.message;
    }
    return '';
};
const validateBeforeSave = (draft: boolean) => {
    const validators: [ProductConfigTab, () => string][] = [['basic', validateBasicConfig]];
    if (!draft && !hasOrders.value) validators.push(['plan', validatePlanConfig]);
    validators.push(['plan', validatePlanValues]);
    if (!draft) {
        validators.push(['intro', validateIntroConfig]);
        if (!hasOrders.value) validators.push(['fields', validateFieldsConfig]);
        validators.push(['read', validateReadConfig]);
    }
    for (const [tab, validate] of validators) {
        const message = validate();
        if (message) {
            activeTab.value = tab;
            proxy?.$modal.msgWarning(message);
            return false;
        }
    }
    return true;
};
const save = async (draft: boolean) => {
    if (saving.value || saveDisabled.value) return;
    if (!validateBeforeSave(draft)) return;
    const isNew = form.productId == null;
    const savesPlans = draft || isNew || activeTab.value === 'plan';
    saving.value = true;
    // 两个文档页签共用同一个保存接口，提交完整文档列表。
    const section = draft || isNew ? 'all' : activeTab.value === 'productFile' ? 'agreement' : activeTab.value;
    const saveRoute = router.currentRoute.value;
    let submitted = false;
    try {
        const productId = await saveProductConfig(form, section);
        if (router.currentRoute.value !== saveRoute) return;
        form.productId = productId;
        submitted = true;
        // 回读后端生成的子配置主键，避免下一次保存重复新增方案或字段。
        const saved = await getProductConfig(productId, section);
        if (router.currentRoute.value !== saveRoute) return;
        // 后端可能替换方案组主键，回读校验按旧主键找不到时需回退到相同位置匹配。
        const unconfirmedCoverage = savesPlans && findUnconfirmedCoverageGroup(form.products, saved.products, isNew) >= 0;
        form.apiData = { ...form.apiData, ...saved.apiData };
        if (draft || isNew) Object.assign(form, saved);
        else if (section === 'basic') form.logoUrl = saved.logoUrl;
        else if (section === 'plan') form.products = saved.products;
        else if (section === 'fields') form.fieldGroups = saved.fieldGroups;
        else if (section === 'read') {
            form.forceRead = saved.forceRead;
            form.forceReadRule = saved.forceReadRule;
        } else if (section === 'agreement') form.agreements = saved.agreements;
        if (unconfirmedCoverage) proxy?.$modal.msgWarning('配置已提交，保障期未能回读确认');
        else proxy?.$modal.msgSuccess(draft ? '临时保存成功' : '配置保存成功');
        if (isNew) await router.replace({ name: 'ProductConfig', params: { id: String(productId) }, query: { tab: activeTab.value } });
    } catch (error) {
        if (router.currentRoute.value !== saveRoute) return;
        if (submitted) {
            loadError.value = '配置已保存，但回读失败，请刷新后再编辑';
            if (isNew) await router.replace({ name: 'ProductConfig', params: { id: String(form.productId) }, query: { tab: activeTab.value } });
        } else if (error instanceof Error && !hasRequestErrorNotification(error)) {
            if (error.message.includes('未返回产品ID')) loadError.value = '保存状态暂未确认，请刷新后再编辑';
            proxy?.$modal.msgError(error.message);
        }
    } finally {
        saving.value = false;
    }
};

const resetConfigurationState = () => {
    Object.assign(form, createProductConfig(), { productId: undefined, apiData: undefined, businessDeptId: undefined });
    form.forceRead.push(createImportantForceRead());
    productIndex.value = 0;
    planIndex.value = 0;
    activeTab.value = 'basic';
    loadError.value = '';
    agreementDialogVisible.value = false;
    agreementUploadSequence += 1;
    agreementUploading.value = false;
    documentSaving.value = false;
    documentLoading.value = false;
    mediaUploading.value = false;
    thumbnailUpload.value = undefined;
    saving.value = false;
};
const cancelConfiguration = () => {
    resetConfigurationState();
    const productList = router.getRoutes().find((record) => record.meta.productList);
    proxy?.$tab.closeOpenPage({ path: productList?.path ?? '/', replace: true });
};
const loadConfiguration = async () => {
    const configurationRoute = router.currentRoute.value;
    const sourceId = route.query.copy ? String(route.query.copy) : route.params.id ? String(route.params.id) : undefined;
    loading.value = true;
    companyLoading.value = true;
    try {
        const [configResult, companyResult, departmentResult, dictionaryResult] = await Promise.allSettled([
            getProductConfig(sourceId),
            listEnabledInsuranceCompanies(),
            listBusinessDepartmentTree(),
            getProductDictionaries()
        ]);
        if (router.currentRoute.value !== configurationRoute) return;
        if (companyResult.status === 'fulfilled') companyOptions.value = companyResult.value;
        if (departmentResult.status === 'fulfilled') departmentTree.value = departmentResult.value;
        if (dictionaryResult.status === 'fulfilled') Object.assign(dictionaries, dictionaryResult.value);
        if (configResult.status === 'rejected') {
            loadError.value = '产品配置加载失败，请刷新后重试';
            if (configResult.reason instanceof Error) proxy?.$modal.msgError(configResult.reason.message);
            return;
        }
        Object.assign(form, configResult.value);
        if (!sourceId) {
            addProduct('新产品');
            form.fieldGroups.push(createFieldGroup(1, dictionaries));
        }
        form.products.forEach((product) => {
            if (product.companyId != null && !companyOptions.value.some((company) => company.companyId === product.companyId)) {
                companyOptions.value.push({
                    companyId: product.companyId,
                    companyName: product.companyName || String(product.companyId),
                    logo: '',
                    website: '',
                    remark: '',
                    status: '1'
                });
            }
        });
        form.introductionMediaType = form.introductionMediaType === 'carousel' ? 'carousel' : 'video';
        form.introductionVideoUrl ||= '';
        form.introductionVideoName ||= '';
        form.introductionVideoAutoplay ??= true;
        form.introductionVideoMuted ??= true;
        form.introductionCarouselImages ||= [];
        form.introductionCarouselInterval = Math.min(10, Math.max(2, form.introductionCarouselInterval || 3));
        form.agreements = form.agreements.map((item, index) => {
            const configType = item.configType || 'productFile';
            const contentType = item.contentType || (item.url ? 'link' : 'attachment');
            const links = (item.links?.length ? item.links : item.url ? [{ linkName: item.name || '', linkUrl: item.url }] : []).map((link) => ({
                linkName: link.linkName || '',
                linkUrl: link.linkUrl || ''
            }));
            return {
                ...item,
                id: item.id ?? index + 1,
                configType,
                name: item.name || '',
                agreementType: item.agreementType || '',
                contentType,
                content: item.content || '',
                links,
                fileName: item.fileName || '',
                enabled: item.enabled ?? true,
                sort: item.sort ?? (configType === 'productFile' ? index + 1 : undefined),
                updatedAt: item.updatedAt || ''
            };
        });
        if (!sourceId && !form.forceRead.length) form.forceRead.push(createImportantForceRead());
        if (!form.forceReadRule) {
            const legacyRule = form.forceRead.find((item) => !item.important);
            form.forceReadRule = {
                requireScroll: legacyRule?.requireScroll ?? legacyRule?.readMode !== 'duration',
                requireDuration: legacyRule?.requireDuration ?? legacyRule?.readMode === 'duration',
                seconds: legacyRule?.seconds || 10
            };
        }
        form.forceRead.forEach((item, index) => {
            item.important = item.important === true;
            item.sort ||= index + 1;
            if (item.important) {
                item.requireScroll = false;
                item.requireDuration = false;
                return;
            }
            if (typeof item.requireScroll !== 'boolean' && typeof item.requireDuration !== 'boolean') {
                item.requireScroll = item.readMode !== 'duration';
                item.requireDuration = item.readMode === 'duration';
            }
            item.requireScroll ??= true;
            item.requireDuration ??= false;
            if (!item.requireScroll && !item.requireDuration) item.requireScroll = true;
        });
        if (!form.forceReadRule.requireScroll && !form.forceReadRule.requireDuration) form.forceReadRule.requireScroll = true;
        if (form.forceReadRule.seconds < 1) form.forceReadRule.seconds = 10;
        if (isCopy.value) {
            form.productId = undefined;
            form.hasOrders = false;
            form.code = '';
            form.businessUnit = '';
            form.businessDeptId = undefined;
            form.status = '1';
        }
    } finally {
        loading.value = false;
        companyLoading.value = false;
    }
};

onMounted(loadConfiguration);
</script>

<style scoped lang="scss">
.config-page {
    min-height: calc(100vh - 84px);
    padding: 16px 20px 28px;
    background: #f3f5f8;
}
.config-shell {
    max-width: 1180px;
    margin: 0 auto;
    background: #fff;
}
.config-header {
    padding: 22px 30px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    border-bottom: 1px solid #ebeef5;
}
.config-title {
    font-size: 18px;
    font-weight: 600;
    color: #222;
}
.config-title .el-tag {
    margin-left: 8px;
}
.config-subtitle {
    margin-top: 7px;
    color: #9a9a9a;
    font-size: 13px;
}
.config-nav {
    height: 56px;
    padding-left: 20px;
    display: flex;
    align-items: flex-end;
    overflow-x: auto;
    background: #fafafa;
    border-bottom: 1px solid #e8ebf0;
}
.config-nav button {
    height: 46px;
    padding: 0 28px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: #606266;
    cursor: pointer;
    font-weight: 500;
    white-space: nowrap;
}
.config-nav button.active {
    color: #28aef0;
    border-bottom-color: #28aef0;
    background: #fff;
}
.config-body {
    padding: 24px 30px 10px;
}
.plan-content,
.normal-section {
    min-height: 650px;
}
.order-lock-tip {
    margin-bottom: 18px;
}
.section-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 18px;
}
.blue-title {
    color: #268fcc;
}
.basic-card,
.scheme-card {
    padding: 20px 22px 8px;
    border: 1px solid #8fd6f7;
    border-radius: 8px;
    background: #edf9ff;
}
.basic-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 34px;
}
.basic-grid :deep(.el-form-item:nth-child(3)) {
    grid-column: 1/2;
}
.basic-grid :deep(.el-select),
.product-info-grid :deep(.el-select) {
    width: 100%;
}
.product-thumbnail,
.product-thumbnail-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
}
.product-thumbnail img {
    width: 104px;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-radius: 6px;
}
.product-thumbnail small {
    display: block;
    color: var(--el-text-color-secondary);
    line-height: 1.5;
}
.block-title {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 24px 0 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid #e5f3fa;
    color: #208ac5;
}
.block-title span,
.table-title span {
    font-size: 12px;
    color: #aaa;
}
.horizontal-tabs {
    display: flex;
    align-items: center;
    min-height: 48px;
    padding: 0 14px;
    background: #fafafa;
    border-bottom: 1px solid #dfeaf0;
}
.horizontal-tabs button {
    height: 48px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    border: 0;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: #555;
    cursor: pointer;
}
.horizontal-tabs button.active {
    color: #159fe6;
    border-bottom-color: #29b5f4;
    font-weight: 600;
}
.number-dot {
    width: 22px;
    height: 22px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #b9e5f9;
    color: #168fc8;
    font-size: 12px;
}
.horizontal-tabs button.active .number-dot {
    background: #2bb5f3;
    color: #fff;
}
.horizontal-tabs .add-tab {
    color: #20a8e9;
}
.horizontal-tabs .dashed {
    height: 36px;
    margin-left: 8px;
    border: 1px dashed #25aff0;
}
.product-tabs {
    margin-top: 20px;
}
.product-info-grid {
    display: grid;
    grid-template-columns: 1.2fr 1.1fr 1.2fr 0.7fr;
    gap: 0 30px;
}
.coverage-period-field {
    grid-column: 1 / -1;
}
.coverage-period-field :deep(.el-date-editor) {
    flex: 0 1 320px;
    min-width: 0;
    max-width: 100%;
}
.scheme-tabs {
    margin: 2px 0 18px;
    padding-left: 0;
    background: transparent;
    border: 0;
}
.scheme-tabs button {
    height: 40px;
    background: #fafafa;
}
.scheme-tabs button.active {
    background: #25b1ef;
    color: #fff;
}
.scheme-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 20px;
    margin-bottom: 22px;
}
.scheme-card label {
    font-size: 13px;
}
.scheme-card .el-input {
    width: 180px;
}
.scheme-card .premium-input {
    width: 140px;
}
.unit {
    color: #909399;
}
.table-title,
.section-head,
.group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
}
.table-title {
    margin: 6px 0 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid #e7f2f7;
    color: #218dc8;
}
.table-title b {
    margin-right: 12px;
}
.detail-title {
    margin-top: 24px;
}
.normal-section {
    max-width: 1120px;
}
.intro-section {
    max-width: none;
}
.tip {
    margin: -10px 0 18px;
    color: #909399;
}
.tip.blue {
    margin: 0 0 20px;
    padding: 12px 16px;
    background: #ecf5ff;
    color: #409eff;
    border-radius: 3px;
}
.read-tip {
    margin-bottom: 18px;
}
.read-rule-card {
    margin-bottom: 18px;
    padding: 18px 20px;
    border: 1px solid #a9dcf4;
    border-radius: 8px;
    background: #f2faff;
}
.read-rule-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
}
.read-rule-heading h3 {
    margin: 0 0 6px;
    color: #238ec6;
    font-size: 15px;
}
.read-rule-heading p,
.read-rule-summary {
    margin: 0;
    color: #7b8793;
    font-size: 13px;
    line-height: 1.6;
}
.global-read-mode {
    margin-top: 16px;
    padding: 14px 16px;
    border-radius: 6px;
    background: #fff;
}
.read-rule-summary {
    margin-top: 10px;
    color: #409eff;
}
.read-card {
    margin-bottom: 16px;
    overflow: hidden;
    border-color: #e4e9f0;
    border-radius: 8px;
}
.read-card :deep(.el-card__header) {
    padding: 0;
    background: #f7f9fc;
    border-bottom-color: #edf0f4;
}
.read-card :deep(.el-card__body) {
    padding: 20px 22px 6px;
}
.read-card.is-important {
    border-color: #f2dada;
}
.read-card.is-important :deep(.el-card__header) {
    background: #fff6f6;
}
.read-card-header,
.read-card-name,
.read-card-actions,
.read-mode-header,
.read-switch,
.duration-option {
    display: flex;
    align-items: center;
}
.read-card-header {
    min-height: 50px;
    padding: 0 18px;
    justify-content: space-between;
    gap: 16px;
}
.read-card-name {
    min-width: 0;
    gap: 10px;
    color: #258dcc;
}
.read-card-name b {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.is-important .read-card-name {
    color: #df5757;
}
.read-index {
    width: 26px;
    height: 26px;
    flex: 0 0 26px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #59b9e7;
    color: #fff;
    font-size: 13px;
}
.is-important .read-index {
    background: #e86464;
}
.read-card-actions {
    flex: 0 0 auto;
    gap: 2px;
}
.read-mode-header {
    flex: 0 0 auto;
    gap: 8px;
    color: #606266;
    font-size: 13px;
}
.read-mode-label {
    color: #909399;
}
.read-card-actions .el-button + .el-button {
    margin-left: 4px;
}
.read-content-item :deep(.el-form-item__content) {
    width: 100%;
    display: block;
}
.read-settings-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0 24px;
}
.read-mode-group {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 22px;
}
.read-mode-group .el-checkbox {
    margin-right: 0;
}
.read-mode-static {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #606266;
}
.read-mode-dot {
    width: 14px;
    height: 14px;
    display: inline-block;
    border: 4px solid #e86464;
    border-radius: 50%;
}
.duration-option {
    gap: 8px;
}
.duration-option .el-input-number {
    width: 86px;
}
.read-sort-item :deep(.el-input-number) {
    width: 100%;
}
.read-switch {
    gap: 8px;
    color: #606266;
}
.add-read-card {
    width: 100%;
    min-height: 108px;
    margin-bottom: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border: 1px dashed #9ed9f5;
    border-radius: 8px;
    background: #fbfdff;
    color: #36a9df;
    cursor: pointer;
}
.add-read-card:hover {
    border-color: #36a9df;
    background: #f4fbff;
}
.add-read-icon {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #e5f5fd;
    font-size: 20px;
}
.add-read-card small {
    color: #a7adb4;
}
.agreement-heading {
    margin-bottom: 18px;
}
.agreement-heading .section-title {
    font-size: 18px;
}
.agreement-toolbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 170px auto auto;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
    padding: 16px;
    border: 1px solid #e7edf3;
    border-radius: 8px;
    background: #f8fafc;
}
.agreement-toolbar :deep(.el-select) {
    width: 100%;
}
.agreement-query-actions {
    display: flex;
    align-items: center;
}
.agreement-add-button {
    justify-self: end;
}
.agreement-table-wrap {
    width: 100%;
    overflow-x: auto;
    border-radius: 8px;
}
.agreement-table-wrap :deep(.el-table__header th) {
    height: 46px;
    background: #f6f8fb;
    color: #4d5967;
}
.agreement-status,
.agreement-switch {
    display: inline-flex;
    align-items: center;
    gap: 7px;
}
.agreement-status {
    color: #2f9b67;
}
.agreement-status.disabled {
    color: #909399;
}
.agreement-status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
}
.agreement-dialog-body {
    min-width: 0;
}
.agreement-form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 18px;
}
.agreement-form :deep(.el-select),
.agreement-form :deep(.el-input-number) {
    width: 100%;
}
.content-type-options {
    display: grid;
    grid-template-columns: repeat(3, minmax(96px, 1fr));
}
.content-type-options :deep(.el-radio-button__inner) {
    width: 100%;
}
.agreement-editor-item :deep(.el-form-item__content) {
    width: 100%;
    display: block;
}
.agreement-link-editor {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
}
.agreement-link-row {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 220px) minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 10px;
    padding: 12px;
    border: 1px solid #e3eaf3;
    border-radius: 8px;
    background: #fafcfe;
}
.agreement-link-row :deep(.el-button + .el-button) {
    margin-left: 0;
}
.agreement-link-empty {
    color: #909399;
    font-size: 13px;
}
.agreement-link-add {
    align-self: flex-start;
}
.agreement-upload,
.agreement-upload :deep(.el-upload),
.agreement-upload :deep(.el-upload-dragger) {
    width: 100%;
}
.agreement-upload :deep(.el-upload-dragger) {
    min-height: 150px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    border-color: #cbd7e2;
    background: #fafcfe;
}
.upload-symbol {
    width: 42px;
    height: 42px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #e7f6fd;
    color: #249fd8;
    font-size: 24px;
}
.upload-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
}
.upload-copy small,
.field-tip {
    color: #9aa3ad;
    font-size: 12px;
}
.agreement-meta-grid .agreement-remark-item {
    grid-column: 1 / -1;
}
.agreement-switch {
    min-height: 32px;
    color: #606266;
}
.formal-agreement-grid {
    align-items: start;
}
.field-tip {
    display: block;
    margin-top: 6px;
    line-height: 1.4;
}
.config-footer {
    padding: 18px 30px;
    display: flex;
    justify-content: flex-end;
    border-top: 1px solid #ebeef5;
    background: #fff;
}
@media (max-width: 767px) {
    .config-page {
        padding: 10px;
    }
    .config-nav {
        padding-left: 0;
    }
    .config-nav button {
        padding: 0 13px;
    }
    .config-body {
        padding: 18px 16px;
    }
    .basic-grid,
    .product-info-grid {
        grid-template-columns: 1fr;
    }
    .basic-grid :deep(.el-form-item:nth-child(3)) {
        grid-column: auto;
    }
    .scheme-card {
        align-items: flex-start;
        flex-wrap: wrap;
    }
    .read-card-header {
        align-items: flex-start;
        flex-direction: column;
        padding: 12px 14px;
    }
    .read-card-actions {
        width: 100%;
        justify-content: flex-end;
    }
    .read-mode-header {
        width: 100%;
        justify-content: flex-end;
    }
    .read-card :deep(.el-card__body) {
        padding: 16px 14px 2px;
    }
    .read-settings-grid {
        grid-template-columns: 1fr;
    }
    .read-rule-heading {
        align-items: flex-start;
        flex-direction: column;
    }
    .global-read-mode {
        align-items: flex-start;
        flex-direction: column;
    }
    .agreement-toolbar {
        grid-template-columns: 1fr;
    }
    .agreement-query-actions,
    .agreement-add-button {
        width: 100%;
    }
    .agreement-query-actions .el-button,
    .agreement-add-button {
        flex: 1;
    }
    .agreement-form-grid {
        grid-template-columns: 1fr;
    }
    .agreement-meta-grid .agreement-remark-item {
        grid-column: auto;
    }
    .agreement-link-row {
        grid-template-columns: 1fr;
    }
    .content-type-options {
        width: 100%;
    }
}
</style>
