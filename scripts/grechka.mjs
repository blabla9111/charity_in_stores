import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const completed = args[0] === '--completed';
const [logPath, start, end, outputPath, localDay, timeZone] = completed ? args.slice(1) : args;
if (!logPath || !outputPath || !Number.isFinite(Date.parse(start)) ||
    !Number.isFinite(Date.parse(end)) || Date.parse(start) >= Date.parse(end) ||
    (completed && !/^\d{4}-\d{2}-\d{2}$/.test(localDay ?? ''))) {
  throw new Error('Usage: node scripts/grechka.mjs [--completed] <rollout.jsonl> <start ISO> <end ISO> <output.svg> [local day YYYY-MM-DD] [time zone]');
}

const fields = ['input_tokens', 'cached_input_tokens', 'output_tokens', 'cache_write_input_tokens'];
const totals = Object.fromEntries(fields.map(key => [key, 0]));
const localDate = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
});
const startTime = Date.parse(start);
const endTime = Date.parse(end);

function addUsage(before, after) {
  for (const key of fields) {
    const count = (after[key] ?? 0) - (before[key] ?? 0);
    if (!Number.isSafeInteger(count) || count < 0) throw new Error(`Invalid delta for ${key}`);
    totals[key] += count;
  }
}

let baseline;
let latest;
let runningUsage = {};
let turn;
let completedTurns = 0;
for (const line of readFileSync(logPath, 'utf8').trimEnd().split(/\r?\n/)) {
  if (!line) continue;
  const event = JSON.parse(line);
  if (event.type !== 'event_msg') continue;
  const { type, turn_id: id, info } = event.payload;
  const time = Date.parse(event.timestamp);
  if (type === 'token_count' && info?.total_token_usage) {
    runningUsage = info.total_token_usage;
    if (time < startTime) baseline = runningUsage;
    else if (time <= endTime) latest = runningUsage;
  } else if (completed && type === 'task_started') {
    turn = { id, time, before: runningUsage };
  } else if (completed && turn?.id === id && turn && (type === 'task_complete' || type === 'turn_aborted')) {
    if (type === 'task_complete' && turn.time >= startTime && time <= endTime &&
        localDate.format(time) === localDay) {
      addUsage(turn.before, runningUsage);
      completedTurns++;
    }
    turn = undefined;
  }
}

if (!completed) {
  if (!baseline || !latest) throw new Error('Missing baseline or in-window usage snapshot.');
  addUsage(baseline, latest);
}
const { input_tokens: input, cached_input_tokens: cached, output_tokens: output, cache_write_input_tokens: writes } = totals;
if (cached > input) throw new Error('Cached input exceeds total input.');
const eligible = input - cached + output + writes;
const packs = Math.floor(eligible / 1000);
const format = value => new Intl.NumberFormat('ru-RU').format(value);
const utc = value => new Date(value).toISOString();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="420" viewBox="0 0 840 420">
  <rect width="840" height="420" fill="#eff5f0"/>
  <rect x="22" y="22" width="796" height="376" rx="20" fill="#fff" stroke="#dce5df"/>
  <g font-family="Segoe UI, Arial, sans-serif" fill="#172a24">
    <text x="52" y="72" font-size="25" font-weight="700">Меньше слов больше дела · журнал OpenAI Codex</text>
    <text x="52" y="108" font-size="17">${completed ? 'Завершённые ходы Codex · локальный день' : 'Расход за этап реализации · UTC'}</text>
    <text x="52" y="135" font-size="16">${completed ? `${localDay} · ${localDate.resolvedOptions().timeZone} · завершено: ${completedTurns}` : `${utc(start)} — ${utc(end)}`}</text>
    <text x="52" y="191" font-size="43" font-weight="700" fill="#175942">${format(packs)} целых пачек гречки</text>
    <text x="52" y="236" font-size="21">${format(eligible)} учтённых токенов · 1 000 токенов за пачку</text>
    <text x="52" y="277" font-size="18">Ввод ${format(input)} − чтение кэша ${format(cached)}</text>
    <text x="52" y="306" font-size="18">+ вывод ${format(output)} + запись в кэш ${format(writes)}</text>
    <text x="52" y="354" font-size="16" fill="#53665e">Адаптация формулы X5 для Codex · локальный журнал сессии</text>
  </g>
</svg>\n`;
writeFileSync(outputPath, svg);
console.log(JSON.stringify({ input, cached, output, writes, eligible, packs, ...(completed && {
  completedTurns, localDay, timeZone: localDate.resolvedOptions().timeZone,
}) }));

