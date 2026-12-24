import React from 'react';

import PropTypes from 'prop-types';

import './styles.scss';

const SLOT_NAMES = ['隊長(1)', '隊員(2)', '隊員(3)', '隊員(4)', '隊員(5)', '援助'];
const STAT_NAMES = {
  hp: 'HP', atk: '攻擊力', cost: 'COST', cdf: '首次SS回合', cds: '再次SS回合', damage: '傷害倍率', reduce: '減輕傷害',
};

const formatReduce = ({ '%': ratio, 點: flat } = {}) => [
  ratio ? `${ratio}%` : '',
  flat ? `${flat}點` : '',
].filter(Boolean).join(' + ') || '-';

function describeTarget(to) {
  if (to.scope === 'self') return '自己';
  const parts = [
    to.mode && (to.mode === 'exas' ? 'EX-AS型態' : '特殊技能型態'),
    to.prop && `主屬性${to.prop.join('、')}`,
    to.prop2 && `複屬性${to.prop2.join('、')}`,
    to.pure && `純屬性${to.pure}`,
    to.hasSub && '有複屬性',
    to.breeds && to.breeds.join('、'),
    to.slots && '隊長或援助者',
  ].filter(Boolean);
  return parts.length ? `${parts.join('‧')}的隊友` : '全體隊友';
}

function describeValue({
  stat, value, unit, against, text,
}) {
  if (stat === 'note') return text;
  if (stat === 'swap') return 'HP與攻擊力的基礎值對調';
  if (stat === 'damage') return `${STAT_NAMES.damage}\u00a0×${value}`;
  if (stat === 'reduce') {
    return `${STAT_NAMES.reduce}（${(against.props ?? against.breeds).join('、')}）${value}${unit}`;
  }
  return `${STAT_NAMES[stat]}\u00a0${value > 0 ? '+' : ''}${value}`;
}

function ReduceTable({ calculated, slotNames }) {
  const rows = ['props', 'breeds'].flatMap((group) => [
    ...new Set(calculated.flatMap(({ reduce }) => Object.keys(reduce[group]))),
  ].map((key) => [group, key, group === 'props' ? `${key}屬性` : `${key}敵人`]));
  if (rows.length === 0) return <p>無</p>;

  return (
    <table className="pure-table pure-table-bordered">
      <thead>
        <tr>
          <th>來源</th>
          {slotNames.map((slotName) => <th key={slotName}>{slotName}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(([group, key, label]) => (
          <tr key={`${group}-${key}`}>
            <td>{label}</td>
            {slotNames.map((slotName, i) => (
              <td key={slotName}>{formatReduce(calculated[i].reduce[group][key])}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const reduceShape = PropTypes.objectOf(
  PropTypes.shape({ '%': PropTypes.number, 點: PropTypes.number }),
);
const calculatedShape = PropTypes.arrayOf(PropTypes.shape({
  reduce: PropTypes.shape({ props: reduceShape, breeds: reduceShape }),
}));

ReduceTable.propTypes = {
  calculated: calculatedShape.isRequired,
  slotNames: PropTypes.arrayOf(PropTypes.string).isRequired,
};

const describeEffect = (effect) => (effect.stat === 'note'
  ? describeValue(effect)
  : `${describeTarget(effect.to)}：${describeValue(effect)}`);

// One card per source member; inside it, one block per 潛能 with each effect and its conditions.
function ConditionalCards({ conditional }) {
  const byOwner = Map.groupBy(conditional, ({ owner }) => owner);
  return (
    <div className="conditionalCards">
      {[...byOwner].sort(([a], [b]) => a - b).map(([owner, items]) => (
        <section key={owner} className="conditionalCard">
          <h4>{SLOT_NAMES[owner]}</h4>
          {[...Map.groupBy(items, ({ name }) => name)].map(([name, effects]) => (
            <div key={name} className="conditionalSenzai">
              <p className="conditionalName">{name}</p>
              {effects.map(({ effect, reasons }, i) => (
                // eslint-disable-next-line react/no-array-index-key -- effects have no id
                <p key={i} className="conditionalEffect">
                  {reasons.map((reason) => (
                    <span key={reason} className="senzaiChip conditionChip">{reason}</span>
                  ))}
                  {describeEffect(effect)}
                </p>
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

const conditionalShape = PropTypes.arrayOf(PropTypes.shape({
  owner: PropTypes.number,
  name: PropTypes.string,
  effect: PropTypes.shape({}),
  reasons: PropTypes.arrayOf(PropTypes.string),
}));

ConditionalCards.propTypes = {
  conditional: conditionalShape.isRequired,
};

export default function SenzaiTotals({ calculated, conditional, withHelper }) {
  const slotNames = withHelper ? SLOT_NAMES : SLOT_NAMES.slice(0, 5);
  return (
    <React.Fragment>
      <h3>減輕傷害合計</h3>
      <p>減傷只作用在擁有該潛能的精靈自己身上，每隻精靈的百分比合計上限 100%。</p>
      <ReduceTable calculated={calculated} slotNames={slotNames} />
      <h3>未計入數值的效果</h3>
      <p>以下效果是戰鬥中才發生，或成立條件無法從隊伍組成判斷，HP／攻擊力等數值沒有加上它們。</p>
      {conditional.length === 0 ? <p>無</p> : <ConditionalCards conditional={conditional} />}
    </React.Fragment>
  );
}

SenzaiTotals.propTypes = {
  calculated: calculatedShape.isRequired,
  conditional: conditionalShape.isRequired,
  withHelper: PropTypes.bool.isRequired,
};
