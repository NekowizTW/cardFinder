// Parses a 潛能 description (SenzaiSkill.json `info`) into structured effects the team calculator
// applies. Pure and dependency-free so it can move to wikidata-sync as a preprocessing step.
// Coverage over the published data: `node data_scripts/senzaiEffectsCheck.js <cards dir>`.

/**
 * @typedef {'hp'|'atk'|'cost'|'cdf'|'cds'|'damage'|'reduce'|'swap'|'note'} Stat
 *
 * Who receives an effect. `scope: 'self'` is the owner only. `scope: 'team'` is every member
 * matching all of the listed filters (no filter means every member, the owner included).
 * @typedef {Object} Target
 * @property {'self'|'team'} scope
 * @property {string[]} [prop] - main attribute is one of these
 * @property {string[]} [prop2] - sub attribute is one of these
 * @property {string} [pure] - main attribute is this and there is no sub attribute
 * @property {boolean} [hasSub] - has a sub attribute
 * @property {string[]} [breeds] - breed is one of these
 * @property {'ss'|'exas'} [mode] - 特殊技能型態 or EX-AS型態
 * @property {'leaderOrHelper'} [slots]
 *
 * Every condition must hold. `unknown` ones cannot be decided from the team (area, answers, ...).
 * @typedef {{owner: 'leader'|'leaderOrHelper'|'notLeaderOrHelper'}
 *   | {owner: 'position', n: number}
 *   | {owner: 'mode', mode: 'ss'|'exas'}
 *   | {owner: 'pure', prop: string}
 *   | {owner: 'ssType', names: string[]}
 *   | {team: 'propCount', min: number}
 *   | {team: 'breedCount', breeds: string[], max: number}
 *   | {team: 'allPure', prop: string}
 *   | {legend: true}
 *   | {unknown: string}} Condition
 *
 * @typedef {Object} Effect
 * @property {Stat} stat
 * @property {number} value - flat amount; `damage` is a multiplier; `reduce` is in `unit`;
 *   `swap` (HP and ATK base values trade places) and `note` (an in-battle effect the team page
 *   does not compute, described by `text`) carry no amount
 * @property {Target} to
 * @property {Condition[]} when
 * @property {{props?: string[], breeds?: string[]}} [against] - `reduce` only
 * @property {'%'|'點'} [unit] - `reduce` only
 * @property {string} [text] - `note` only
 *
 * @typedef {Object} ParsedSenzai
 * @property {Effect[]} effects
 * @property {string} leftover - text no rule claimed; '' when fully parsed
 */

export const ELEMENTS = ['火', '水', '雷', '光', '闇'];
// Longest first, so 魔法生物 is not read as a shorter breed.
const BREEDS = ['魔法生物', 'AbCd', '龍族', '神族', '魔族', '天使', '妖精', '亞人', '物質',
  '戰士', '術士', '道具', '鬥士', '王族', '機械'];

const E = '[火水雷光闇]';
const ELIST = `${E}(?:[‧、]?${E})*`;
const B = `(?:${BREEDS.join('|')})`;
const BLIST = `${B}(?:(?:[‧、]|與|和|或)?${B})*`;
const N = '(\\d+)';

const SELF = Object.freeze({ scope: 'self' });
const TEAM = Object.freeze({ scope: 'team' });
const STAT_WORD = { 攻擊力: 'atk', HP: 'hp' };

const int = (s) => Number.parseInt(s, 10);
const elementsIn = (s) => (s.includes('全') ? [...ELEMENTS] : ELEMENTS.filter((e) => s.includes(e)));
const breedsIn = (s) => BREEDS.filter((b) => s.includes(b));
const effect = (stat, value, to, when = []) => ({
  stat, value, to, when,
});

