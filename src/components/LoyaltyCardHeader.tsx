import { CreditCard, ScanLine, FlaskConical } from 'lucide-react';
import { useState } from 'react';

export function LoyaltyCardHeader({ card, onBind, onDemo }: {
  card: string; onBind: (lastFour: string) => void; onDemo: () => void;
}) {
  const [manual, setManual] = useState(false);
  return <section className="card loyalty" aria-labelledby="loyalty-title">
    <div className="loyalty-info">
      <span className="tile"><CreditCard size={22} /></span>
      <div><h2 id="loyalty-title">Карта лояльности</h2>
        <p aria-live="polite">{card ? `Тестовая карта · •••• ${card}` : 'Подключите тестовую карту для симуляции'}</p></div>
    </div>
    <div className="loyalty-actions">
      <button className="button primary" type="button" onClick={() => { onDemo(); setManual(false); }}><FlaskConical size={17} /> Демо за 30 секунд</button>
      {!card && <button className="button" type="button" onClick={() => { onBind('1842'); setManual(false); }}><ScanLine size={17} /> Имитировать сканирование</button>}
      {!card && <button className="button" type="button" onClick={() => setManual(!manual)} aria-expanded={manual}>{manual ? 'Закрыть ввод' : 'Ввести вручную'}</button>}
    </div>
    {manual && <form className="bind-form" onSubmit={event => {
      event.preventDefault();
      const digits = String(new FormData(event.currentTarget).get('card')).replace(/\D/g, '');
      onBind(digits.slice(-4));
      setManual(false);
    }}>
      <label>Последние 4 цифры тестовой карты<input name="card" required pattern="[0-9]{4}" maxLength={4} inputMode="numeric" placeholder="Например, 1842" /></label>
      <button className="button primary" type="submit">Привязать</button>
    </form>}
  </section>;
}
