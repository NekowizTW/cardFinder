import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable import-x/extensions -- Node's test runner needs the extensions */
import { calculateSenzaiStats, onlyInLegend } from './senzaiStats.js';
import { parseSenzaiEffects } from '../senzaiEffects.js';
/* eslint-enable import-x/extensions */

const member = (prop, prop2 = '', breed = '戰士', infos = [], extra = {}) => ({
  present: true,
  prop,
  prop2,
  breed,
  exasMode: false,
  ssTypes: [],
  senzais: infos.map((info) => ({ name: info, effects: parseSenzaiEffects(info).effects })),
  ...extra,
});
const empty = () => ({ ...member(''), present: false });
const team = (...slots) => [...slots, ...Array(6 - slots.length).fill(null).map(empty)];
const atkOf = (result) => result.calculated.map(({ atk }) => atk);

test('ally buff reaches matching members, leader bonus only when the owner leads', () => {
  const buff = '火屬性隊友的攻擊力上升300點，若為隊長時又再提升300點';
  const asLeader = calculateSenzaiStats(
    team(member('火', '', '戰士', [buff]), member('火'), member('水')),
  );
  assert.deepEqual(atkOf(asLeader), [600, 600, 0, 0, 0, 0]);

  const asMember = calculateSenzaiStats(
    team(member('火'), member('火', '', '戰士', [buff]), member('水')),
  );
  assert.deepEqual(atkOf(asMember), [300, 300, 0, 0, 0, 0]);
});

test('helper counts only with withHelper, as giver and as receiver', () => {
  const slots = team(member('火', '', '戰士', ['隊友的攻擊力上升100點']), member('水'));
  slots[5] = member('雷', '', '術士', ['隊友的HP上升500點']);

  const screen = calculateSenzaiStats(slots, { withHelper: false });
  assert.deepEqual(atkOf(screen), [100, 100, 0, 0, 0, 0]);
  assert.equal(screen.calculated[0].hp, 0);

  const quest = calculateSenzaiStats(slots, { withHelper: true });
  assert.deepEqual(atkOf(quest), [100, 100, 0, 0, 0, 100]);
  assert.deepEqual(quest.calculated.map(({ hp }) => hp), [500, 500, 0, 0, 0, 500]);
});

test('breed, sub attribute, pure attribute and mode filters', () => {
  const slots = team(
    member('火', '', '神族', ['神族、戰士的攻擊力上升100點', '複屬性為水屬性的隊友攻擊力上升10點']),
    member('火', '水', '戰士', ['純屬性「火」全體隊友的攻擊力上升1點']),
    member('水', '', '魔族', ['EX-AS型態的全體隊友HP上升7點'], { exasMode: true }),
  );
  const result = calculateSenzaiStats(slots);
  assert.deepEqual(atkOf(result), [101, 110, 0, 0, 0, 0]);
  assert.deepEqual(result.calculated.map(({ hp }) => hp), [0, 0, 7, 0, 0, 0]);

  // Crystals put the amount right after 攻擊力, with no 上升.
  const crystal = calculateSenzaiStats(team(
    member('火', '', '神族', ['提升種族為神族的全體隊友攻擊力500點']),
    member('水', '', '亞人', ['提升種族為亞人、物質全體隊友的攻擊力300點']),
    member('雷', '', '物質'),
  ));
  assert.deepEqual(atkOf(crystal), [500, 300, 300, 0, 0, 0]);
});

test('undecidable conditions are listed, not summed; legend decides 傳奇型態時', () => {
  const slots = team(member('火', '', '戰士', ['僅於一般地區提升500點攻擊力', '傳奇型態時隊友的攻擊力上升200點']));

  const normal = calculateSenzaiStats(slots);
  assert.equal(normal.calculated[0].atk, 0);
  assert.deepEqual(normal.conditional.map(({ reasons }) => reasons[0]), ['僅於一般地區', '傳奇型態時']);

  slots[0] = { ...slots[0], legend: true };
  const legend = calculateSenzaiStats(slots);
  assert.equal(legend.calculated[0].atk, 200);
  assert.equal(legend.conditional.length, 1);
});

test('attribute-count tiers add up to the reached tier', () => {
  const tiered = '根據隊伍中包含的屬性數量，提升火屬性全體隊友的攻擊力（1個以上：100，3個以上：250，5個：500）';
  const threeProps = team(member('火', '光', '戰士', [tiered]), member('水'));
  assert.equal(calculateSenzaiStats(threeProps).calculated[0].atk, 250);
});

test('a quick skill naming one SS shortens only that SS', () => {
  const crate = '縮短特殊技能「解除效果」、「解除效果大魔術」發動回合數1回合';
  const slots = team(member('火', '闇', '亞人', [crate], {
    ssTypes: ['技能充填‧連', '解除效果大魔術(全體)【防禦＆阻隔傷害】'],
  }));
  const [card] = calculateSenzaiStats(slots).calculated;
  assert.equal(card.cdf, 0);
  assert.deepEqual(card.skillCd, [{ cdf: 0, cds: 0 }, { cdf: -1, cds: -1 }]);

  const other = team(member('火', '闇', '亞人', [crate], { ssTypes: ['強化精靈'] }));
  assert.deepEqual(calculateSenzaiStats(other).calculated[0].skillCd[0], { cdf: 0, cds: 0 });
});

