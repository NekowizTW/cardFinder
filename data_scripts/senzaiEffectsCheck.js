// Usage: node data_scripts/senzaiEffectsCheck.js <cards dir holding SenzaiSkill.json> [--all]
// Lists the 潛能 whose description reads like a stat effect but parseSenzaiEffects leaves text
// unclaimed, so its rules can be extended when new 潛能 arrive. --all also prints every parse.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isStatLike } from '../src/helper/CalculateHelper/senzaiStats.js';
import { parseSenzaiEffects } from '../src/helper/senzaiEffects.js';

const [dir, flag] = process.argv.slice(2);
if (!dir) {
  console.error('Usage: node data_scripts/senzaiEffectsCheck.js <cards dir> [--all]');
  process.exit(1);
}

const describeEffect = ({
  stat, value, to, when, against, unit, text,
}) => {
  if (stat === 'note') return `註記「${text}」${when.length ? ` 若${JSON.stringify(when)}` : ''}`;
  const { scope, ...filters } = to;
  const target = scope === 'self' ? '自己' : `隊伍${JSON.stringify(filters)}`;
  const extra = against ? `${unit} vs ${JSON.stringify(against)}` : '';
  const cond = when.length ? ` 若${JSON.stringify(when)}` : '';
  return `${stat}${value >= 0 ? '+' : ''}${value}${extra} → ${target}${cond}`.replaceAll('"', '');
};

const senzais = JSON.parse(readFileSync(join(dir, 'SenzaiSkill.json'), 'utf8'));
let parsed = 0;
const failed = [];
senzais.forEach(({ name, info, type }) => {
  const text = info || name;
  const { effects, leftover } = parseSenzaiEffects(text);
  if (flag === '--all' && effects.length) console.log(`${text}\n    ${effects.map(describeEffect).join(' | ')}`);
  if (isStatLike(leftover)) {
    failed.push({
      name, type, text, leftover,
    });
  } else if (effects.length) parsed += 1;
});

console.log(`== 解析成功 ${parsed} / ${senzais.length}`);
console.log(`== 看似數值效果但未解析 ${failed.length}`);
failed.forEach(({
  name, type, text, leftover,
}) => console.log(`${type}\t${name}\t${text}\t[剩餘] ${leftover}`));
