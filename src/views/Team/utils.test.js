import assert from 'node:assert/strict';
import { test } from 'node:test';

/* eslint-disable-next-line import-x/extensions -- Node's test runner needs the extensions */
import { decode, encode } from './utils.js';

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