test('cost, quick skill, damage multipliers add up, reduction is per card and capped', () => {
  const slots = team(member('火', '', '戰士', [
    '減少300HP，隊伍COST-15',
    '縮短首次發動特殊技能回合數2回合',
    '將給予敵方的傷害變為1.1倍，並減少500點HP',
    '將給予敵方的傷害變為1.2倍，並增加500點HP',
    '減輕60%火屬性傷害',
    '減輕50%火、水屬性傷害',
    '減輕500點全屬性傷害',
  ]), member('水'));
  const { calculated: [leader, second] } = calculateSenzaiStats(slots);
  assert.equal(leader.cost, -15);
  assert.equal(leader.cdf, -2);
  assert.equal(leader.hp, -300);
  assert.ok(Math.abs(leader.damage - 1.3) < 1e-9);
  assert.deepEqual(leader.reduce.props.火, { '%': 100, 點: 500 });
  assert.deepEqual(leader.reduce.props.水, { '%': 50, 點: 500 });
  assert.deepEqual(second.reduce, { props: {}, breeds: {} });
});

test('HP‧攻擊力反轉 marks only its owner', () => {
  const slots = team(member('火', '', '戰士', ['HP與攻擊力的值對調（潛在能力的上升值不會對調)，隊伍COST-20']), member('水'));
  const { calculated } = calculateSenzaiStats(slots);
  const swapAndCost = calculated.slice(0, 2).map(({ swap, cost }) => [swap, cost]);
  assert.deepEqual(swapAndCost, [[true, -20], [false, 0]]);
});

test('in-battle clauses are listed as notes next to the stat they come with', () => {
  const info = '傳奇型態時攻擊力上升2000點、所承受傷害變為1.5倍、無法受到回復';
  const slots = team(member('火', '', '戰士', [info], { legend: true }));
  const { calculated, conditional } = calculateSenzaiStats(slots);
  assert.equal(calculated[0].atk, 2000);
  assert.deepEqual(conditional.map(({ effect }) => effect.text), ['所承受傷害變為1.5倍', '無法受到回復']);
});

test('傳奇型態 is per member: only owners in it count, the helper never does', () => {
  const buff = '傳奇型態時隊友的攻擊力上升200點';
  const slots = team(
    member('火', '', '戰士', [buff], { legend: true }),
    member('火', '', '戰士', [buff]),
  );
  assert.deepEqual(atkOf(calculateSenzaiStats(slots)), [200, 200, 0, 0, 0, 0]);
});

test('a helper is never in 傳奇型態 from the team screen', () => {
  const slots = team(member('火'));
  slots[5] = member('火', '', '戰士', ['傳奇型態時隊友的攻擊力上升200點']);
  const { calculated, conditional } = calculateSenzaiStats(slots, { withHelper: true });
  assert.equal(calculated[0].atk, 0);
  assert.match(conditional[0].reasons[0], /援助者倒下替補/);
});

test('crystal bonus for its bearer as leader or helper', () => {
  const crystal = '提升隊伍中術士種族的全體隊友150點攻擊力，裝備此結晶之精靈若為隊長或援助者，則攻擊力上升300點';
  const leader = calculateSenzaiStats(
    team(member('火', '', '術士', [crystal]), member('水', '', '術士')),
  );
  assert.deepEqual(atkOf(leader), [450, 150, 0, 0, 0, 0]);
  const second = calculateSenzaiStats(
    team(member('水', '', '術士'), member('火', '', '術士', [crystal])),
  );
  assert.deepEqual(atkOf(second), [150, 150, 0, 0, 0, 0]);
});

test('a 傳奇型態 trigger with no stat is still listed as an in-battle effect', () => {
  const slots = team(member('火', '', '戰士', ['傳奇型態時使300以下的全屬性傷害失效4回合']));
  const { conditional } = calculateSenzaiStats(slots);
  assert.deepEqual(conditional.map(({ effect, reasons }) => [effect.text, reasons]), [
    ['使300以下的全屬性傷害失效4回合', ['戰鬥中效果', '傳奇型態時']],
  ]);
});

test('an L 潛能 that already starts with 傳奇型態時 is tagged 傳奇型態時 once', () => {
  const info = '傳奇型態時可任意變身，並使能力變化（解答1題後可任意解除變身，解除變身後無法立刻變身）';
  const lSenzai = { name: '變身', effects: parseSenzaiEffects(info).effects.map(onlyInLegend) };
  const slots = team({ ...member('火'), senzais: [lSenzai] });
  const { conditional } = calculateSenzaiStats(slots);
  assert.deepEqual(conditional.map(({ reasons }) => reasons), [['戰鬥中效果', '傳奇型態時']]);
});
