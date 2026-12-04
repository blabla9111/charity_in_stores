// Generated from src by scripts/build-offline.mjs.
(() => {
                       
             
                
               
                
               
                                                                
  

                     
                 
               
                 
                    
                 
                  
                      
                 
              
  

const defaults        = {
  round: true, step: 50, noBag: true, bagAmount: 10,
  habit: true, trigger: 'Энергетики', habitAmount: 50, limit: true, cap: 1500,
};

const kopecks = (amount        ) => Math.round(Math.max(0, amount) * 100);
const money = (amount        ) => new Intl.NumberFormat('ru-RU', {
  style: 'currency', currency: 'RUB', maximumFractionDigits: 2, minimumFractionDigits: 0,
}).format(amount / 100);

function calculateReceipt(receipt         , rules       , spent        ) {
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

function calculateLedger(receipts           , rules       ) {
  const monthly = new Map                ();
  return [...receipts].sort((a, b) => a.date.localeCompare(b.date)).map(receipt => {
    const month = receipt.date.slice(0, 7);
    const spent = monthly.get(month) ?? 0;
    const result = calculateReceipt(receipt, rules, spent);
    monthly.set(month, spent + result.total);
    return { receipt, ...result };
  });
}
                                                                     

                                                          

const categories = ['Энергетики', 'Сладости', 'Сигареты'];
const demoItems                   = [
  { name: 'Энергетик', category: 'Энергетики', quantity: 1 },
  { name: 'Шоколад', category: 'Сладости', quantity: 2 },
  { name: 'Сигареты', category: 'Сигареты', quantity: 1 },
];

function itemForTrigger(trigger        )                                       {
  const name = trigger.trim();
  if (!name) return undefined;
  const normalized = name.toLocaleLowerCase('ru');
  const preset = demoItems.find(item => [item.name, item.category].some(value =>
    value.toLocaleLowerCase('ru') === normalized,
  ));
  return { name, category: preset?.category ?? name, quantity: 1 };
}

const mockReceipts            = [
  { id: '101', store: 'Пятёрочка', date: '2026-12-01', total: 67200, bag: false, items: [] },
  { id: '102', store: 'Пятёрочка', date: '2026-12-02', total: 28500, bag: true, items: [demoItems[0]] },
  { id: '103', store: 'Перекрёсток', date: '2026-12-02', total: 138740, bag: false, items: [demoItems[1]] },
  { id: '104', store: 'Пятёрочка', date: '2026-12-02', total: 36400, bag: true, items: [demoItems[2]] },
];

const judgeRules        = {
  round: false, step: 50, noBag: false, bagAmount: 10,
  habit: true, trigger: 'Сладости', habitAmount: 50, limit: true, cap: 140,
};

const judgeReceipts            = [
  { id: 'judge-previous', store: 'Пятёрочка', date: '2026-12-01', total: 64900, bag: false, items: [demoItems[1]] },
  { id: 'judge-current', store: 'Пятёрочка', date: '2026-12-02', total: 42800, bag: false, items: [demoItems[1]] },
];

window.offlineData = { defaults, calculateLedger, money, kopecks, mockReceipts, itemForTrigger, categories, judgeRules, judgeReceipts };
})();
