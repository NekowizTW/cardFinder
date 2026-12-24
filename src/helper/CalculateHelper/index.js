import {
  activeSkill,
  conditionFlag,
  skillRelative,
} from './ConditionFlag';
import {
  globalFlag,
  groupGlobal,
  mindRelative,
  recoverRelative,
} from './GlobalFlag';
import { calculateSenzaiStats, isStatLike } from './senzaiStats';
import { logDebug } from './utils';
import { parseSenzaiEffects } from '../senzaiEffects';

const HELPER = 5;

const parsedByInfo = new Map();
function parseCached(info) {
  if (!parsedByInfo.has(info)) parsedByInfo.set(info, parseSenzaiEffects(info));
  return parsedByInfo.get(info);
}

// The flag handlers below cover the 潛能 that are not team stats; stats come from senzaiStats.
function senzaiFlags(szData, team, tar, debug) {
  switch (szData.type) {
    case 'EXP0':
    case 'EXP上升':
    case 'EXP和金幣上升':
    case '契約經驗值上升':
    case '寶箱出現率上升':
    case '掉寶率上升':
    case '減少難易度':
    case '答題技能延長':
    case '答題重置':
    case '問題類型屬性提昇':
    case '問題類型提昇':
    case '防禦連鎖':
    case '提升連鎖':
      return globalFlag(szData, team, tar, debug);
    case '心眼':
      return mindRelative(szData, team, debug);
    case '戰鬥結束後HP回復':
      return recoverRelative(szData, team, debug);
    case 'HP‧攻擊力反轉':
    case '九死一生':
    case '更換精靈':
    case '技能無效化':
      return conditionFlag(szData, team, tar, debug);
    case '答題技能強化':
    case '特殊技能強化':
      return skillRelative(szData, team, tar, debug);
    case '特殊效果':
      return activeSkill(szData, team, tar);
    default:
      return [];
  }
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

  const members = team.map((slot, tar) => ({
    present: !!slot.id,
    prop: slot.prop ?? '',
    prop2: slot.prop2 ?? '',
    breed: slot.breed ?? '',
    exasMode: !!slot.exasMode,
    legend: !!slot.legend && tar !== HELPER,
    ssTypes: [slot.ssData?.type, slot.ss2Data?.type].filter(Boolean),
    senzais: [...slot.sz, ...slot.exs].map(({ name, info, isLegend }) => {
      const text = info || name;
      const { effects, leftover } = parseCached(text);
      if (isStatLike(leftover)) errorSenzai.push(`${name}: ${text}`);
      // L 潛能 hold only in 傳奇型態, which senzaiStats decides per slot.
      const legendOnly = isLegend
        ? effects.map((effect) => ({ ...effect, when: [...effect.when, { legend: true }] }))
        : effects;
      return { name, effects: legendOnly };
    }),
  }));

  team.forEach((slot, tar) => {
    const active = [...slot.sz, ...slot.exs]
      .filter((szData) => !szData.isLegend || members[tar].legend);
    active.forEach((szData) => {
      const updatedSzData = szData.info.length !== 0 ? szData : { ...szData, info: szData.name };
      try {
        senzaiFlags(updatedSzData, team, tar, debug).forEach((flag) => {
          Object.entries(flag).forEach(([key, value]) => {
            if (typeof value === 'undefined' || Number.isNaN(value)) {
              throw new Error(`NaN Value Appeared in key: ${key}`);
            }
          });
          if (flag.global) globalFlagList.push({ ...flag, owner: tar });
          else certainFlags.push({ ...flag, owner: tar, source: updatedSzData.info });
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error(`Parsing error on senzai ${updatedSzData.name}(${updatedSzData.info}): ${e}`);
        errorSenzai.push(`${updatedSzData.name}: ${updatedSzData.info}`);
      }
    });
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
