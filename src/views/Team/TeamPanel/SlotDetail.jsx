import React from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';

import SlotControls from './SlotControls';
import { SkillText, WikiImage } from '../../../components';
import useGetCard from '../../../hooks/useGetCard';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetSenzai from '../../../hooks/useGetSenzai';
import {
  EMPTY_SUMMAND, SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat, slotStats,
} from '../utils';

const hasSkill = (skill) => !!skill?.name && skill.name !== '無';

const cdText = ({ cdf, cds }, i) => (cdf[i] === undefined ? '' : `CD ${cdf[i]}/${cds[i]}`);

// The skills the slot uses in its current form. 答題 follows 傳奇型態 (AS2) whatever EXAS says.
// With EXAS off the slot fires its SS (SS2 in 傳奇型態); with EXAS on there is no SS, and the
// slot shows the 傳奇型態 condition until it is in that form, then its EX-AS.
function activeSkills(card, slotData, stats) {
  const member = slotData.idx !== 5;
  const legend = member && !!slotData.legend;
  const exas = member && !!slotData.exas && !!card.EXASData;
  const as = legend && hasSkill(card.as2Data) ? card.as2Data : card.asData;
  const rows = [{
    key: 'as', label: '答題', title: as.name, type: as.type, info: as.info,
  }];
  if (!exas) {
    const useSS2 = legend && hasSkill(card.ss2Data);
    const ss = useSS2 ? card.ss2Data : card.ssData;
    rows.push({
      key: 'ss',
      label: '特殊',
      title: ss.name,
      type: ss.type,
      info: ss.info,
      right: cdText(stats, useSS2 ? 1 : 0),
    });
  } else if (legend) {
    const { type, info } = card.EXASData;
    rows.push({
      key: 'exas', label: 'EX-AS', title: 'EX-AS', type, info,
    });
  } else {
    rows.push({
      key: 'condition', label: '條件', title: '傳奇型態條件', info: card.EXASData.condition,
    });
  }
  return rows;
}

function SkillRow({
  label, kind, title, type, info, right,
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <li>
      <button
        aria-expanded={open}
        className={`skillRow ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        type="button"
      >
        <span className={`skillKind ${kind}`}>{label}</span>
        <span className="skillBody">
          <span className="skillHead">
            <b>{title}</b>
            {right ? <span>{right}</span> : null}
          </span>
          <span className="skillInfo">
            {type ? `<${type}>` : ''}
            <SkillText text={info} />
          </span>
        </span>
      </button>
    </li>
  );
}

SkillRow.propTypes = {
  label: PropTypes.string.isRequired,
  kind: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  type: PropTypes.string,
  info: PropTypes.string,
  right: PropTypes.string,
};

SkillRow.defaultProps = {
  type: '',
  info: '',
  right: '',
};

function CrystalDetail({ id }) {
  const { exCard } = useGetExCard(id);
  const { info } = useGetSenzai(exCard.senzai_1);
  const attach = Number.parseInt(exCard.attachCost, 10);
  return (
    <li>
      <WikiImage filename={exCard.small_filename} height={36} width={36} />
      <div>
        <b>{exCard.name}</b>
        <small>{` COST+${Number.isNaN(attach) ? '?' : attach}`}</small>
        <br />
        <SkillText text={info} />
      </div>
    </li>
  );
}

CrystalDetail.propTypes = {
  id: PropTypes.string.isRequired,
};

function SenzaiLine({ name, locked }) {
  const { info, filename } = useGetSenzai(name);
  return (
    <li className={locked ? 'is-locked' : ''}>
      <WikiImage filename={filename} height={22} width={22} />
      <div>
        <b>{name}</b>
        {locked ? <small>（未開啟）</small> : null}
        <br />
        <SkillText text={info} />
      </div>
    </li>
  );
}

SenzaiLine.propTypes = {
  name: PropTypes.string.isRequired,
  locked: PropTypes.bool.isRequired,
};

// One card in full: its settings (潛能, 瑪娜, EXAS, 羈絆, 傳奇), the skills of its current form,
// and its 結晶 and 潛能 spelled out.
export default function SlotDetail({
  slotData, senzaiSummand, onSelect, onPickCard, onChangeSlot,
}) {
  const {
    idx, id, szSlot, legend, exs,
  } = slotData;
  const { card } = useGetCard(id);
  const sourceEXCards = useSelector((state) => state.cards.sourceEXCards);
  const stats = slotStats(card, senzaiSummand, slotData, sourceEXCards);
  const hasCard = id !== '-1';
  const count = SLOT_LABELS.length;
  const prev = (idx + count - 1) % count;
  const next = (idx + 1) % count;

  return (
    <section className="slotDetail">
      <header>
        <button
          aria-label={`上一位：${SLOT_LABELS[prev]}`}
          className="slotDetailNav"
          onClick={() => onSelect(prev)}
          type="button"
        >
          <ChevronLeft aria-hidden size={18} />
        </button>
        <h4>{hasCard ? `${SLOT_LABELS[idx]}：${card.name}` : SLOT_LABELS[idx]}</h4>
        <button
          aria-label={`下一位：${SLOT_LABELS[next]}`}
          className="slotDetailNav"
          onClick={() => onSelect(next)}
          type="button"
        >
          <ChevronRight aria-hidden size={18} />
        </button>
      </header>
      {hasCard ? (
        <React.Fragment>
          <SlotControls card={card} onChange={onChangeSlot} slotData={slotData} />
          <ul className="slotDetailSkills">
            {activeSkills(card, slotData, stats).map(({ key, ...row }) => (
              <SkillRow key={`${idx}-${key}`} kind={key} {...row} />
            ))}
          </ul>
          {exs.length > 0 ? (
            <div className="slotDetailList">
              <h5>結晶</h5>
              <ol>
                {exs.map((exId, i) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <CrystalDetail key={`${exId}-${i}`} id={exId} />
                ))}
              </ol>
            </div>
          ) : null}
          {card.senzaiArr.length > 0 ? (
            <div className="slotDetailList">
              <h5>{`潛能（開啟 ${szSlot}／${card.senzaiArr.length}）`}</h5>
              <ol>
                {card.senzaiArr.map((name, i) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <SenzaiLine key={`sz-${i}`} locked={i >= szSlot} name={name} />
                ))}
              </ol>
              {card.senzaiLArr?.length > 0 ? (
                <React.Fragment>
                  <h5>{idx === 5 ? 'L 潛能（援助者不計入）' : `L 潛能（${legend ? '傳奇型態' : '未計入'}）`}</h5>
                  <ol>
                    {card.senzaiLArr.map((name, i) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <SenzaiLine key={`szl-${i}`} locked={idx === 5 || !legend} name={name} />
                    ))}
                  </ol>
                </React.Fragment>
              ) : null}
            </div>
          ) : null}
        </React.Fragment>
      ) : (
        <p className="pickerEmpty">
          <span>這一格還沒有卡片。</span>
          <button className="pure-button button-small" onClick={onPickCard} type="button">
            選擇卡片
          </button>
        </p>
      )}
    </section>
  );
}

SlotDetail.propTypes = {
  slotData: SlotDataFormat.isRequired,
  senzaiSummand: SenzaiSummandFormat,
  onSelect: PropTypes.func.isRequired,
  onPickCard: PropTypes.func.isRequired,
  onChangeSlot: PropTypes.func.isRequired,
};

SlotDetail.defaultProps = {
  senzaiSummand: EMPTY_SUMMAND,
};
