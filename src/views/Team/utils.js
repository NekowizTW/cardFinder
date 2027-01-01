import PropTypes from 'prop-types';

export const SlotDataFormat = PropTypes.shape({
  idx: PropTypes.number,
  id: PropTypes.string,
  exas: PropTypes.bool,
  bond: PropTypes.bool,
  legend: PropTypes.bool,
  szSlot: PropTypes.number,
  mana: PropTypes.number,
  exs: PropTypes.arrayOf(PropTypes.string),
});

export const SenzaiSummandFormat = PropTypes.shape({
  hp: PropTypes.number,
  atk: PropTypes.number,
  cost: PropTypes.number,
  cdf: PropTypes.number,
  cds: PropTypes.number,
  damage: PropTypes.number,
  swap: PropTypes.bool,
});

// 羈絆 lowers only the card's own COST to 80%, rounded up. Each crystal then adds its
// attachCost, and the 潛能 COST reductions apply on top.
export function slotCost(card, { bond = true, exs = [] } = {}, senzaiCost = 0, exCards = []) {
  if (!card.id) return 0;
  const base = Number.parseInt(card.cost, 10);
  const crystals = exs.reduce((sum, exId) => {
    const attach = Number.parseInt(exCards.find(({ id }) => id === exId)?.attachCost, 10);
    return sum + (Number.isNaN(attach) ? 0 : attach);
  }, 0);
  return (bond ? Math.ceil(base * 0.8) : base) + crystals + senzaiCost;
}

// A 結晶 whose attachCost the wiki data lacks makes the slot's COST a lower bound, not a value.
export function crystalCostUnknown({ exs = [] }, exCards = []) {
  return exs.some((exId) => {
    const exCard = exCards.find(({ id }) => id === exId);
    return !exCard || Number.isNaN(Number.parseInt(exCard.attachCost, 10));
  });
}

// The numbers one slot shows: base stats plus mana, then its 潛能 summand, and the CD of each SS.
export function slotStats(card, senzaiSummand, slotData, exCards) {
  const mana = card.id ? slotData.mana : 0;

  // HP‧攻擊力反轉 swaps the base values (mana included); the 潛能 bonuses stay where they are.
  const baseHp = Number.parseInt(card.max_hp, 10) + mana;
  const baseAtk = Number.parseInt(card.max_atk, 10) + mana;
  const [hp, atk] = senzaiSummand.swap ? [baseAtk, baseHp] : [baseHp, baseAtk];
  const cdf = [];
  const cds = [];
  [card.ssData, card.ss2Data].forEach((ss, i) => {
    if (!ss?.turn) return;
    const own = senzaiSummand.skillCd?.[i] ?? { cdf: 0, cds: 0 };
    cdf.push(Math.max(0, ss.cdf + senzaiSummand.cdf + own.cdf));
    cds.push(Math.max(0, ss.cds + senzaiSummand.cds + own.cds));
  });

  return {
    hp: Math.max(hp + senzaiSummand.hp, card.id ? 1 : 0),
    atk: Math.max(atk + senzaiSummand.atk, 0),
    damage: senzaiSummand.damage ?? 1,
    cost: slotCost(card, slotData, senzaiSummand.cost, exCards),
    cdf,
    cds,
  };
}

// A card has a 傳奇型態 when it is an L or LtoL card, carries L 潛能, or has a condition for
// entering it.
export const canEnterLegend = (card) => ['L', 'LtoL'].includes(card.rank)
  || card.senzaiLArr?.length > 0 || !!card.EXASData?.condition;

export const EMPTY_SUMMAND = {
  hp: 0, atk: 0, cost: 0, cdf: 0, cds: 0, damage: 1, swap: false,
};

export const clamp = (value, { min, max }) => Math.min(Math.max(value, min), max);

export const SLOT_LABELS = ['隊長', '隊員2', '隊員3', '隊員4', '隊員5', '援助者'];

const MEMBER_DEFAULTS = { exas: false, bond: true, legend: false };

