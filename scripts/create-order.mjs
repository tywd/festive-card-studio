#!/usr/bin/env node
/**
 * Generate a buyer's static order JSON file + short encoded delivery URL.
 * Usage:
 *   npm run create-order -- --id festive-001 --template stardust-tree --holiday christmas --to "小鹿" --from "阿宇" --message "愿你快乐平安" --domain "https://ironwill-coach.xyz"
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const readArg = (name, fallback = '') => {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const id = readArg('id', `festive-${Date.now().toString(36)}`);
const holiday = readArg('holiday', 'christmas');
const template = readArg('template', 'stardust-tree');
const to = readArg('to', '最可爱的你');
const from = readArg('from', '圣诞老人派来的我');
const blessing = readArg('blessing', 'All I want for Christmas is you 🎄✨');
const note = readArg(
  'message',
  '愿这个平安夜的每一片雪花，都替我拥抱你；新的一年，快乐与平安常伴。'
);
const theme = readArg('theme', 'warm-gold');
const photoUrl = readArg('photo', '');
const photoCaption = readArg('caption', 'Our Memory');
const domain = readArg('domain', 'https://ironwill-coach.xyz').replace(/\/$/, '');

const order = {
  id,
  holiday,
  template,
  theme,
  titleTop: 'Merry',
  titleBottom: 'Christmas',
  to,
  from,
  blessing,
  note,
  dateStamp: '2026 · 12 · 24',
  ...(photoUrl ? { photo: { url: photoUrl, caption: photoCaption } } : {}),
  scenes: [
    { id: 's1', builtinScene: 'santa-tree', label: '暖光初遇' },
    { id: 's2', builtinScene: 'winter-sleigh', label: '雪夜雪橇' },
    { id: 's3', builtinScene: 'golden-finale', label: '平安夜祝福' },
  ],
};

const ordersDir = path.resolve(process.cwd(), 'public/orders');
fs.mkdirSync(ordersDir, { recursive: true });
const outPath = path.join(ordersDir, `${id}.json`);
fs.writeFileSync(outPath, `${JSON.stringify(order, null, 2)}\n`, 'utf8');

const compact = {
  id,
  hol: holiday,
  tpl: template,
  t: theme,
  to,
  fr: from,
  bl: blessing,
  nt: note,
  ...(photoUrl ? { pu: photoUrl, pc: photoCaption } : {}),
};
const shortCode = Buffer.from(JSON.stringify(compact), 'utf8')
  .toString('base64')
  .replace(/\+/g, '-')
  .replace(/\//g, '_')
  .replace(/=+$/g, '');

console.log(`\n✅ 已生成订单配置: ${outPath}`);
console.log(`🔗 独立订单链接（发布静态站点后生效）:\n   ${domain}/?o=${id}`);
console.log(`🔗 免发版短参链接（即时生效）:\n   ${domain}/?c=${shortCode}\n`);
