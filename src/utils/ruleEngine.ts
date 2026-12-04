export type Receipt = {
  id: string;
  store: string;
  date: string;
  total: number;
  bag: boolean;
  items: { name: string; category: string; quantity: number }[];
};

export type Rules = {
  round: boolean;
  step: number;
  noBag: boolean;
  bagAmount: number;
  habit: boolean;
  trigger: string;
  habitAmount: number;
  limit: boolean;
  cap: number;
};

export const defaults: Rules = {
  round: true, step: 50, noBag: true, bagAmount: 10,
  habit: true, trigger: 'Энергетики', habitAmount: 50, limit: true, cap: 1500,
};

export const kopecks = (amount: number) => Math.round(Math.max(0, amount) * 100);
export const money = (amount: number) => new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0,
}).format(amount / 100);

export function calculateReceipt(receipt: Receipt, rules: Rules, spent: number) {
  const step = kopecks(rules.step);
  const trigger = rules.trigger.trim().toLocaleLowerCase('ru');
  const quantity = trigger ? receipt.items
    .filter(item => [item.name, item.category].some(value => value.toLocaleLowerCase('ru') === trigger))
    .reduce((sum, item) => sum + item.quantity, 0) : 0;
  const lines = [
    { label: 'Округление чека', amount: rules.round && step > 0 ? (step - receipt.total % step) % step : 0 },
    { label: 'Без пакета', amount: rules.noBag && !receipt.bag ? kopecks(rules.bagAmount) : 0 },
    { label: rules.trigger || 'Товар-триггер', amount: rules.habit ? quantity * kopecks(rules.habitAmount) : 0 },
  ].filter(line => line.amount > 0);
  const planned = lines.reduce((sum, line) => sum + line.amount, 0);
  const total = rules.limit ? Math.min(planned, Math.max(0, kopecks(rules.cap) - spent)) : planned;
  return { lines, planned, total };
}

export function calculateLedger(receipts: Receipt[], rules: Rules) {
  const monthly = new Map<string, number>();
  return [...receipts].sort((a, b) => a.date.localeCompare(b.date)).map(receipt => {
    const month = receipt.date.slice(0, 7);
    const spent = monthly.get(month) ?? 0;
    const result = calculateReceipt(receipt, rules, spent);
    monthly.set(month, spent + result.total);
    return { receipt, ...result };
  });
}
export type LedgerEntry = ReturnType<typeof calculateLedger>[number];
