import {
  bracketParts,
  fetchValFromInfo,
  infoRegexChecker,
  initFlag,
  logDebug,
  mutualInput,
  removeUndefinedProp,
  strToInt,
} from './utils';

const conditionalFlagList = [
  {
    name: 'escape from death',
    regex: /剩餘HP在\d+%以上時，即使遭受致命傷害，也有\d+%的機率存活/,
    handler: ({ info }, team, tar) => {
      const flag = initFlag(team.length, 'deathEscape');
      flag.target[tar] = true;
      flag.deathEscape = {
        condition: strToInt(fetchValFromInfo(info, /剩餘HP在(\d+)%以上/)),
        probability: strToInt(fetchValFromInfo(info, /(\d+)%的機率存活/)),
      };
      return flag;
    },
  },
  {
    name: 'swap hp and atk',
    regex: /HP與攻擊力的值對調/,
    handler: (_, team, tar) => {
      const flag = initFlag(team.length, 'HPATKSwap');
      flag.target[tar] = true;
      flag.HPATKSwap = true;
      return flag;
    },
  },
  {
    name: 'swap team member and helper',
    regex: /更換為候補清單中的精靈/,
    handler: ({ info }, team, tar) => {
      const flag = initFlag(team.length, 'memberChange');
      flag.target[tar] = true;
      flag.memberChange = info.includes('自動') ? 'auto' : 'manual';
      return flag;
    },
  },
  {
    name: 'defend from enermy status skill',
    regex: /使敵方技能的?(\S+?)失效/,
    handler: ({ info }, team, tar) => {
      const flag = initFlag(team.length, 'skillDefense');
      flag.target[tar] = true;
      // 「特殊技能、答題技能封印」 and 「特殊‧答題技能封印」 leave 封印 off the first item.
      flag.skillDefense = fetchValFromInfo(info, /使敵方技能的?(\S+?)失效/)
        .split(/[、‧]/)
        .map((item) => (/^(特殊|答題)(技能)?$/.test(item) ? `${item.slice(0, 2)}技能封印` : item));
      return flag;
    },
  },
  {
    name: 'defend from enermy pass turn skill',
    regex: /使強制前進失效/,
    handler: (_, team, tar) => {
      const flag = initFlag(team.length, 'skillDefense');
      flag.target[tar] = true;
      flag.skillDefense = ['強制前進'];
      return flag;
    },
  },
];

export function conditionFlag(szData, team, tar, debug = false) {
  const flagArr = conditionalFlagList.map(({ name, regex, handler }) => {
    if (!regex.test(szData.info)) return { name, flag: undefined };

    const flag = handler(szData, team, tar);

    logDebug(`conditionFlag/${name}`, flag, debug);

    return { name, flag };
  });
  const statistics = flagArr
    .map(({ flag }) => flag)
    .filter((flag) => !!flag)
    .flatMap((flag) => (Array.isArray(flag) ? flag : [flag]));

  logDebug('conditionFlag/statistics', { szData, team, statistics }, debug);

  return statistics;
}

// 「（處於傳奇模式狀態時可任意發動）」: a once-per-quest skill tapped in 傳奇型態.
const LEGEND_SKILL = /[（(]處於傳奇(?:模式|型態)狀態時可任意發動[）)]/;

// A skill the player uses by tapping the card once its 【條件】 holds: 「…時可發動」.
export function activeSkill({ name, info, filename }, team, tar) {
  if (LEGEND_SKILL.test(info)) {
    const flag = initFlag(team.length, 'activeSkill');
    flag.target[tar] = true;
    flag.activeSkill = {
      name, image: filename, effect: info.replace(LEGEND_SKILL, ''), condition: '傳奇型態時',
    };
    return [flag];
  }
  if (!/【條件】[^/]*時可發動/.test(info)) return [];
  const parts = bracketParts(info);
  const modeEffect = parts[team[tar].exasMode ? 'EX-AS型態時效果' : '特殊技能型態時效果'];
  const flag = initFlag(team.length, 'activeSkill');
  flag.target[tar] = true;
  flag.activeSkill = {
    name,
    image: filename,
    effect: parts.效果 ?? modeEffect,
    races: parts.目標種族,
    condition: parts.條件.replace(/時可發動.*$/, ''),
  };
  return [flag];
}

