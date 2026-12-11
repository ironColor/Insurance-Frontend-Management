import type { ProductItem } from './types';

/** 保障金额允许带单位的展示文本，但不能为空或填写零金额。 */
export const isValidProtectionAmount = (amount: string | null | undefined): boolean => {
  const text = String(amount ?? '').trim();
  if (!text) return false;
  const numericText = text.replace(/[\s,，]/g, '').replace(/(?:[千万元亿]+元?|元)$/, '');
  return numericText !== '' && Number(numericText) !== 0;
};

export const findInvalidProtectionAmount = (products: ProductItem[]) => {
  for (let productIndex = 0; productIndex < products.length; productIndex += 1) {
    const plans = products[productIndex].plans;
    for (let planIndex = 0; planIndex < plans.length; planIndex += 1) {
      const protectionIndex = plans[planIndex].protections.findIndex((item) => !isValidProtectionAmount(item.amount));
      if (protectionIndex >= 0) {
        return {
          productIndex,
          planIndex,
          message: `第 ${productIndex + 1} 个产品的第 ${planIndex + 1} 个方案中，第 ${protectionIndex + 1} 项保障金额不能为空或为零`
        };
      }
    }
  }
  return undefined;
};
