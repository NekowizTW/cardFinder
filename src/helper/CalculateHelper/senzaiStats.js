// The extension lets Node run data_scripts/senzaiEffectsCheck.js against this module.
// eslint-disable-next-line import-x/extensions
import { ELEMENTS } from '../senzaiEffects.js';

/**
 * @typedef {import('../senzaiEffects.js').Effect} Effect
 * @typedef {import('../senzaiEffects.js').Condition} Condition
 *
 * One team slot as the calculator sees it. Index 0 is the leader, 1-4 the members, 5 the helper.
 * @typedef {Object} Member
 * @property {boolean} present - a card is in the slot
 * @property {string} prop
 * @property {string} prop2
 * @property {string} breed
 * @property {boolean} exasMode - in EX-AS型態 (otherwise 特殊技能型態)
 * @property {boolean} legend - in 傳奇型態; always false for the helper
 * @property {string[]} ssTypes - type and name of each special skill
 * @property {{name: string, effects: Effect[]}[]} senzais - active 潛能 and crystals
 *
 * @typedef {Record<string, {'%': number, '點': number}>} ReduceTable - keyed by 屬性 or 種族
 *
 * @typedef {Object} SlotStats
 * @property {number} hp - flat sum
 * @property {number} atk
 * @property {number} cost
 * @property {number} cdf
 * @property {number} cds
 * @property {number} damage - 1 plus the sum of (multiplier - 1)
 * @property {{cdf: number, cds: number}[]} skillCd - extra turns for one SS only, by its index in
 *   ssTypes: 潛能 such as 「縮短特殊技能「解除效果大魔術」發動回合數1回合」 shorten that skill alone
 * @property {boolean} swap - base HP and ATK trade places before the 潛能 bonuses
 * @property {{props: ReduceTable, breeds: ReduceTable}} reduce - damage this card takes; each
 *   card has its own, with the percentage capped at 100
 *
 * @typedef {Object} ConditionalEffect - not counted: the team cannot decide its conditions, or
 *   it is a `note` (an in-battle effect)
 * @property {number} owner
 * @property {string} name - the 潛能 it comes from
 * @property {Effect} effect
 * @property {string[]} reasons
 *
 * @typedef {Object} SenzaiStats
 * @property {SlotStats[]} calculated
 * @property {ConditionalEffect[]} conditional
 */

const HELPER = 5;
const DECK = [0, 1, 2, 3, 4];

const STAT_LIKE = new RegExp([
  '(?:攻擊力|HP)(?:(?:和|與|及)HP)?(?:上升|下降|提升)', 'COST-', '給予敵方的傷害', '減輕\\d', '縮短.*回合',
  '\\d點?(?:攻擊力|HP)', '(?:攻擊力|HP)\\d+點',
].join('|'));

/** A description that should produce stat effects; used to report what the parser misses. */
export const isStatLike = (text) => STAT_LIKE.test(text);

// L 潛能 hold only in 傳奇型態. Many already say 傳奇型態時 in their text, and their effects
// carry that condition already.
export const onlyInLegend = (effect) => (effect.when.some((cond) => cond.legend)
  ? effect
  : { ...effect, when: [...effect.when, { legend: true }] });

const emptyStats = () => ({
  hp: 0,
  atk: 0,
  cost: 0,
  cdf: 0,
  cds: 0,
  skillCd: [{ cdf: 0, cds: 0 }, { cdf: 0, cds: 0 }],
  damage: 1,
  swap: false,
  reduce: { props: {}, breeds: {} },
});

const namesSkill = (names, type) => names.some((name) => type.includes(name));

const deckMembers = (members) => DECK.map((i) => members[i]).filter((member) => member?.present);

function deckPropCount(members) {
  const props = new Set(deckMembers(members).flatMap(({ prop, prop2 }) => [prop, prop2]));
  return ELEMENTS.filter((e) => props.has(e)).length;
}

/**
 * @returns {boolean|string} true or false when the team decides it, else the reason it cannot
 */
