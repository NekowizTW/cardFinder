import {
  activeSkill,
  conditionFlag,
  skillRelative,
} from './ConditionFlag';
import {
  difficultyDropFlag,
  globalFlag,
  groupGlobal,
  mindRelative,
  recoverRelative,
} from './GlobalFlag';
import { calculateSenzaiStats, isStatLike } from './senzaiStats';
import { bracketParts, logDebug } from './utils';
import { parseSenzaiEffects } from '../senzaiEffects';

const HELPER = 5;

const parsedByInfo = new Map();
function parseCached(info) {
  if (!parsedByInfo.has(info)) parsedByInfo.set(info, parseSenzaiEffects(info));
  return parsedByInfo.get(info);
}

// Types the global section reads, and skill boosts, which do nothing unless they name one of
// the card's own skills. A description of these that no handler reads is not listed elsewhere.
const GLOBAL_TYPES = new Set([
  'EXP0', 'EXP上升', 'EXP和金幣上升', '金幣上升', '契約經驗值上升', '寶箱出現率上升', '掉寶率上升',
  '減少難易度', '答題技能延長', 'EXCELLENT回答時間延長', '答題重置', '問題類型屬性提昇', '問題類型提昇', '防禦連鎖', '提升連鎖',
]);
const SKILL_BOOST_TYPES = new Set(['答題技能強化', '特殊技能強化']);

// The flag handlers below cover the 潛能 that are not team stats; stats come from senzaiStats.
function typeFlags(szData, team, tar, debug) {
  if (GLOBAL_TYPES.has(szData.type)) return globalFlag(szData, team, tar, debug);
  if (SKILL_BOOST_TYPES.has(szData.type)) return skillRelative(szData, team, tar, debug);
  switch (szData.type) {
    case '心眼':
      return mindRelative(szData, team, debug);
    case '戰鬥結束後HP回復':
      return recoverRelative(szData, team, debug);
    case 'HP‧攻擊力反轉':
    case '九死一生':
    case '更換精靈':
    case '技能無效化':
      return conditionFlag(szData, team, tar, debug);
    case '特殊效果':
      return activeSkill(szData, team, tar);
    default:
      return [];
  }
}

// 問答難易度下降 also comes on crystals of other types (伊豆結晶: 中幅下降 and ATK), so it is read
// from any description.
function senzaiFlags(szData, team, tar, debug) {
  const difficulty = GLOBAL_TYPES.has(szData.type) ? [] : difficultyDropFlag(szData, team);
  return [...difficulty, ...typeFlags(szData, team, tar, debug)];
}

// An in-battle effect no section of the page shows, listed whole so no 潛能 goes missing. An L
// 潛能 out of 傳奇型態 has its flags held back, so it is listed too, under 傳奇型態.
function inBattleNote({ type, info }, { flags, active, effects }) {
  const text = info
    .replace(/[，、]?(?:隊伍)?COST-\d+[，、]?/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
  if (text === '' || type === '無' || GLOBAL_TYPES.has(type)) return undefined;
  if (effects.some(({ stat }) => stat !== 'cost')) return undefined;
  if (flags.length !== 0 ? active : SKILL_BOOST_TYPES.has(type)) return undefined;
  // 「【條件】…/【效果】…」 triggers by itself in battle (Glorious Memorial, 資產魔法), so its
  // 【條件】 is listed as the condition and its 【效果】 as the text.
  const { 條件: condition, 效果: effect } = bracketParts(text);
  return {
    stat: 'note',
    value: 0,
    to: { scope: 'self' },
    when: condition && effect ? [{ unknown: condition }] : [],
    text: condition && effect ? effect : text,
  };
}

/**
 * @param {object[]} team - six resolved slots (card fields plus `sz`, `exs`, `exasMode`,
 *   `legend`)
 */
export default function CalculateHelper(team) {
  const errorSenzai = [];
  const debug = import.meta.env?.MODE === 'development';
  const certainFlags = [];
  const globalFlagList = [];

  // Runs the flag handlers on one 潛能; a description they cannot read yields no flags.
  const flagsOf = (szData, tar) => {
    try {
      const flags = senzaiFlags(szData, team, tar, debug);
      flags.forEach((flag) => Object.entries(flag).forEach(([key, value]) => {
        if (typeof value === 'undefined' || Number.isNaN(value)) {
          throw new Error(`NaN Value Appeared in key: ${key}`);
        }
      }));
      return flags;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error(`Parsing error on senzai ${szData.name}(${szData.info}): ${e}`);
      errorSenzai.push(`${szData.name}: ${szData.info}`);
      return [];
    }
  };

  const members = team.map((slot, tar) => {
    const legend = !!slot.legend && tar !== HELPER;
    const senzais = [...slot.sz, ...slot.exs].map((szData) => {
      const { name, isLegend, type } = szData;
      const info = szData.info || name;
      const active = !isLegend || legend;
      const flags = flagsOf({ ...szData, info }, tar);
      if (active) {
        flags.forEach((flag) => (flag.global
          ? globalFlagList.push({ ...flag, owner: tar })
          : certainFlags.push({ ...flag, owner: tar, source: info })));
      }

      const { effects, leftover } = parseCached(info);
      if (isStatLike(leftover)) errorSenzai.push(`${name}: ${info}`);
      const note = inBattleNote({ type, info }, { flags, active, effects });
      const listed = note ? [...effects, note] : effects;
      // L 潛能 hold only in 傳奇型態, which senzaiStats decides per slot.
      const legendOnly = isLegend
        ? listed.map((effect) => ({ ...effect, when: [...effect.when, { legend: true }] }))
        : listed;
      return { name, effects: legendOnly };
    });

    return {
      present: !!slot.id,
      prop: slot.prop ?? '',
      prop2: slot.prop2 ?? '',
      breed: slot.breed ?? '',
      exasMode: !!slot.exasMode,
      legend,
      ssTypes: [slot.ssData?.type, slot.ss2Data?.type].filter(Boolean),
      senzais,
    };
  });

  const withoutHelper = calculateSenzaiStats(members, { withHelper: false });
  const withHelper = calculateSenzaiStats(members, { withHelper: true });
  const groupFlags = (flags) => flags.reduce((acc, flag) => groupGlobal(acc, flag), {});
  const globalFlags = {
    withoutHelper: groupFlags(globalFlagList.filter(({ owner }) => owner !== HELPER)),
    withHelper: groupFlags(globalFlagList),
  };

  logDebug('index/statistics', {
    withoutHelper, withHelper, globalFlags, certainFlags, errorSenzai,
  }, debug);

  // Every result comes in two versions: the in-game team screen, before a helper is picked, and
  // the quest, with the helper counted. certainFlags carry `owner` for the same split.
  return {
    calculated: withoutHelper.calculated,
    calculatedWithHelper: withHelper.calculated,
    conditional: { withoutHelper: withoutHelper.conditional, withHelper: withHelper.conditional },
    globalFlags,
    certainFlags,
    errorSenzai: [...new Set(errorSenzai)],
  };
}
