export const coverageDate = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const date = value.trim().match(/^\d{4}-\d{2}-\d{2}(?=$|[ T])/)?.[0];
  if (!date) return undefined;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date ? date : undefined;
};

export const coveragePeriod = (begin: unknown, end: unknown): string | undefined => {
  const start = coverageDate(begin);
  const finish = coverageDate(end);
  if ((!start && !finish) || (start && finish && start > finish)) return undefined;
  return `${start || '待确认'} 至 ${finish || '待确认'}`;
};