export function normalizeSenzaiText(text = '') {
  return text
    .replaceAll('傳奇模式', '傳奇型態')
    .replaceAll('的的', '的')
    .replace(/[\u00B7\u30FB\uFF0E]/g, '‧')
    .replace(/,/g, '，')
    .replace(/[\uFF01-\uFF0B\uFF0D-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[。.\s]+$/, '');
}

/**
 * Removes every match of `re` from `text`, calling `fn` with each match.
 * @returns {string} the remaining text
 */
function consume(text, re, fn) {
  return text.replace(re, (...m) => {
    fn(m);
    return '';
  });
}

// ---------- Target and stat clauses ----------

/**
 * Reads who a stat clause applies to and removes those words.
 * @returns {{to: Target, when: Condition[], rest: string}}
 */
function parseTarget(clause) {
  let rest = clause;
  const to = {};
  const eat = (re, fn) => {
    rest = consume(rest, re, fn);
  };

  const selfPure = rest.match(/^若自己為純屬性「(.)」自己的/);
  if (selfPure) {
    const when = [{ owner: 'pure', prop: selfPure[1] }];
    return { to: SELF, when, rest: rest.slice(selfPure[0].length) };
  }

  eat(/(?:提升)?EX-AS型態的/, () => {
    to.mode = 'exas';
  });
  eat(/(?:提升)?特殊技能型態的/, () => {
    to.mode = 'ss';
  });
  eat(new RegExp(`「主屬性:(${E})、複屬性:(${E})」的?`), (m) => {
    to.prop = [m[1]];
    to.prop2 = [m[2]];
  });
  eat(new RegExp(`(?:提升)?純屬性「(${E})」的?`), ([, pure]) => {
    to.pure = pure;
  });
  eat(new RegExp(`(?:提升)?複屬性為(${ELIST})屬性的?`), (m) => {
    to.prop2 = elementsIn(m[1]);
  });
  eat(/(?:隊伍內)?擁有複屬性(?:之|的)?/, () => {
    to.hasSub = true;
  });
  eat(/(?:提升)?全屬性的?/, () => {
    to.all = true;
  });
  eat(new RegExp(`(?:提升)?(${ELIST})屬性的?`), (m) => {
    to.prop = elementsIn(m[1]);
  });
  eat(new RegExp(`(?:提升)?(?:隊伍中|種族為)?(${BLIST})(?:種族)?(?:的|者)?`), (m) => {
    to.breeds = breedsIn(m[1]);
  });
  eat(/的?隊長或援助者/, () => {
    to.slots = 'leaderOrHelper';
  });
  eat(/(?:隊伍內)?(?:全體)?隊友(?:的|，)?/, () => {
    to.all = true;
  });

  if (Object.keys(to).length === 0) return { to: SELF, when: [], rest };
  const { all, ...filters } = to;
  return { to: { ...TEAM, ...filters }, when: [], rest };
}

// Order matters: decreases before increases, combined stats before single ones.
const STAT_PATTERNS = [
  [new RegExp(`並?減少${N}點?攻擊力|攻擊力(?:下降|減少)${N}點`), ['atk'], -1],
  [new RegExp(`並?減少${N}點?HP|HP(?:下降|減少)${N}點`), ['hp'], -1],
  [new RegExp(`(?:提升)?攻擊力(?:和|與|及)HP(?:上升)?${N}點?`), ['atk', 'hp'], 1],
  [new RegExp(`(?:提升)?${N}點?攻擊力(?:和|與|及)HP`), ['atk', 'hp'], 1],
  [new RegExp(`攻擊力(?:上升|提升)?${N}點`), ['atk'], 1],
  [new RegExp(`並?(?:增加|提升)?HP(?:上升|提升)?${N}點`), ['hp'], 1],
  [new RegExp(`並?(?:提升|增加)?${N}點?攻擊力`), ['atk'], 1],
  [new RegExp(`並?(?:提升|增加)?${N}點?HP`), ['hp'], 1],
];

/** @returns {{stats: {stat: Stat, value: number}[], rest: string}} */
function parseStats(clause) {
  let rest = clause;
  const stats = [];
  STAT_PATTERNS.forEach(([re, names, sign]) => {
    const global = new RegExp(re.source, 'g');
    rest = consume(rest, global, (m) => {
      const value = int(m.slice(1, -2).find((g) => g !== undefined));
      names.forEach((stat) => stats.push({ stat, value: sign * value }));
    });
  });
  return { stats, rest };
}

// ---------- Rules that read the whole description ----------

function parseReduce(text) {
  let m = text.match(new RegExp(`^減輕${N}(%|點)(全|${ELIST})屬性傷害$`));
  if (m) {
    return [{
      ...effect('reduce', int(m[1]), SELF), unit: m[2], against: { props: elementsIn(m[3]) },
    }];
  }
  m = text.match(new RegExp(`^減輕${N}%(${BLIST})敵人造成的(?:全屬性)?傷害$`))
    || text.match(new RegExp(`^減輕來自(${BLIST})敵人的全屬性傷害${N}%$`));
  if (m) {
    const [value, breeds] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
    return [{
      ...effect('reduce', int(value), SELF), unit: '%', against: { breeds: breedsIn(breeds) },
    }];
  }
  m = text.match(/^依照AD計量表減輕(.+?)(屬性傷害|敵人造成的傷害)\((.+)\)$/);
  if (m) {
    const tiers = m[3];
    const best = Math.max(...[...tiers.matchAll(/:(\d+)/g)].map((t) => int(t[1])));
    const against = m[2] === '屬性傷害' ? { props: elementsIn(m[1]) } : { breeds: breedsIn(m[1]) };
    return [{
      ...effect('reduce', best, SELF, [{ unknown: `依照AD計量表(${tiers})` }]), unit: '%', against,
    }];
  }
  return null;
}

// The 潛能 bonuses themselves are not swapped, only the card's base values.
function parseSwap(text) {
  return /^HP與攻擊力的值對調/.test(text) ? [effect('swap', 0, SELF)] : null;
}

function parseQuickSkill(text) {
  let m = text.match(new RegExp(`^縮短首次發動特殊技能回合數${N}回合$`));
  if (m) return [effect('cdf', -int(m[1]), SELF)];
  m = text.match(new RegExp(`^縮短第二次之後發動特殊技能回合數${N}回合$`));
  if (m) return [effect('cds', -int(m[1]), SELF)];
  m = text.match(new RegExp(`^縮短特殊技能((?:「[^」]+」、?)+)發動(?:所需的蓄力)?回合數${N}回合$`));
  if (m) {
    const when = [{ owner: 'ssType', names: [...m[1].matchAll(/「([^」]+)」/g)].map((s) => s[1]) }];
    return [effect('cdf', -int(m[2]), SELF, when), effect('cds', -int(m[2]), SELF, when)];
  }
  return null;
}

// 根據隊伍中包含的屬性數量，提升火屬性全體隊友的攻擊力（1個以上：100，3個以上：250，5個：500）
function parseTieredPropCount(text) {
  const m = text.match(/^根據(?:牌組|隊伍)中包含的屬性數量，提升(.+?)的(攻擊力|HP)\((.+)\)$/);
  if (!m) return null;
  const { to } = parseTarget(m[1]);
  let previous = 0;
  return [...m[3].matchAll(/(\d+)個(?:以上)?:(\d+)/g)].map(([, min, value]) => {
    const when = [{ team: 'propCount', min: int(min) }];
    const step = effect(STAT_WORD[m[2]], int(value) - previous, to, when);
    previous = int(value);
    return step;
  });
}

// 天使種族的攻擊力及HP上升，隊伍中天使精靈越多又再上升（上限值：500）. The per-member amount is
// not in the text, so the cap is reported as an undecidable effect.
function parseScaling(text) {
  const m = text.match(/^(.+?)，隊伍中(.+?)精靈越(多|少)又再上升\(上限值:(\d+)\)$/);
  if (!m) return null;
  const head = m[1].replace(/^提升/, '');
  const { to, rest } = parseTarget(head);
  const stats = ['atk', 'hp'].filter((stat) => rest.includes(stat === 'atk' ? '攻擊力' : 'HP'));
  const when = [{ unknown: `隊伍中${m[2]}越${m[3]}越高，上限${m[4]}` }];
  return stats.map((stat) => effect(stat, int(m[4]), to, when));
}

// Bonuses that extend the main clause. `main` is { to, when, stats: Stat[] }; `bonus` repeats its
// positive stats with an extra condition, or another target or stat when the bonus names one.
const bonus = (main, value, { to = main.to, cond, stats = main.stats } = {}) => stats.map(
  (stat) => effect(stat, value, to, cond ? [...main.when, cond] : main.when),
);
const selfBonus = (main, word, value, cond) => [
  effect(STAT_WORD[word], value, SELF, [...main.when, cond]),
];

const MODIFIERS = [
  {
    re: new RegExp(`[，、]?複屬性為(${E})屬性時又再(?:上升|提升)${N}點`),
    build: (m, main) => bonus(main, int(m[2]), { to: { ...main.to, prop2: [m[1]] } }),
  },
  {
    re: new RegExp(`[，、]?若為隊長時又?再(?:上升|提升)${N}點`),
    build: (m, main) => bonus(main, int(m[1]), { cond: { owner: 'leader' } }),
  },
  {
    re: new RegExp(`[，、]?若隊伍顯示位置自左數來為第${N}位時又再提升(HP|攻擊力)?${N}點`),
    build: (m, main) => bonus(main, int(m[3]), {
      cond: { owner: 'position', n: int(m[1]) },
      stats: m[2] ? [STAT_WORD[m[2]]] : main.stats,
    }),
  },
  {
    re: new RegExp(
      `[，、]?(?:若自己為特殊技能型態時|裝備此結晶[之的]精靈若為特殊技能型態，)又?再(?:上升|提升)${N}點`,
    ),
    build: (m, main) => bonus(main, int(m[1]), { cond: { owner: 'mode', mode: 'ss' } }),
  },
  {
    re: new RegExp(`[，、]?裝備此結晶[之的]精靈若為EX-AS型態，又?再(?:上升|提升)${N}點`),
    build: (m, main) => bonus(main, int(m[1]), { cond: { owner: 'mode', mode: 'exas' } }),
  },
  {
    re: new RegExp(`[，、]?裝備此結晶[之的]精靈若為隊長或援助者，則(攻擊力|HP)上升${N}點`),
    build: (m, main) => selfBonus(main, m[1], int(m[2]), { owner: 'leaderOrHelper' }),
  },
  {
    re: new RegExp(`[，、]?裝備此結晶[之的]精靈若不為隊長或援助者，則(攻擊力|HP)下降${N}點`),
    build: (m, main) => selfBonus(main, m[1], -int(m[2]), { owner: 'notLeaderOrHelper' }),
  },
  {
    re: new RegExp(`[，、]?若牌組內的屬性數有${N}個時又再上升${N}點`),
    build: (m, main) => bonus(main, int(m[2]), { cond: { team: 'propCount', min: int(m[1]) } }),
  },
];

// Conditions written before the stat clause; each applies to every effect of the description.
const LEADING_CONDITIONS = [
  [/^若為隊長時，/, () => ({ owner: 'leader' })],
  [new RegExp(`^(?:如果)?(?:牌組|隊伍)中的(${BLIST})精靈在${N}名以下時，則?`), (m) => ({
    team: 'breedCount', breeds: breedsIn(m[1]), max: int(m[2]),
  })],
  [/^僅於一般地區/, () => ({ unknown: '僅於一般地區' })],
  [/^傳奇型態時[，、]?/, () => ({ legend: true })],
  [/^答對(\d+)色問題類型時，/, (m) => ({ unknown: `答對${m[1]}色問題類型時` })],
];

// Descriptions that change stats only during battle, in co-op, or for skills: not team stats.
const NOT_TEAM_STATS = new RegExp([
  '在\\d+回合之內', '不受詛咒影響', '協力戰鬥中', '【條件】達成', '賦予特殊技能「', '設置時限大魔術後',
  '特殊技能賦予的',
].join('|'));

// In-battle effects written next to a stat clause; kept as notes so the page can list them.
// These are written before any condition and hold on their own.
const UNCONDITIONAL_CLAUSES = [
  /(?:使戰鬥中的)?問(?:題|答)難易度[^，、&。]*/g,
  /[火水雷光闇]屬性問題類型較容易出現\(效果值:\d+\)/g,
  /提升獲得的契約經驗值\d+%/g,
  /微幅提升寶箱出現率\(效果不會重複\)/g,
];
// These follow the description's condition (傳奇型態時, ...) and share it.
const CONDITIONAL_CLAUSES = [
  /並?回復\d+%HP/g,
  /回復HP\(效果值:\d+\)/g,
  /並?使?\d+以下的?傷害失效\d+回合/g,
  /所承受傷害(?:變為[\d.]+倍|增加\d+%)/g,
  /無法受到回復/g,
  /每回合消耗\d+%HP/g,
];

const WHOLE_TEXT_RULES = [
  parseReduce, parseSwap, parseQuickSkill, parseTieredPropCount, parseScaling,
];

/**
 * @param {string} info - the 潛能 description
 * @returns {ParsedSenzai}
 */
export function parseSenzaiEffects(info) {
  let text = normalizeSenzaiText(info);
  const effects = [];

  text = consume(text, /[，、]?(?:隊伍)?COST-(\d+)/g, (m) => {
    effects.push(effect('cost', -int(m[1]), SELF));
  });

  const whole = WHOLE_TEXT_RULES.reduce((found, rule) => found ?? rule(text), null);
  if (whole) return { effects: [...effects, ...whole], leftover: '' };
  if (NOT_TEAM_STATS.test(text)) return { effects, leftover: '' };

  const takeNotes = (clauses) => clauses.flatMap((re) => {
    const found = [];
    text = consume(text, re, ([clause]) => found.push(clause.replace(/^並/, '')));
    return found;
  });
  // The page's global section counts 問答難易度下降 from any description.
  text = consume(text, /(?:使戰鬥中的)?問(?:答|題)難易度(?:微幅|中幅|大幅|顯著)?下降/g, () => {});
  const freeNotes = takeNotes(UNCONDITIONAL_CLAUSES);
  const notes = takeNotes(CONDITIONAL_CLAUSES);
  text = text.replace(/^[，、&。]+/, '').replace(/[，、&。]{2,}/g, '，');

  const when = [];
  const allPure = text.match(new RegExp(`隊伍內皆為純屬性「(${E})」的精靈時，在傳奇型態中的`));
  if (allPure) {
    when.push({ team: 'allPure', prop: allPure[1] }, { legend: true });
    text = `全體隊友${text.replace(allPure[0], '')}`;
  }
  LEADING_CONDITIONS.forEach(([re, build]) => {
    text = consume(text, re, (m) => when.push(build(m)));
  });

  text = consume(text, /將給予敵方的傷害變為([\d.]+)倍，?/, (m) => {
    effects.push(effect('damage', Number.parseFloat(m[1]), SELF, when));
  });

  const pending = [];
  MODIFIERS.forEach(({ re, build }) => {
    text = consume(text, new RegExp(re.source, 'g'), (m) => pending.push((main) => build(m, main)));
  });

  const { to, when: targetWhen, rest: afterTarget } = parseTarget(text);
  const { stats, rest } = parseStats(afterTarget);
  const mainWhen = [...when, ...targetWhen];
  stats.forEach(({ stat, value }) => effects.push(effect(stat, value, to, mainWhen)));

  const positive = stats.filter(({ value }) => value > 0).map(({ stat }) => stat);
  const main = { to, when: mainWhen, stats: [...new Set(positive)] };
  pending.forEach((build) => effects.push(...build(main)));

  const leftover = rest.replace(/[，、&。並\s]/g, '');
  if (stats.length === 0 && effects.length === 0) {
    // A 傳奇型態 trigger with no stat still grants in-battle states worth listing.
    if (when.some((cond) => cond.legend)) {
      const body = normalizeSenzaiText(info).replace(/^傳奇型態時[，、]?/, '');
      return { effects: [{ ...effect('note', 0, SELF, when), text: body }], leftover: '' };
    }
    return { effects: [], leftover: normalizeSenzaiText(info) };
  }
  freeNotes.forEach((note) => effects.push({ ...effect('note', 0, SELF), text: note }));
  notes.forEach((note) => effects.push({ ...effect('note', 0, SELF, when), text: note }));
  return { effects, leftover };
}
