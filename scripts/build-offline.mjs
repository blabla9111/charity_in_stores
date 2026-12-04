import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const load = path => stripTypeScriptTypes(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
  .replace(/^export /gm, '');
const engine = load('src/utils/ruleEngine.ts');
const receipts = load('src/data/mockReceipts.ts');
const bundle = `// Generated from src by scripts/build-offline.mjs.\n(() => {\n${engine}\n${receipts}\nwindow.offlineData = { defaults, calculateLedger, money, kopecks, mockReceipts, itemForTrigger, categories, judgeRules, judgeReceipts };\n})();\n`;
writeFileSync(new URL('../offline-data.js', import.meta.url), bundle);

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('src/style.css').replace(/^@import "tailwindcss";\s*/, '');
const inlineScript = source => '<script>\n' + source.replace(/<\/script/gi, '<\\/script') + '</script>';
const html = read('index.html').split('  <script>')[0]
  .replace('</head>', '<style>\n' + css + '</style>\n</head>');
writeFileSync(new URL('../demo.html', import.meta.url),
  html + inlineScript(bundle) + inlineScript(read('offline-app.js')) + '\n</body>\n</html>\n');

