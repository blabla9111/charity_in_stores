import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('standalone demo opens the capped receipt and accepts a custom receipt', () => {
  const html = readFileSync(new URL('../demo.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /<script[^>]+src=|@import/);
  const handlers = {};
  const root = {
    innerHTML: '',
    addEventListener(name, handler) { handlers[name] = handler; },
    querySelector(selector) {
      if (selector !== '.right') return null;
      return {
        querySelector() { return null; },
        set outerHTML(value) { root.innerHTML = value; },
      };
    },
  };
  class FormDataFixture {
    constructor(form) { this.fields = new Map(Object.entries(form.fields)); }
    get(name) { return this.fields.get(name) ?? null; }
    has(name) { return this.fields.has(name); }
  }
  const context = { window: {}, document: { querySelector: () => root }, FormData: FormDataFixture };
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    runInNewContext(script, context);
  }
  const click = action => handlers.click({ target: { closest: () => ({ dataset: { action } }) } });
  const result = () => root.innerHTML.replace(/\s/gu, ' ');
  click('judge');
  assert.match(result(), /К перечислению в демо<\/span><strong>40 ₽/);
  handlers.input({ target: { dataset: { rule: 'cap' }, type: 'number', valueAsNumber: 200 } });
  assert.match(result(), /К перечислению в демо<\/span><strong>100 ₽/);
  click('receipt');
  assert.match(result(), /Добавить в чек: Сладости/);
  handlers.submit({
    preventDefault() {},
    target: { id: 'receipt-form', fields: { total: '428', date: '2027-01-01', item: 'Сладости', quantity: '2' } },
  });
  assert.match(result(), /Сладости × 2/);
  assert.match(result(), /К перечислению в демо<\/span><strong>100 ₽/);
});

