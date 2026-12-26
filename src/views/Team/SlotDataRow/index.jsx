import React from 'react';

import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';

import EditModal from './EditModal';
import { SenzaiRow, WikiImage } from '../../../components';
import useGetCard from '../../../hooks/useGetCard';
import useOnScreenShotMode from '../../../hooks/useOnScreenShotMode';
import EXSlot from '../DisplayHelper/EXSlot';
import SkillStringIcon from '../DisplayHelper/SkillStringIcon';
import {
  SenzaiSummandFormat, SLOT_LABELS, slotCost, SlotDataFormat,
} from '../utils';

const getCalculatedData = (card, senzaiSummand, slotData, exCards) => {
  const calcData = {};
  const mana = card.id ? slotData.mana : 0;

  // HP‧攻擊力反轉 swaps the base values (mana included); the 潛能 bonuses stay where they are.
  const baseHp = Number.parseInt(card.max_hp, 10) + mana;
  const baseAtk = Number.parseInt(card.max_atk, 10) + mana;
  const [hp, atk] = senzaiSummand.swap ? [baseAtk, baseHp] : [baseHp, baseAtk];
  const minimum = card.id ? 1 : 0;
  calcData.hp = Math.max(hp + senzaiSummand.hp, minimum);
  calcData.atk = Math.max(atk + senzaiSummand.atk, 0);
  calcData.damage = senzaiSummand.damage ?? 1;
  calcData.cost = slotCost(card, slotData, senzaiSummand.cost, exCards);

  // generate if ss exist
  calcData.cdf = [];
  calcData.cds = [];
  [card.ssData, card.ss2Data].forEach((ss, i) => {
    if (!ss.turn) return;
    const own = senzaiSummand.skillCd?.[i] ?? { cdf: 0, cds: 0 };
    calcData.cdf.push(ss.cdf + senzaiSummand.cdf + own.cdf);
    calcData.cds.push(ss.cds + senzaiSummand.cds + own.cds);
  });
  // clear negative value
  calcData.cdf = calcData.cdf.map((value) => Math.max(0, value));
  calcData.cds = calcData.cds.map((value) => Math.max(0, value));

  // return the calculated data
  return calcData;
};

function CDColumnComponent({ cdArray }) {
  if (cdArray.length === 0) return <span>0</span>;

  return (
    <span>
      {cdArray[0]}
      {cdArray.length > 1 && `(${cdArray[1]})`}
    </span>
  );
}

CDColumnComponent.propTypes = {
  cdArray: PropTypes.arrayOf(PropTypes.number).isRequired,
};

