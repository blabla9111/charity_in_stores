(() => {
  const { defaults, calculateLedger, money, kopecks, itemForTrigger, categories, judgeRules, judgeReceipts } = window.offlineData;
  const root = document.querySelector('#root');
  let card = '';
  let rules = { ...defaults };
  let receipts = [];
  let showingCard = false;
  let showingReceipt = false;
  let open = '';
  let month = '';
  let nextId = 1;

  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const dateLabel = value => new Date(value + 'T12:00:00').toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const button = (action, label, primary = false) =>
    `<button type="button" class="button ${primary ? 'primary' : ''}" data-action="${action}">${label}</button>`;
  const amount = (key, label) =>
    `<label class="amount">${label}<div><input data-rule="${key}" type="number" min="0" max="100000" value="${rules[key]}"><span>₽</span></div></label>`;
  const rule = (key, title, description, controls, icon) => `<div class="rule">
    <div class="rule-head"><span class="tile small" aria-hidden="true">${icon}</span><div><h3>${title}</h3><p>${description}</p></div>
    <button class="switch" type="button" role="switch" aria-label="${title}" aria-checked="${rules[key]}" data-toggle="${key}"><span></span></button></div>
    <fieldset class="rule-controls" ${rules[key] ? '' : 'disabled'}>${controls}</fieldset></div>`;

  function render(resultsOnly = false) {
    const ledger = calculateLedger(receipts, rules);
    const months = [...new Set(ledger.map(entry => entry.receipt.date.slice(0, 7)))].reverse();
    const activeMonth = months.includes(month) ? month : months[0];
    const total = ledger.filter(entry => entry.receipt.date.startsWith(activeMonth ?? '—'))
      .reduce((sum, entry) => sum + entry.total, 0);
    const cap = kopecks(rules.cap);
    const ruleItem = rules.habit ? itemForTrigger(rules.trigger) : undefined;
    if (resultsOnly) {
      const currentResults = root.querySelector('.right');
      const draft = currentResults.querySelector('#receipt-form');
      const draftData = draft ? new FormData(draft) : null;
      currentResults.outerHTML = renderResults();
      const nextForm = root.querySelector('#receipt-form');
      if (draftData && nextForm) {
        for (const name of ['total', 'date']) nextForm.elements.namedItem(name).value = draftData.get(name);
        nextForm.elements.namedItem('bag').checked = draftData.has('bag');
        const item = nextForm.elements.namedItem('item');
        if (item && draftData.get('item') === ruleItem?.name) {
          item.checked = true;
          const quantity = nextForm.elements.namedItem('quantity');
          quantity.disabled = false;
          quantity.required = true;
          quantity.value = draftData.get('quantity');
        }
      }
      return;
    }
    root.innerHTML = `
      <header class="top"><div class="wrap top-inner"><div class="brand"><span class="brand-icon" aria-hidden="true">♡</span>Меньше слов больше дела</div>
      </div></header>
      <main class="wrap">
        <div class="intro"><span class="eyebrow">ДЕМО ДЛЯ КОНКУРСА X5</span>
        <h1>Меньше слов больше дела</h1><p>Настройте личные правила помощи из повседневных покупок.</p></div>
        <section class="card loyalty" aria-labelledby="loyalty-title">
          <div class="loyalty-info"><span class="tile" aria-hidden="true">▤</span><div><h2 id="loyalty-title">Карта лояльности</h2>
          <p>${card ? 'Тестовая карта · •••• ' + escape(card) : 'Подключите тестовую карту для симуляции'}</p></div></div>
          <div class="loyalty-actions">${button('judge', 'Демо за 30 секунд', true)}
          ${card ? '' : button('scan', 'Имитировать сканирование') + button('manual', 'Ввести вручную')}</div>
          ${showingCard ? `<form class="bind-form" id="card-form"><label>Последние 4 цифры тестовой карты
          <input name="card" required pattern="[0-9]{4}" maxlength="4" inputmode="numeric" placeholder="Например, 1842"></label>
          <button class="button primary">Привязать</button></form>` : ''}
        </section>
        <div class="workspace">
          ${renderResults()}
          <section class="card panel" aria-labelledby="rules-title">
            <div class="panel-title"><h2 id="rules-title">Правила помощи</h2><p>Правила определяют, сколько добавить к обычной оплате покупки в пользу фонда. Если сработают несколько правил, суммы сложатся. Месячный лимит ограничит общий взнос.</p></div>
            ${rule('round', 'Округление чека', 'Например, при шаге 50 ₽ чек на 672 ₽ округлится до 700 ₽. Взнос составит 28 ₽.', `<div class="segments" role="group" aria-label="Шаг округления">${[10,50,100].map(step => `<button type="button" data-step="${step}" aria-pressed="${rules.step === step}">${step} ₽</button>`).join('')}</div>`, '₽')}
            ${rule('noBag', 'Без пакета', 'Например, если вы задали 10 ₽, каждый чек без пакета добавит 10 ₽ к взносу.', amount('bagAmount', 'За чек'), '♧')}
            ${rule('habit', 'Любимый товар / привычка', 'Выберите товар или категорию. Например, при взносе 50 ₽ за сладость две шоколадки добавят 100 ₽.', `<label class="trigger">Товар или категория
            <input data-rule="trigger" list="categories" value="${escape(rules.trigger)}"><datalist id="categories">${categories.map(item => `<option value="${escape(item)}"></option>`).join('')}</datalist></label>` + amount('habitAmount', 'За единицу'), '◎')}
            ${rule('limit', 'Лимит в месяц', 'Например, при лимите 140 ₽ и уже внесённых 100 ₽ следующий взнос составит максимум 40 ₽.', amount('cap', 'Максимум'), '◇')}
          </section>
        </div>
        <footer>Тестовая симуляция. Карты, чеки и перечисления работают только в этой вкладке.</footer>
      </main>`;

    function renderResults() {
      return `<div class="right">
            <section class="card summary" aria-labelledby="summary-title">
              <div class="summary-header"><div class="summary-head"><span class="tile" aria-hidden="true">♡</span><div><h2 id="summary-title">Тихий итог</h2>
              <p>${activeMonth || 'Демо за месяц'}</p></div></div>
              ${months.length > 1 ? `<select id="month" aria-label="Месяц отчёта"><option value="">Последний месяц</option>${months.map(value => `<option value="${value}" ${value === month ? 'selected' : ''}>${value}</option>`).join('')}</select>` : ''}</div>
              <span class="total" aria-live="polite">${money(total)}</span>
              ${rules.limit ? `<div class="line"><span>Лимит на месяц</span><strong>${money(cap)}</strong></div>
              <progress aria-label="Использовано от месячного лимита" value="${total}" max="${cap || 1}"></progress><p>Осталось в пределах лимита ${money(cap - total)}</p>` : '<p>Месячный лимит выключен</p>'}
              <div class="food"><strong>Что может покрыть эта сумма</strong><p>${total ? `Около ${(total / 8500).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} уп. гречки или ${(total / 12000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} бут. масла. Оценка по условным средним ценам: 85 ₽ за пачку гречки и 120 ₽ за бутылку масла.` : 'Оценка появится после расчёта вклада.'}</p></div>
              <div class="summary-id">${total ? 'Демо-перевод #Quiet-409' : 'Переводы имитируются'}</div>
            </section>
            <section class="card panel" aria-labelledby="sim-title">
              <div class="panel-title sim-head"><div><h2 id="sim-title">Как это сработает</h2><p>Тестовые чеки и расчёт по вашим правилам.</p></div>
              ${card ? button('receipt', showingReceipt ? 'Закрыть ввод' : '+ Новый чек') : ''}</div>
              ${showingReceipt ? `<form class="receipt-form" id="receipt-form">
              <label>Сумма чека, ₽<input name="total" type="number" required min="0.01" max="1000000" step="0.01" value="428"></label>
              <label>Дата<input name="date" type="date" required min="2000-01-01" max="2099-12-31" value="${ledger.at(-1)?.receipt.date ?? '2026-12-02'}"></label>
              ${ruleItem ? `<p class="receipt-help">Добавьте товар из своего правила, чтобы проверить взнос за него.</p>
              <label class="check"><input name="item" type="checkbox" value="${escape(ruleItem.name)}"> Добавить в чек: ${escape(ruleItem.name)}</label>
              <label>Сколько штук в чеке<input name="quantity" type="number" disabled min="1" max="100" value="1"></label>` : ''}
              <label class="check"><input name="bag" type="checkbox"> Пакет в чеке</label><button class="button primary">Рассчитать чек</button></form>` : ''}
              ${ledger.length ? `<div class="receipts">${ledger.map(({ receipt, lines, planned, total }) => `<article class="receipt">
              <button type="button" class="receipt-toggle" data-open="${receipt.id}" aria-expanded="${open === receipt.id}">
              <span class="tile small" aria-hidden="true">▤</span><span class="receipt-name"><strong>${escape(receipt.store)}</strong>
              <small>${dateLabel(receipt.date)} · ${money(receipt.total)}</small></span><strong class="green">+${money(total)}</strong><span aria-hidden="true">⌄</span></button>
              ${open === receipt.id ? `<div class="breakdown"><label class="check"><input data-bag="${receipt.id}" type="checkbox" ${receipt.bag ? 'checked' : ''}> В чеке есть пакет</label>
              ${receipt.items.length ? `<p>${receipt.items.map(item => `${escape(item.name)} × ${item.quantity}`).join(', ')}</p>` : ''}
              ${lines.length ? lines.map(line => `<div class="line"><span>${escape(line.label)}</span><span>+${money(line.amount)}</span></div>`).join('') : '<p>Правила для этого чека не сработали.</p>'}
              ${planned > total ? `<div class="line amber"><span>Сокращение по лимиту</span><span>−${money(planned - total)}</span></div>` : ''}
              <div class="line receipt-total"><span>К перечислению в демо</span><strong>${money(total)}</strong></div></div>` : ''}</article>`).join('')}</div>` :
              `<div class="empty"><p>${card ? 'Добавьте тестовый чек для расчёта.' : 'Запустите демо или привяжите тестовую карту.'}</p></div>`}
            </section>
          </div>`;
    }
  }

  root.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const { action, toggle, step, open: receiptId } = target.dataset;
    if (action === 'judge') {
      card = '1842';
      showingCard = false;
      showingReceipt = false;
      rules = { ...judgeRules };
      receipts = [...judgeReceipts];
      open = judgeReceipts.at(-1).id;
      month = '';
    } else if (action === 'scan') {
      card = '1842';
      showingCard = false;
    } else if (action === 'manual') showingCard = !showingCard;
    else if (action === 'receipt') showingReceipt = !showingReceipt;
    else if (toggle) rules[toggle] = !rules[toggle];
    else if (step) rules.step = Number(step);
    else if (receiptId) open = open === receiptId ? '' : receiptId;
    else return;
    render();
  });

  root.addEventListener('input', event => {
    const target = event.target;
    const key = target.dataset.rule;
    if (key) {
      rules[key] = target.type === 'number' ? Math.min(100000, Math.max(0, target.valueAsNumber || 0)) : target.value;
      render(true);
      return;
    }
    if (target.name !== 'item') return;
    const quantity = target.form.elements.namedItem('quantity');
    quantity.disabled = !target.checked;
    quantity.required = !quantity.disabled;
  });

  root.addEventListener('change', event => {
    const target = event.target;
    const { rule: key, bag } = target.dataset;
    if (key) {
      target.value = rules[key];
      return;
    }
    if (bag) receipts = receipts.map(receipt => receipt.id === bag ? { ...receipt, bag: target.checked } : receipt);
    else if (target.id === 'month') month = target.value;
    else return;
    // Keep an active receipt draft when a rule or receipt elsewhere changes.
    const draft = root.querySelector('#receipt-form');
    render();
    if (draft) root.querySelector('#receipt-form')?.replaceWith(draft);
  });

  root.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.target);
    if (event.target.id === 'card-form') {
      card = String(data.get('card'));
      showingCard = false;
    } else if (event.target.id === 'receipt-form') {
      const ruleItem = rules.habit ? itemForTrigger(rules.trigger) : undefined;
      open = 'custom-' + nextId++;
      receipts = [...receipts, {
        id: open, store: 'Тестовый магазин', date: String(data.get('date')), total: kopecks(Number(data.get('total'))),
        bag: data.has('bag'), items: ruleItem && data.has('item') ? [{ ...ruleItem, quantity: Number(data.get('quantity')) }] : [],
      }];
      showingReceipt = false;
    }
    render();
  });

  render();
})();