// Slots 0-4 are the leader and members, 5 is the helper. A helper never has EX-AS or 羈絆, and
// its legend state never applies, so those settings drop on the way in and reset on the way out.
export function swapSlots({ teamSlot, helperSlot }, a, b) {
  const slots = [...teamSlot, helperSlot];
  [slots[a], slots[b]] = [slots[b], slots[a]];
  const {
    exas, bond, legend, ...helper
  } = slots[5];
  return {
    teamSlot: slots.slice(0, 5).map((slot) => ({ ...MEMBER_DEFAULTS, ...slot })),
    helperSlot: helper,
  };
}

export const MAX_CRYSTALS = 3;
// Where a 結晶 put on a member with count 結晶 goes: a free place (null), or over the last one
// when all are taken, as in the game.
export const crystalPlaceFor = (count) => (count < MAX_CRYSTALS ? null : MAX_CRYSTALS - 1);
// Where the site's side menu folds away; the team panel then moves its pickers to a drawer.
export const NARROW_SCREEN = '(max-width: 47.99em)';
// A finger, not a mouse, is the main pointer: there a tap previews what a click would apply.
export const COARSE_POINTER = '(pointer: coarse)';

// Moves the 結晶 at from { slot, index } to another slot, 5 being the helper. A to.index trades
// places with the 結晶 there; a null to.index appends it, unless that slot is full.
export function moveCrystal({ teamSlot, helperSlot }, from, to) {
  const slots = [...teamSlot, helperSlot];
  const source = slots[from.slot].exs;
  const target = slots[to.slot].exs;
  const moving = source[from.index];
  if (from.slot === to.slot || (to.index === null && target.length >= MAX_CRYSTALS)) {
    return { teamSlot, helperSlot };
  }
  slots[from.slot] = {
    ...slots[from.slot],
    exs: to.index === null
      ? source.filter((_, i) => i !== from.index)
      : source.with(from.index, target[to.index]),
  };
  slots[to.slot] = {
    ...slots[to.slot],
    exs: to.index === null ? [...target, moving] : target.with(to.index, moving),
  };
  return { teamSlot: slots.slice(0, 5), helperSlot: slots[5] };
}

/**
 * Decodes a serialized code into a team configuration object.
 *
 * @param {string} code - The serialized code to decode.
 * @returns {{
*   leaderEX: string,
*   teamSlot: Array<{
*     id: string,
*     exas: boolean,
*     szSlot: number,
*     mana: number,
*     exs: string[]
*   }>,
*   helperSlot: {
*     id: string,
*     szSlot: number,
*     mana: number,
*     exs: string[]
*   }
* }} - The decoded team configuration.
* @example
* const code = 'LLeaderEXA1T123M50S8XEAEE';
* const team = decode(code);
* console.log(team);
* // Output:
* // {
* //   leaderEX: 'LeaderEX',
* //   teamSlot: [
* //     { id: 123, exas: true, szSlot: 8, mana: 50, ex: ['A', 'E', 'E'] },
* //     // ... other team members
* //   ],
* //   helperSlot: { id: -1, szSlot: 10, mana: 0, ex: [] }
* // }
*/
export function decode(code) {
  // encode writes the 大結晶 first, so its name is whatever comes before the first member.
  const reLead = /^L(.+?)(?=T\d|H\d|$)/;
  const reTeam = /(T\d+)(M\d+)?(S\d+)?(X)?(B0)?(G)?(E\d+)?(E\d+)?(E\d+)?/gm;
  const reHelp = /(H\d+)(M\d+)?(S\d+)?(E\d+)?(E\d+)?(E\d+)?/;
  const team = {
    leaderEX: '',
    teamSlot: Array.from(
      { length: 5 },
      () => ({
        id: '-1', exas: false, bond: true, legend: false, szSlot: 10, mana: 200, exs: [],
      }),
    ),
    helperSlot: {
      id: '-1', szSlot: 10, mana: 200, exs: [],
    },
  };

  // grab leaderEX
  const [, leaderEX] = reLead.exec(code) || [];
  if (leaderEX) team.leaderEX = leaderEX;

  // grab team
  let teamIndex = 0;
  code.replace(reTeam, (match, id, mana, szSlot, exas, noBond, legend, ...ex) => {
    // T0 is an empty slot, kept so the members after it stay in place.
    if (teamIndex < 5 && id !== 'T0') {
      team.teamSlot[teamIndex].id = id.substring(1);
      team.teamSlot[teamIndex].mana = mana
        ? clamp(Number.parseInt(mana.substring(1), 10), { min: 0, max: 400 })
        : 0;
      team.teamSlot[teamIndex].szSlot = szSlot
        ? clamp(Number.parseInt(szSlot.substring(1), 10), { min: 0, max: 10 })
        : 10;
      team.teamSlot[teamIndex].exas = exas !== undefined;
      team.teamSlot[teamIndex].bond = noBond === undefined;
      team.teamSlot[teamIndex].legend = legend !== undefined;
      team.teamSlot[teamIndex].exs = ex
        .slice(0, 3)
        .filter((e) => e)
        .map((e) => e.substring(1));
    }
    teamIndex += 1;
    return match;
  });

  // grab helper
  code.replace(reHelp, (match, id, mana, szSlot, ...ex) => {
    team.helperSlot.id = id.substring(1);
    team.helperSlot.mana = mana
      ? clamp(Number.parseInt(mana.substring(1), 10), { min: 0, max: 400 })
      : 0;
    team.helperSlot.szSlot = szSlot
      ? clamp(Number.parseInt(szSlot.substring(1), 10), { min: 0, max: 10 })
      : 10;
    team.helperSlot.exs = ex.slice(0, 3).filter((e) => e).map((e) => e.substring(1));
    return match;
  });

  // console.log(team);
  return team;
}

