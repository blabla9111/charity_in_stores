import type { ReactNode } from 'react';
import { Coins, ShoppingBag, Target, ShieldCheck } from 'lucide-react';
import { categories } from '../data/mockReceipts';
import type { Rules } from '../utils/ruleEngine';

function Rule({ title, description, icon, enabled, toggle, children }: {
  title: string; description: string; icon: ReactNode; enabled: boolean; toggle: () => void; children: ReactNode;
}) {
  return <div className="rule">
    <div className="rule-head"><span className="tile small">{icon}</span>
      <div><h3>{title}</h3><p>{description}</p></div>
      <button type="button" className="switch" role="switch" aria-label={title} aria-checked={enabled} onClick={toggle}><span /></button>
    </div>
    <fieldset disabled={!enabled} className="rule-controls">{children}</fieldset>
  </div>;
}

function Amount({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="amount"><span>{label}</span><div><input type="number" min={0} max={100000} step={1} value={value}
    onChange={event => onChange(Math.min(100000, Math.max(0, event.currentTarget.valueAsNumber || 0)))} /><span>₽</span></div></label>;
}

export function RulesPanel({ rules, onChange }: { rules: Rules; onChange: (rules: Rules) => void }) {
  const set = <K extends keyof Rules,>(key: K, value: Rules[K]) => onChange({ ...rules, [key]: value });
  return <section className="card panel" aria-labelledby="rules-title">
    <div className="panel-title"><h2 id="rules-title">Правила помощи</h2><p>Правила определяют, сколько добавить к обычной оплате покупки в пользу фонда. Если сработают несколько правил, суммы сложатся. Месячный лимит ограничит общий взнос.</p></div>
    <Rule title="Округление чека" description="Например, при шаге 50 ₽ чек на 672 ₽ округлится до 700 ₽. Взнос составит 28 ₽." icon={<Coins size={18} />} enabled={rules.round} toggle={() => set('round', !rules.round)}>
      <div className="segments" role="group" aria-label="Шаг округления">{[10, 50, 100].map(step => <button key={step} type="button" aria-pressed={rules.step === step} onClick={() => set('step', step)}>{step} ₽</button>)}</div>
    </Rule>
    <Rule title="Без пакета" description="Например, если вы задали 10 ₽, каждый чек без пакета добавит 10 ₽ к взносу." icon={<ShoppingBag size={18} />} enabled={rules.noBag} toggle={() => set('noBag', !rules.noBag)}>
      <Amount label="За чек" value={rules.bagAmount} onChange={amount => set('bagAmount', amount)} />
    </Rule>
    <Rule title="Любимый товар / привычка" description="Выберите товар или категорию. Например, при взносе 50 ₽ за сладость две шоколадки добавят 100 ₽." icon={<Target size={18} />} enabled={rules.habit} toggle={() => set('habit', !rules.habit)}>
      <label className="trigger">Товар или категория<input list="categories" value={rules.trigger} onChange={event => set('trigger', event.target.value)} />
        <datalist id="categories">{categories.map(category => <option key={category} value={category} />)}</datalist></label>
      <Amount label="За единицу" value={rules.habitAmount} onChange={amount => set('habitAmount', amount)} />
    </Rule>
    <Rule title="Лимит в месяц" description="Например, при лимите 140 ₽ и уже внесённых 100 ₽ следующий взнос составит максимум 40 ₽." icon={<ShieldCheck size={18} />} enabled={rules.limit} toggle={() => set('limit', !rules.limit)}>
      <Amount label="Максимум" value={rules.cap} onChange={amount => set('cap', amount)} />
    </Rule>
  </section>;
}
