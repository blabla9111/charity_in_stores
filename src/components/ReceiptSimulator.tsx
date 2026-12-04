import { useId, useRef, useState } from 'react';
import { ChevronDown, Plus, ReceiptText } from 'lucide-react';
import { kopecks, money, type Receipt, type LedgerEntry } from '../utils/ruleEngine';

export function ReceiptSimulator({ entries, onAdd, onBag, enabled, ruleItem, initialReceipt = '101' }: {
  entries: LedgerEntry[]; onAdd: (receipt: Receipt) => void; onBag: (id: string) => void; enabled: boolean;
  ruleItem?: Receipt['items'][number];
  initialReceipt?: string;
}) {
  const [selected, setSelected] = useState(initialReceipt);
  const [editing, setEditing] = useState(false);
  const [includedItem, setIncludedItem] = useState('');
  const hasItem = !!ruleItem && includedItem === ruleItem.name;
  const receiptPrefix = useId();
  const nextReceipt = useRef(0);
  const active = entries.find(entry => entry.receipt.id === selected) ?? entries[0];
  return <section className="card panel" aria-labelledby="sim-title">
    <div className="panel-title sim-head"><div><h2 id="sim-title">Как это сработает</h2><p>Тестовые чеки и расчёт по вашим правилам.</p></div>
      <button className="button" type="button" disabled={!enabled} aria-expanded={editing} onClick={() => { setEditing(!editing); setIncludedItem(''); }}><Plus size={16} /> Новый чек</button>
    </div>
    {editing && enabled && <form className="receipt-form" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const id = `${receiptPrefix}-${nextReceipt.current++}`;
      onAdd({ id, store: 'Тестовый магазин', date: String(data.get('date')), total: kopecks(Number(data.get('total'))),
        bag: data.has('bag'), items: ruleItem && data.has('item') ? [{ ...ruleItem, quantity: Number(data.get('quantity')) }] : [] });
      setSelected(id);
      setEditing(false);
    }}>
      <label>Сумма чека, ₽<input name="total" type="number" required min="0.01" max="1000000" step="0.01" defaultValue="428" /></label>
      <label>Дата<input name="date" type="date" required min="2000-01-01" max="2099-12-31" defaultValue={entries.at(-1)?.receipt.date ?? '2026-12-02'} /></label>
      {ruleItem && <>
        <p className="receipt-help">Добавьте товар из своего правила, чтобы проверить взнос за него.</p>
        <label className="check"><input name="item" type="checkbox" checked={hasItem} onChange={event => setIncludedItem(event.currentTarget.checked ? ruleItem.name : '')} /> Добавить в чек: {ruleItem.name}</label>
        <label>Сколько штук в чеке<input name="quantity" type="number" disabled={!hasItem} required={hasItem} min="1" max="100" defaultValue="1" /></label>
      </>}
      <label className="check"><input name="bag" type="checkbox" /> Пакет в чеке</label>
      <button className="button primary" type="submit">Рассчитать чек</button>
    </form>}
    {!active ? <div className="empty"><ReceiptText size={25} /><p>{enabled ? 'Добавьте тестовый чек для расчёта.' : 'Запустите демо или привяжите тестовую карту.'}</p></div> :
      <div className="receipts">{entries.map(entry => {
        const { receipt, total, planned, lines } = entry;
        const open = selected !== 'closed' && active.receipt.id === receipt.id;
        return <article className="receipt" key={receipt.id}>
          <button type="button" className="receipt-toggle" aria-expanded={open} onClick={() => setSelected(open ? 'closed' : receipt.id)}>
            <span className="tile small"><ReceiptText size={17} /></span><span className="receipt-name"><strong>{receipt.store}</strong><small>{new Date(receipt.date + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · {money(receipt.total)}</small></span>
            <strong className="green">+{money(total)}</strong><ChevronDown className={open ? 'rotated' : ''} size={16} />
          </button>
          {open && <div className="breakdown">
            <label className="check"><input type="checkbox" checked={receipt.bag} onChange={() => onBag(receipt.id)} /> В чеке есть пакет</label>
            {!!receipt.items.length && <p className="items">{receipt.items.map(item => `${item.name} × ${item.quantity}`).join(', ')}</p>}
            {lines.length ? lines.map((line, index) => <div className="line" key={index}><span>{line.label}</span><span>+{money(line.amount)}</span></div>) : <p>Правила для этого чека не сработали.</p>}
            {total < planned && <div className="line amber"><span>Сокращение по лимиту</span><span>−{money(planned - total)}</span></div>}
            <div className="line receipt-total"><span>К перечислению в демо</span><strong>{money(total)}</strong></div>
          </div>}
        </article>;
      })}</div>}
  </section>;
}