export default function SlotDataRow({
  slotData, onChange, onSwap, senzaiSummand,
}) {
  const {
    idx, id, exas = false, szSlot, mana, exs,
  } = slotData;
  const [open, setOpen] = React.useState(false);
  const { card } = useGetCard(id);
  const { isEnabled, md, rwd } = useOnScreenShotMode();
  const sourceEXCards = useSelector((state) => state.cards.sourceEXCards);

  const calcData = React.useMemo(
    () => getCalculatedData(card, senzaiSummand, slotData, sourceEXCards),
    [card, senzaiSummand, slotData, sourceEXCards],
  );

  const handleOpen = () => setOpen(true);

  const handleSave = (newValue) => onChange(newValue);

  const handleClose = () => setOpen(false);

  return (
    <React.Fragment>
      <div className="cardItem teamItem pure-g">
        <div className={`${rwd} pure-u${md}-3-8`}>
          <div className="pure-g basicProfile">
            <div className={`${rwd} pure-u${md}-1-2`}>
              <div className="imgFrame" style={{ justifyContent: 'center' }}>
                {idx === 0 && <span className="teamCardBadge">隊長</span>}
                {idx === 5 && <span className="teamCardBadge">援助</span>}
                {exas ? <div className="exasBadge" /> : null}
                <WikiImage filename={card?.small_filename} height={60} width={60} />
              </div>
              <h4>{id !== -1 ? `No. ${card?.id}` : '-'}</h4>
            </div>
            <div className={`${rwd} pure-u${md}-1-2 numberData`}>
              <p>{calcData.hp}</p>
              <p>
                {calcData.atk}
                {calcData.damage !== 1 && (
                  <small title="潛能的傷害倍率">{` ×${Number(calcData.damage.toFixed(3))}`}</small>
                )}
              </p>
              <p>
                {calcData.cost}
                {idx !== 5 && slotData.bond === false && <small title="未套用羈絆減免"> (無羈絆)</small>}
              </p>
              <p className={`${isEnabled ? 'hide' : ''}`}>
                <CDColumnComponent cdArray={calcData.cdf} />
              </p>
              <p className={`${isEnabled ? 'hide' : ''}`}>
                <CDColumnComponent cdArray={calcData.cds} />
              </p>
            </div>
          </div>
        </div>
        <div className={`${rwd} pure-u${md}-1-2`}>
          <div className={`pure-g ${isEnabled ? 'hide' : ''}`}>
            <div className={`${rwd} pure-u${md}-1-2 teamAS`}>
              {card?.asData ? (
                <SkillStringIcon
                  idx={idx}
                  skillTypes={[card.asData.type, card.as2Data.type]}
                  type="as"
                />
              ) : null}
            </div>
            {(!exas || idx === 5) && (
            <div className={`${rwd} pure-u${md}-1-2 teamSS`}>
              {card?.ssData ? (
                <SkillStringIcon
                  idx={idx}
                  skillTypes={[card.ssData.type, card.ss2Data.type]}
                  type="ss"
                />
              ) : null}
            </div>
            )}
            {(exas && idx !== 5) ? (
              <div className={`pure-u-1 pure-u${md}-1-2 teamEXAS`}>
                {card?.EXASData ? (
                  <SkillStringIcon
                    idx={idx}
                    skillTypes={[card.EXASData.type]}
                    type="exas"
                  />
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="pure-g">
            <SenzaiRow
              belongsTo={`${id}`}
              senzaiArr={card?.senzaiArr}
              senzaiLArr={card?.senzaiLArr}
            />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {exs
              .map((exi, i) => [exi, `slotData-${idx}-ex-${i}`])
              .map(([exi, key]) => (
                <EXSlot key={key} id={exi} />
              ))}
          </div>
        </div>
        <div className={`${rwd} pure-u${md}-1-8`}>
          <button
            className={`pure-button button-warning ${isEnabled ? 'hide' : ''}`}
            onClick={handleOpen}
            type="button"
          >
            編輯
          </button>
          <select
            aria-label={`swap-slot-${idx}`}
            onChange={(e) => onSwap(idx, Number(e.target.value))}
            value=""
            style={{
              display: isEnabled ? 'none' : 'block', margin: '4px auto 0', fontSize: '0.8em',
            }}
          >
            <option disabled value="">交換位置…</option>
            {SLOT_LABELS.map((label, i) => (i === idx ? null : (
              <option key={label} value={i}>{`與${label}交換`}</option>
            )))}
          </select>
          <p style={{ paddingTop: isEnabled ? '0' : '1em' }}>
            <b>
              {id !== -1 ? szSlot : '0'}
              潛
            </b>
            {idx !== 5 && !!slotData.legend && <small title="計入L潛能">（傳奇）</small>}
          </p>
          <p style={{ paddingTop: '2em', color: (mana > 200 ? 'green' : 'blue') }}>
            <b>
              +
              {id !== '-1' ? mana : 0}
            </b>
          </p>
        </div>
      </div>
      {open ? (
        <EditModal
          open
          onClose={handleClose}
          onSave={handleSave}
          slotData={slotData}
        />
      ) : null}
    </React.Fragment>
  );
}

SlotDataRow.propTypes = {
  slotData: SlotDataFormat.isRequired,
  onChange: PropTypes.func.isRequired,
  onSwap: PropTypes.func.isRequired,
  senzaiSummand: SenzaiSummandFormat,
};

SlotDataRow.defaultProps = {
  senzaiSummand: {
    hp: 0, atk: 0, cost: 0, cdf: 0, cds: 0, damage: 1, swap: false,
  },
};
