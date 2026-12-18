import type { FieldGroup, InsuredField, ProductDictionaries } from './types';

export const createFieldConfigId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const createInsuredField = (sort: number, { fieldTypes, formatRules }: ProductDictionaries): InsuredField => ({
  id: createFieldConfigId(),
  name: '',
  type: fieldTypes.find((item) => item.label === '文本')?.value || fieldTypes[0]?.value || '',
  placeholder: '',
  required: false,
  sort,
  options: [],
  formatRule: formatRules.find((item) => item.label === '无')?.value || '',
  businessRules: []
});

export const createFieldGroup = (index: number, dictionaries: ProductDictionaries): FieldGroup => ({
  id: createFieldConfigId(),
  name: `新分类${index}`,
  fields: [createInsuredField(1, dictionaries)]
});
