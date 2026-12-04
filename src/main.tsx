import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HeartHandshake } from 'lucide-react';
import { LoyaltyCardHeader } from './components/LoyaltyCardHeader';
import { QuietSummary } from './components/QuietSummary';
import { ReceiptSimulator } from './components/ReceiptSimulator';
import { RulesPanel } from './components/RulesPanel';
import { itemForTrigger, judgeReceipts, judgeRules } from './data/mockReceipts';
import { calculateLedger, defaults, type Receipt } from './utils/ruleEngine';
import './style.css';

function App() {
  const [card, setCard] = useState('');
  const [rules, setRules] = useState(defaults);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [judgeRun, setJudgeRun] = useState(0);
  const entries = useMemo(() => calculateLedger(receipts, rules), [receipts, rules]);

  function loadJudgeDemo() {
    setCard('1842');
    setRules(judgeRules);
    setReceipts(judgeReceipts);
    setJudgeRun(run => run + 1);
  }

  return <>
    <header className="top"><div className="wrap top-inner">
      <div className="brand"><span className="brand-icon"><HeartHandshake size={21} /></span><span className="brand-name">Меньше слов больше дела</span></div>
    </div></header>
    <main className="wrap">
      <div className="intro"><span className="eyebrow">ДЕМО ДЛЯ КОНКУРСА X5</span>
        <h1>Меньше слов больше дела</h1><p>Настройте личные правила помощи из повседневных покупок.</p></div>
      <LoyaltyCardHeader card={card} onBind={setCard} onDemo={loadJudgeDemo} />
      <div className="workspace">
        <div className="right">
          <QuietSummary entries={entries} rules={rules} />
          <ReceiptSimulator key={judgeRun} initialReceipt={judgeRun ? 'judge-current' : '101'} entries={entries} enabled={!!card} ruleItem={rules.habit ? itemForTrigger(rules.trigger) : undefined} onAdd={receipt => setReceipts(current => [...current, receipt])}
            onBag={id => setReceipts(current => current.map(receipt => receipt.id === id ? { ...receipt, bag: !receipt.bag } : receipt))} />
        </div>
        <RulesPanel rules={rules} onChange={setRules} />
      </div>
      <footer>Тестовая симуляция. Карты, чеки и перечисления работают только в этой вкладке.</footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
