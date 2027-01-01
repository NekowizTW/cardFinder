import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  decode, encode, moveCrystal, swapSlots,
  /* eslint-disable-next-line import-x/extensions -- Node's test runner needs the extensions */
} from './utils.js';

const ids = (code) => decode(code).teamSlot.map(({ id }) => id);

test('an emptied middle slot keeps the members after it in place', () => {
  const team = decode('T13572T13258T802503');
  team.teamSlot[1].id = '-1';
  const code = encode(team);
  assert.equal(code, 'T13572T0T802503');
  assert.deepEqual(ids(code), ['13572', '-1', '802503', '-1', '-1']);
});

test('an empty leader slot keeps the next member out of the leader slot', () => {
  assert.deepEqual(ids('T0T13258'), ['-1', '13258', '-1', '-1', '-1']);
});

test('trailing empty slots are left out of the code', () => {
  const team = decode('T13572T13258');
  team.teamSlot[1].id = '-1';
  assert.equal(encode(team), 'T13572');
  team.teamSlot[0].id = '-1';
  assert.equal(encode(team), '');
});

test('codes without empty slots are unchanged', () => {
  const code = 'T13572M392E128E512T13258M194E202E287T802503M196E179E1177'
    + 'T15512M200E592E1432T803244M200E237E670';
  assert.equal(encode(decode(code)), code);
});

test('swapping two members moves every setting with the card', () => {
  const team = decode('T13572M392XB0GE128T13258M194');
  const { teamSlot } = swapSlots(team, 0, 1);
  assert.equal(encode({ ...team, teamSlot }), 'T13258M194T13572M392XB0GE128');
});

test('a member moved to the helper slot loses EX-AS, 羈絆 and legend', () => {
  const team = decode('T13572M392XB0GE128T13258');
  const swapped = swapSlots(team, 0, 5);
  assert.equal(encode({ ...team, ...swapped }), 'T0T13258H13572M392E128');
});

test('a helper moved into the team gets the member defaults', () => {
  const team = decode('T13572T13258H802503M200S8E592');
  const swapped = swapSlots(team, 5, 1);
  assert.deepEqual(swapped.teamSlot[1], {
    id: '802503', szSlot: 8, mana: 200, exs: ['592'], exas: false, bond: true, legend: false,
  });
  assert.equal(encode({ ...team, ...swapped }), 'T13572T802503M200S8E592H13258');
});

test('every kind of 大結晶 name survives the round trip', () => {
  const names = ['大家的艾瑞斯S1', 'GUARDIANSS1', 'U‧艾瑞斯S1', '庫西（自製）A+2', '庫西（自製貫鐵）S6'];
  names.forEach((leaderEX) => {
    const code = `L${leaderEX}T13572M200E128H803244`;
    const team = decode(code);
    assert.equal(team.leaderEX, leaderEX);
    assert.equal(team.teamSlot[0].id, '13572');
    assert.equal(team.helperSlot.id, '803244');
    assert.equal(encode(team), code);
  });
});

test('a code with only a 大結晶 keeps it', () => {
  assert.equal(decode('LGUARDIANSS1').leaderEX, 'GUARDIANSS1');
});

const crystalsOf = (team) => [...team.teamSlot, team.helperSlot].map(({ exs }) => exs);

test('a 結晶 dropped on another 結晶 trades places with it', () => {
  const team = decode('T13572E128E512T13258E202E287E179');
  const moved = moveCrystal(team, { slot: 0, index: 1 }, { slot: 1, index: 2 });
  assert.deepEqual(crystalsOf(moved).slice(0, 2), [['128', '179'], ['202', '287', '512']]);
});

test('a 結晶 dropped on a free place moves to the end of that member', () => {
  const team = decode('T13572E128E512T13258E202');
  const moved = moveCrystal(team, { slot: 0, index: 0 }, { slot: 1, index: null });
  assert.deepEqual(crystalsOf(moved).slice(0, 2), [['512'], ['202', '128']]);
});

test('the helper gives and takes 結晶 like a member', () => {
  const team = decode('T13572E128H13258E202');
  const moved = moveCrystal(team, { slot: 5, index: 0 }, { slot: 0, index: 0 });
  assert.equal(encode(moved), 'T13572E202H13258E128');
});

test('a member with 3 結晶 takes no fourth', () => {
  const team = decode('T13572E128T13258E202E287E179');
  const moved = moveCrystal(team, { slot: 0, index: 0 }, { slot: 1, index: null });
  assert.deepEqual(crystalsOf(moved), crystalsOf(team));
});