const hasAsType = (card, asType) => card.asData.type.split(/[・‧]+/).includes(asType);

const asRelativeList = [
  {
    name: 'as skill enhance',
    regex: /答題技能「\S+」的效果值上升\d+點/,
    handler: ({ ratio, const: val }, team, tar) => {
      const flag = initFlag(team.length, 'asUp');
      flag.target[tar] = true;
      flag.asUp = {
        type: team[tar].asData.type,
        ratio: strToInt(ratio),
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    // Newer wording names the AS by its type alone: 「連擊傷害的效果值上升500點」, 「AS「連鎖攻擊」…」.
    name: 'as skill enhance (named by type)',
    regex: /^(?:AS「[^」]+」|[^「」]+)的效果值上升\d+點$/,
    handler: ({ info, ratio, const: val }, team, tar) => {
      const subject = info.replace(/^AS「/, '');
      const { type } = team[tar].asData;
      if (!type.split(/[・‧]+/).some((asType) => subject.startsWith(asType))) return undefined;

      const flag = initFlag(team.length, 'asUp');
      flag.target[tar] = true;
      flag.asUp = { type, ratio: strToInt(ratio), const: strToInt(val) };
      return flag;
    },
  },
  {
    name: 'as skill enhance (only for prop2 enhance)',
    regex: /答題技能「強化複屬性攻擊」之對於複屬性效果值上升\d+點/,
    handler: ({ ratio }, team, tar) => {
      if (team[tar].asData.type !== '強化複屬性攻擊') return undefined;

      const flag = initFlag(team.length, 'asUp');
      flag.target[tar] = true;
      flag.asUp = {
        type: team[tar].asData.type,
        ratio: strToInt(ratio),
      };
      return flag;
    },
  },
  {
    name: 'as skill enhance (add times on combo)',
    regex: /^(?:答題技能「連擊」的)?連擊數增加\d+$/,
    handler: ({ const: val }, team, tar) => {
      if (!hasAsType(team[tar], '連擊')) return undefined;

      const flag = initFlag(team.length, 'asUp');
      flag.target[tar] = true;
      flag.asUp = {
        type: team[tar].asData.type,
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'as skill enhance (add range on gamble)',
    regex: /答題技能「賭博攻擊」之效果/,
    handler: ({ ratio1, ratio2 }, team, tar) => {
      if (!hasAsType(team[tar], '賭博攻擊')) return undefined;

      const flag = initFlag(team.length, 'asUp');
      flag.target[tar] = true;
      flag.asUp = {
        type: team[tar].asData.type,
        ratio: [
          Number.parseInt(ratio1, 10),
          Number.parseInt(ratio2, 10),
        ].sort((a, b) => a - b),
      };
      return flag;
    },
  },
];

const ssRelativeList = [
  {
    name: 'ss skill enhance',
    regex: [
      /特殊技能「\S+」的((初期)|(特效)|(持續)|(弱化)|(傷害上升))?((效果值)|(傷害)|(傷害效果值))(上升|下降)(精靈數x)?\d+(點|%)/,
      /特殊技能「\S+」的(\S)屬性(傷害)?效果值上升\d+點/,
      /特殊技能「\S+」的(效果|強化傷害)上限值上升\d+點/,
      /特殊技能「\S+」的封印延長\d+回合，效果值上升精靈數x\d+點/,
      /特殊技能「\S+」的阻隔效果提升\d+/,
    ],
    handler: ({
      info, ratio, ratio1, ratio2, const: val, const1: val1, const2: val2,
    }, team, tar) => {
      if (!info.includes(`「${team[tar].ssData.type}」`)) return undefined;

      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
      };
      // 第一效果值(ratio): const1, ratio1, ratio
      if (ratio1 !== undefined) {
        flag.ssUp.ratio = strToInt(ratio1);
      } else if (val1 !== undefined) {
        flag.ssUp.ratio = strToInt(val1);
      } else {
        flag.ssUp.ratio = strToInt(ratio);
      }
      // 效果值(ratio), 連擊/持續回合(const)
      if (val !== undefined) {
        flag.ssUp.const = strToInt(val);
      }
      // 效果值(const1), 持續回合(const2)
      if (val2 !== undefined) {
        flag.ssUp.const = strToInt(val2);
      }
      // 自我犧牲魔術 (效果值紀錄至ratio, 自傷紀錄至const)
      if (team[tar].ssData.type === '自我犧牲魔術') {
        flag.ssUp.const = flag.ssUp.ratio;
        flag.ssUp.ratio = strToInt(
          fetchValFromInfo(info, /效果值上升(\d+)點/),
        );
      }
      // 炸裂大魔術 (旁邊效果值紀錄至const)
      if (team[tar].ssData.type === '炸裂大魔術') {
        flag.ssUp.const = strToInt(ratio2);
      }
      // 提昇 (效果值紀錄至ratio, 自傷紀錄至const)
      if (team[tar].ssData.type === '提昇') {
        [flag.ssUp.ratio, flag.ssUp.const] = [flag.ssUp.const, flag.ssUp.ratio];
      }
      // 反動大魔術 (封印延長紀錄至const)
      if (team[tar].ssData.type.indexOf('反動大魔術')) {
        flag.ssUp.const = strToInt(
          fetchValFromInfo(info, /封印延長(\d+)回合/),
        );
      }
      // 特定屬性加成
      if (/裝備此結晶之精靈的主屬性若為\S屬性/.test(info)) {
        const elmts = fetchValFromInfo(info, /主屬性若為(\S)屬性/);
        if (elmts === team[tar].prop) {
          flag.ssUp.const = strToInt(ratio1) + strToInt(ratio2);
        }
      }
      return flag;
    },
  },
  {
    name: 'ss skill enhance (combo)',
    regex: /特殊技能「\S+」的連擊數增加\d+/,
    handler: ({ info, const: val }, team, tar) => {
      if (!info.includes(`「${team[tar].ssData.type}」`)) return undefined;

      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (during turn)',
    regex: /特殊技能「\S+」的(強化傷害)持續回合數增加\d+/,
    handler: ({ const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (蓄積解放大魔術)',
    regex: /特殊技能「蓄積解放大魔術‧\S」/,
    handler: ({ info, ratio, const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = removeUndefinedProp({
        type: team[tar].ssData.type,
        ratio: ratio ? strToInt(val) : undefined,
        const: /任務開始時/.test(info) ? strToInt(fetchValFromInfo(info, /(\d+)％/)) : undefined,
      });
      return flag;
    },
  },
  {
    name: 'ss skill enhance (賦予雙重AS)',
    regex: /特殊技能「賦予雙重AS」/,
    handler: ({ info }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        ratio: strToInt(fetchValFromInfo(info, /效果值：(\d+)/)),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (強化擊破)',
    regex: /特殊技能「強化擊破」/,
    handler: ({ const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(val),
        skillDefense: ['詛咒S'], // 詛咒S: 詛咒 cannot affect some skill
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (犧牲連鎖強化)',
    regex: /特殊技能「犧牲連鎖強化」/,
    handler: ({ chain, ratio, const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        chain: strToInt(chain),
        ratio: strToInt(ratio),
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (犧牲魔術)',
    regex: /特殊技能「犧牲魔術」/,
    handler: ({ ratio }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(ratio),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (產生連結問題類型)',
    regex: /特殊技能「產生連結問題類型」/,
    handler: ({ ratio }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        ratio: strToInt(ratio),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (產生連結問題類型)',
    regex: /特殊技能「詠唱大魔術」/,
    handler: ({ const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'ss skill enhance (時限大魔術)',
    regex: /設置時限大魔術/,
    handler: ({ const: val }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        const: strToInt(val),
      };
      return flag;
    },
  },
  {
    name: 'ss skill add (賦予特殊技能「強化精靈」的效果)',
    regex: /賦予特殊技能「強化精靈」的效果/,
    handler: ({
      info, ratio, ratio1, ratio2,
    }, team, tar) => {
      const flag = initFlag(team.length, 'ssUp');
      flag.target[tar] = true;
      flag.ssUp = {
        type: team[tar].ssData.type,
        ratio: mutualInput(strToInt(ratio), strToInt(ratio1), strToInt(ratio2)),
        const: strToInt(fetchValFromInfo(info, /(\d+)回合/)),
      };
      return flag;
    },
  },
];

// The boosts one 潛能 gives the skills of the member at `tar`.
function boostsFor(szData, fullTeam, tar, debug) {
  // Boosts name an SS by its bare type, without the effects listed in 【】 or the reach in ()
  // (「解除效果大魔術」 for 「解除效果大魔術(全體)【防禦＆…】」), and may name either SS.
  const card = fullTeam[tar];
  const bareTypes = [card.ssData, card.ss2Data]
    .map((ss) => ss?.type?.replace(/【[^】]*】/g, '').replace(/\([^)]*\)$/, ''))
    .filter(Boolean);
  const ssType = bareTypes.find((type) => szData.info.includes(`「${type}」`)) ?? bareTypes[0];
  const team = fullTeam.with(tar, { ...card, ssData: { ...card.ssData, type: ssType } });
  const asTypes = team[tar].asData.type.split(/[・‧]+/);
  const asFlagArr = asRelativeList.map(({ name, regex, handler }) => {
    if (asTypes.every((asType) => !szData.info.includes(asType))) return { name, flag: undefined };
    if (!infoRegexChecker(szData.info, regex)) return { name, flag: undefined };

    const flag = handler(szData, team, tar);
    if (!flag) return { name, flag };
    flag.asUp = removeUndefinedProp(flag.asUp);

    logDebug(`skillRelative/asUp/${name}`, flag, debug);

    return { name, flag };
  });

  const ssFlagArr = ssRelativeList.map(({ name, regex, handler }) => {
    if (!szData.info.includes(`「${ssType}」`)) return { name, flag: undefined };
    if (!infoRegexChecker(szData.info, regex)) return { name, flag: undefined };

    const flag = handler(szData, team, tar);
    flag.ssUp = removeUndefinedProp(flag.ssUp);

    logDebug(`skillRelative/ssUp/${name}`, flag, debug);

    return { name, flag };
  });

  // One flag per skill and 潛能: several handlers can match one description, and one no handler
  // knows still enhances the skill it names.
  const firstOr = (flagArr, key, named) => {
    const found = flagArr.find(({ flag }) => !!flag)?.flag;
    if (found || !named) return found;
    const flag = initFlag(team.length, key);
    flag.target[tar] = true;
    flag[key] = {};
    return flag;
  };
  const ssFlag = firstOr(ssFlagArr, 'ssUp', szData.info.includes(`「${team[tar].ssData.type}」`));
  // A card in EX-AS型態 never casts its SS, so an SS boost does nothing there.
  if (ssFlag && card.exasMode) ssFlag.ssUp = { ...ssFlag.ssUp, notCast: true };
  const statistics = [
    firstOr(asFlagArr, 'asUp', asTypes.some((asType) => szData.info.includes(`「${asType}」`))),
    ssFlag,
  ].filter((flag) => !!flag);

  logDebug('skillRelative/statistics', { szData, team, statistics }, debug);

  return statistics;
}

export function skillRelative(szData, fullTeam, tar, debug = false) {
  // 「隊友的…技能」 boosts each member whose skill it names, the holder included.
  if (!szData.info.startsWith('隊友的')) return boostsFor(szData, fullTeam, tar, debug);
  return fullTeam.flatMap((card, i) => (card?.id ? boostsFor(szData, fullTeam, i, debug) : []));
}
