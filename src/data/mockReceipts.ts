import type { Receipt, Rules } from '../utils/ruleEngine';

export const categories = ['Энергетики', 'Сладости', 'Сигареты'];
export const demoItems: Receipt['items'] = [
  { name: 'Энергетик', category: 'Энергетики', quantity: 1 },
  { name: 'Шоколад', category: 'Сладости', quantity: 2 },
  { name: 'Сигареты', category: 'Сигареты', quantity: 1 },
];

export function itemForTrigger(trigger: string): Receipt['items'][number] | undefined {
  const name = trigger.trim();
  if (!name) return undefined;
  const normalized = name.toLocaleLowerCase('ru');
  const preset = demoItems.find(item => [item.name, item.category].some(value =>
    value.toLocaleLowerCase('ru') === normalized,
  ));
  return { name, category: preset?.category ?? name, quantity: 1 };
}

export const mockReceipts: Receipt[] = [
  { id: '101', store: 'Пятёрочка', date: '2026-12-01', total: 67200, bag: false, items: [] },
  { id: '102', store: 'Пятёрочка', date: '2026-12-02', total: 28500, bag: true, items: [demoItems[0]] },
  { id: '103', store: 'Перекрёсток', date: '2026-12-02', total: 138740, bag: false, items: [demoItems[1]] },
  { id: '104', store: 'Пятёрочка', date: '2026-12-02', total: 36400, bag: true, items: [demoItems[2]] },
];

export const judgeRules: Rules = {
  round: false, step: 50, noBag: false, bagAmount: 10,
  habit: true, trigger: 'Сладости', habitAmount: 50, limit: true, cap: 140,
};

export const judgeReceipts: Receipt[] = [
  { id: 'judge-previous', store: 'Пятёрочка', date: '2026-12-01', total: 64900, bag: false, items: [demoItems[1]] },
  { id: 'judge-current', store: 'Пятёрочка', date: '2026-12-02', total: 42800, bag: false, items: [demoItems[1]] },
];
