import type { DeptVO } from '@/api/system/dept/types';
import { handleTree } from '@/utils/ruoyi';

export interface BusinessDepartmentOption {
  deptId: string;
  deptName: string;
  disabled: boolean;
  children: BusinessDepartmentOption[];
}

export const toBusinessDepartmentTree = (departments: DeptVO[]): BusinessDepartmentOption[] => {
  const rows = new Map<string, BusinessDepartmentOption & { parentId?: string }>();
  const collect = (items: DeptVO[], parentId?: string) => {
    for (const dept of items) {
      const deptId = String(dept.deptId);
      const parent = parentId ?? (dept.parentId == null ? undefined : String(dept.parentId));
      rows.set(deptId, {
        deptId,
        deptName: dept.deptName,
        parentId: parent === deptId ? undefined : parent,
        disabled: String(dept.status) !== '0',
        children: []
      });
      collect(dept.children ?? [], deptId);
    }
  };
  collect(departments);

  const keepSelectableBranches = (items: BusinessDepartmentOption[]): BusinessDepartmentOption[] =>
    items.filter((dept) => {
      dept.children = keepSelectableBranches(dept.children);
      return !dept.disabled || dept.children.length > 0;
    });

  return keepSelectableBranches(handleTree<BusinessDepartmentOption>([...rows.values()], 'deptId'));
};

export const findBusinessDepartment = (departments: BusinessDepartmentOption[], deptId: string): BusinessDepartmentOption | undefined => {
  for (const dept of departments) {
    if (dept.deptId === deptId) return dept;
    const child = findBusinessDepartment(dept.children, deptId);
    if (child) return child;
  }
};