export function evaluateCondition(cond, owner, members) {
  const self = members[owner];
  if (cond.unknown) return cond.unknown;
  if (cond.legend) {
    // A helper that replaces a fallen member enters 傳奇型態 at once; one swapped in by
    // 交換精靈 starts uncharged. The team cannot tell which.
    if (owner === HELPER) return '傳奇型態時（援助者倒下替補上場時才會立即進入）';
    return self.legend || '傳奇型態時';
  }
  switch (cond.owner) {
    case 'leader': return owner === 0;
    case 'leaderOrHelper': return owner === 0 || owner === HELPER;
    case 'notLeaderOrHelper': return owner !== 0 && owner !== HELPER;
    case 'position': return owner === cond.n - 1;
    case 'mode': return (cond.mode === 'exas') === self.exasMode;
    case 'pure': return self.prop === cond.prop && !self.prop2;
    case 'ssType':
      return self.ssTypes.some((type) => namesSkill(cond.names, type));
    default: break;
  }
  switch (cond.team) {
    case 'propCount': return deckPropCount(members) >= cond.min;
    case 'breedCount':
      return deckMembers(members).filter(({ breed }) => cond.breeds.includes(breed)).length
        <= cond.max;
    case 'allPure':
      return deckMembers(members).every(({ prop, prop2 }) => prop === cond.prop && !prop2);
    default: break;
  }
  throw new Error(`Unknown condition ${JSON.stringify(cond)}`);
}

export function matchesTarget(to, owner, index, member) {
  if (!member?.present) return false;
  if (to.scope === 'self') return index === owner;
  if (to.prop && !to.prop.includes(member.prop)) return false;
  if (to.prop2 && !to.prop2.includes(member.prop2)) return false;
  if (to.pure && (member.prop !== to.pure || member.prop2)) return false;
  if (to.hasSub && !member.prop2) return false;
  if (to.breeds && !to.breeds.includes(member.breed)) return false;
  if (to.mode && (to.mode === 'exas') !== member.exasMode) return false;
  if (to.slots === 'leaderOrHelper' && index !== 0 && index !== HELPER) return false;
  return true;
}

function addReduce(table, keys, { unit, value }) {
  keys.forEach((key) => {
    const row = table[key] ?? { '%': 0, 點: 0 };
    row[unit] = unit === '%' ? Math.min(row[unit] + value, 100) : row[unit] + value;
    // eslint-disable-next-line no-param-reassign
    table[key] = row;
  });
}

function apply(stats, effect) {
  switch (effect.stat) {
    case 'damage':
      // eslint-disable-next-line no-param-reassign
      stats.damage += effect.value - 1;
      break;
    case 'swap':
      // eslint-disable-next-line no-param-reassign
      stats.swap = true;
      break;
    case 'reduce':
      addReduce(stats.reduce.props, effect.against.props ?? [], effect);
      addReduce(stats.reduce.breeds, effect.against.breeds ?? [], effect);
      break;
    default:
      // eslint-disable-next-line no-param-reassign
      stats[effect.stat] += effect.value;
  }
}

/**
 * Applies every member's 潛能 effects to the team.
 * @param {Member[]} members - six slots
 * @param {{withHelper?: boolean}} options - withHelper false leaves slot 5 out as
 *   both source and receiver, matching the in-game team screen before a helper is picked
 * @returns {SenzaiStats}
 */
export function calculateSenzaiStats(members, { withHelper = false } = {}) {
  const slots = members.map((member, i) => (
    i === HELPER && !withHelper ? { ...member, present: false } : member
  ));
  const calculated = slots.map(emptyStats);
  const conditional = [];

  slots.forEach((member, owner) => {
    if (!member.present) return;
    member.senzais.forEach(({ name, effects }) => {
      effects.forEach((effect) => {
        const results = effect.when.map(
          (cond) => evaluateCondition(cond, owner, slots),
        );
        if (results.includes(false)) return;
        const reasons = results.filter((r) => typeof r === 'string');
        if (effect.stat === 'note') reasons.unshift('戰鬥中效果');
        if (reasons.length) {
          conditional.push({
            owner, name, effect, reasons,
          });
          return;
        }
        const skill = effect.when.find((cond) => cond.owner === 'ssType');
        if (skill) {
          member.ssTypes.forEach((type, i) => {
            if (!namesSkill(skill.names, type)) return;
            calculated[owner].skillCd[i][effect.stat] += effect.value;
          });
          return;
        }
        slots.forEach((target, index) => {
          if (matchesTarget(effect.to, owner, index, target)) apply(calculated[index], effect);
        });
      });
    });
  });

  return { calculated, conditional };
}