/**
 * Encodes a team configuration object into a serialized code.
 *
 * @param {{
*   leaderEX: string,
*   teamSlot: Array<{
*     id: string,
*     exas: boolean,
*     szSlot: number,
*     mana: number,
*     ex: string[]
*   }>,
*   helperSlot: {
*     id: string,
*     szSlot: number,
*     mana: number,
*     ex: string[]
*   }
* }} team - The team configuration object to encode.
* @returns {string} - The serialized code.
* @example
* const team = {
*   leaderEX: 'LeaderEX',
*   teamSlot: [
*     { id: 123, exas: true, szSlot: 8, mana: 50, ex: ['A', 'E', 'E'] },
*     // ... other team members
*   ],
*   helperSlot: { id: -1, szSlot: 10, mana: 0, ex: [] }
* };
* const code = encode(team);
* console.log(code);
* // Output: 'LLeaderEXA1T123M50S8XEAEE'
*/
export function encode(team) {
  const encodeEx = (ex) => (ex !== undefined ? `E${ex}` : '');

  const encodeTeamMember = (teammate) => {
    if (teammate.id === '-1') return 'T0';

    return `T${teammate.id}${
      teammate.mana !== 0 ? `M${teammate.mana}` : ''
    }${teammate.szSlot !== 10 ? `S${teammate.szSlot}` : ''
    }${teammate.exas ? 'X' : ''
    }${teammate.bond === false ? 'B0' : ''
    }${teammate.legend ? 'G' : ''
    }${teammate.exs.map(encodeEx).join('')}`;
  };

  const encodeHelper = (helper) => {
    if (helper.id === '-1') return '';

    return `H${helper.id}${
      helper.mana !== 0 ? `M${helper.mana}` : ''
    }${helper.szSlot !== 10 ? `S${helper.szSlot}` : ''
    }${helper.exs.map(encodeEx).join('')}`;
  };

  const members = team.teamSlot.map(encodeTeamMember);
  while (members.at(-1) === 'T0') members.pop();

  const code = [
    team.leaderEX ? `L${team.leaderEX}` : '',
    ...members,
    encodeHelper(team.helperSlot),
  ].join('');

  return code;
}
