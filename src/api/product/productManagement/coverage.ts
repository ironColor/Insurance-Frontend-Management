import type { ProductItem } from './types';

/**
 * 找出回读后保障期仍未确认的产品组。
 * 保存方案时后端可能重新生成方案组主键，按旧主键找不到时应回退到同位置，
 * 避免把主键替换误判为保障期未保存。
 */
export const findUnconfirmedCoverageGroup = (submitted: ProductItem[], saved: ProductItem[], isNew: boolean): number =>
  submitted.findIndex((group, index) => {
    if (group.guaranteeTimeBegin === undefined && group.guaranteeTimeEnd === undefined) return false;
    const id = isNew ? undefined : group.apiData?.groupId;
    const actual = (id == null ? undefined : saved.find((item) => String(item.apiData?.groupId) === String(id))) ?? saved[index];
    return (
      (actual?.guaranteeTimeBegin || '') !== (group.guaranteeTimeBegin || '') || (actual?.guaranteeTimeEnd || '') !== (group.guaranteeTimeEnd || '')
    );
  });
