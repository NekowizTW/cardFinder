import React from 'react';

import PropTypes from 'prop-types';

import './styles.scss';
import { WikiImage } from '../../../components';

const SLOT_NAMES = ['隊長(1)', '隊員(2)', '隊員(3)', '隊員(4)', '隊員(5)', '援助'];

// One table row per flag key, its effects shown as short tags. `unique` merges a member's
// repeated labels, which several 潛能 can grant at once.
const ROWS = [
  {
    key: 'deathEscape',
    fmt: '九死一生',
    image: 'Senzai_Konki.png',
    chips: ({ deathEscape }) => [`HP${deathEscape.condition}%↑時${deathEscape.probability}%存活`],
  },
  {
    key: 'skillDefense',
    fmt: '使敵方狀態技能失效',
    image: 'Senzai_Invalidate.png',
    chips: ({ skillDefense }) => skillDefense,
    unique: true,
  },
  {
    key: 'recoverAtEnd',
    fmt: '戰鬥結束後回復',
    image: 'Senzai_Recover.png',
    chips: ({ recoverAtEnd }) => [`${recoverAtEnd.ratio}%`],
  },
  {
    key: 'memberChange',
    fmt: '戰鬥期間可被替換',
    image: 'Senzai_更換精靈.png',
    chips: ({ memberChange }) => [memberChange === 'auto' ? '自動' : '手動'],
  },
  {
    key: 'HPATKSwap',
    fmt: 'HP與攻擊力的值對調',
    image: 'ExAwake_HP‧攻擊力反轉.png',
    chips: () => ['對調'],
    unique: true,
  },
];

// Skill boosts quote whole sentences, too long for a table cell, so they get a card per member.
const SKILL_BOOSTS = [
  { key: 'asUp', fmt: '答題技能強化', image: 'Senzai_AS.png' },
  { key: 'ssUp', fmt: '特殊技能強化', image: 'ExAwake_SP.png' },
];

function Cell({ row, effects }) {
  const chips = effects.flatMap(row.chips);
  return (
    <div className="senzaiChips">
      {(row.unique ? [...new Set(chips)] : chips).map((chip, i) => (
        // eslint-disable-next-line react/no-array-index-key -- repeated chips are distinct effects
        <span key={i} className="senzaiChip">{chip}</span>
      ))}
    </div>
  );
}

const rowShape = PropTypes.shape({
  key: PropTypes.string,
  fmt: PropTypes.string,
  image: PropTypes.string,
  chips: PropTypes.func,
  unique: PropTypes.bool,
});

Cell.propTypes = {
  row: rowShape.isRequired,
  // eslint-disable-next-line react/forbid-prop-types
  effects: PropTypes.arrayOf(PropTypes.object).isRequired,
};

function SkillBoostCards({ certainFlags, slotNames }) {
  const members = slotNames
    .map((name, tar) => [name, SKILL_BOOSTS
      .map((boost) => [boost, certainFlags.filter((flag) => flag[boost.key] && flag.target[tar])])
      .filter(([, flags]) => flags.length !== 0)])
    .filter(([, boosts]) => boosts.length !== 0);
  if (members.length === 0) return null;

  return (
    <React.Fragment>
      <h4>技能強化</h4>
      <div className="senzaiCards">
        {members.map(([name, boosts]) => (
          <section key={name} className="senzaiCard">
            <h5>{name}</h5>
            {boosts.map(([boost, flags]) => (
              <div key={boost.key} className="senzaiCardGroup">
                <p className="senzaiCardName">
                  <WikiImage filename={boost.image} height={20} width={20} />
                  {boost.fmt}
                </p>
                {flags.map(({ source }, i) => (
                  // eslint-disable-next-line react/no-array-index-key -- flags have no id
                  <p key={i} className="senzaiCardLine">{source}</p>
                ))}
              </div>
            ))}
          </section>
        ))}
      </div>
    </React.Fragment>
  );
}

SkillBoostCards.propTypes = {
  // eslint-disable-next-line react/forbid-prop-types
  certainFlags: PropTypes.arrayOf(PropTypes.object).isRequired,
  slotNames: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default function CertainSenzai({ certainFlags, withHelper }) {
  const slotNames = withHelper ? SLOT_NAMES : SLOT_NAMES.slice(0, 5);
  const rows = ROWS
    .map((row) => [row, certainFlags.filter((flag) => flag[row.key] !== undefined)])
    .filter(([, flags]) => flags.length !== 0);
  const hasBoosts = certainFlags.some((flag) => SKILL_BOOSTS.some(({ key }) => flag[key]));
  if (rows.length === 0 && !hasBoosts) return <p>無</p>;

  return (
    <React.Fragment>
      {rows.length !== 0 && (
        <div className="certainFlags">
          <table className="pure-table pure-table-bordered rwdtable">
            <thead>
              <tr>
                <th>潛能類型</th>
                {slotNames.map((name) => <th key={name}>{name}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([row, flags]) => (
                <tr key={row.key}>
                  <td className="senzaiRowName" data-label="潛能類型">
                    <WikiImage filename={row.image} height={24} width={24} />
                    {row.fmt}
                  </td>
                  {slotNames.map((name, tar) => {
                    const effects = flags.filter((flag) => flag.target[tar]);
                    return (
                      <td key={name} data-label={effects.length !== 0 ? name : ''}>
                        {effects.length !== 0 && <Cell effects={effects} row={row} />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <SkillBoostCards certainFlags={certainFlags} slotNames={slotNames} />
    </React.Fragment>
  );
}

CertainSenzai.propTypes = {
  // eslint-disable-next-line react/forbid-prop-types
  certainFlags: PropTypes.arrayOf(PropTypes.object).isRequired,
  withHelper: PropTypes.bool.isRequired,
};
