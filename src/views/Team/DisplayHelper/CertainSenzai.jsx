import React from 'react';

import PropTypes from 'prop-types';

import './styles.scss';
import { WikiImage } from '../../../components';

const SLOT_NAMES = ['隊長(1)', '隊員(2)', '隊員(3)', '隊員(4)', '隊員(5)', '援助'];

// One row per flag key. `chips` gives short labels shown as tags; `text` gives a full sentence.
// `unique` merges a member's repeated labels, which several 潛能 can grant at once.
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
  {
    key: 'asUp',
    fmt: '答題技能強化',
    image: 'Senzai_AS.png',
    text: ({ source }) => source,
  },
  {
    key: 'ssUp',
    fmt: '特殊技能強化',
    image: 'ExAwake_SP.png',
    text: ({ source }) => source,
  },
];

function Cell({ row, effects }) {
  if (row.text) {
    return effects.map((effect, i) => (
      // eslint-disable-next-line react/no-array-index-key -- flags have no id
      <p key={i} className="senzaiText">{row.text(effect)}</p>
    ));
  }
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
  text: PropTypes.func,
  unique: PropTypes.bool,
});

Cell.propTypes = {
  row: rowShape.isRequired,
  // eslint-disable-next-line react/forbid-prop-types
  effects: PropTypes.arrayOf(PropTypes.object).isRequired,
};

export default function CertainSenzai({ certainFlags, withHelper }) {
  const slotNames = withHelper ? SLOT_NAMES : SLOT_NAMES.slice(0, 5);
  const rows = ROWS
    .map((row) => [row, certainFlags.filter((flag) => flag[row.key] !== undefined)])
    .filter(([, flags]) => flags.length !== 0);
  if (rows.length === 0) return <p>無</p>;

  return (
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
  );
}

CertainSenzai.propTypes = {
  // eslint-disable-next-line react/forbid-prop-types
  certainFlags: PropTypes.arrayOf(PropTypes.object).isRequired,
  withHelper: PropTypes.bool.isRequired,
};
