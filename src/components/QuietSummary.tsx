import { useState } from 'react';
import { Leaf, LockKeyhole } from 'lucide-react';
import { kopecks, money, type LedgerEntry, type Rules } from '../utils/ruleEngine';

export function QuietSummary({ entries, rules }: { entries: LedgerEntry[]; rules: Rules }) {
  const [selectedMonth, setSelectedMonth] = useState('');
  const months = [...new Set(entries.map(entry => entry.receipt.date.slice(0, 7)))].reverse();
  const activeMonth = months.includes(selectedMonth) ? selectedMonth : months[0];
  const monthEntries = entries.filter(entry => entry.receipt.date.startsWith(activeMonth ?? '—'));
  const total = monthEntries.reduce((sum, entry) => sum + entry.total, 0);
  const cap = kopecks(rules.cap);
  const formatMonth = (month: string) => new Date(month + '-01T12:00:00')
    .toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  return <section className="card summary" aria-labelledby="summary-title">
    <div className="summary-header">
      <div className="summary-head"><span className="tile"><Leaf size={21} /></span><div><h2 id="summary-title">Тихий итог</h2><p>{activeMonth ? formatMonth(activeMonth) : 'Демо за месяц'}</p></div></div>
      {months.length > 1 && <select aria-label="Месяц отчёта" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)}>
        <option value="">Последний месяц</option>
        {months.map(month => <option value={month} key={month}>{formatMonth(month)}</option>)}
      </select>}
    </div>
    <span className="total" aria-live="polite">{money(total)}</span>
    {rules.limit ? <>
      <div className="line"><span>Использовано от лимита</span><strong>{money(cap)}</strong></div>
      <progress aria-label="Использовано от месячного лимита" value={total} max={cap || 1} />
      <p>Осталось в пределах лимита {money(cap - total)}</p>
    </> : <p>Месячный лимит выключен</p>}
    <div className="food"><strong>Что может покрыть эта сумма</strong><p>{total > 0 ? `Около ${(total / 8500).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} уп. гречки или ${(total / 12000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} бут. масла. Оценка по условным средним ценам: 85 ₽ за пачку гречки и 120 ₽ за бутылку масла.` : 'Оценка появится после расчёта вклада.'}</p></div>
    <div className="summary-id"><LockKeyhole size={15} /> {total ? 'Демо-перевод #Quiet-409' : 'Переводы имитируются'}</div>
  </section>;
}
