import React from 'react';

import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';

import { WikiImage } from '../../../components';
import useGetExCard from '../../../hooks/useGetExCard';
import { cardNotFoundTemplate } from '../../../model/NotFoundTemplates';
import {
  crystalCostUnknown, SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat, slotStats,
} from '../utils';

function CrystalCell({ id }) {
  const { exCard } = useGetExCard(id);
  return (
    <span className="showCrystal">
      <WikiImage filename={exCard.small_filename} height={24} width={24} />
      <span>{exCard.name}</span>
    </span>
  );
}

CrystalCell.propTypes = {
  id: PropTypes.string.isRequired,
};

// Players call a card by the last part of its name (「雨依」), not its title: the part after the
// last space, or after the last colon when there is no space (「AbCd-Υ：《無止境的戰爭：諾瓦》」).
// When two cards in the team share that part, the title before it tells them apart.
const splitName = (name) => {
  const text = name.trim();
  const words = text.split(/\s+/);
  if (words.length > 1) return [words.slice(0, -1).join(' '), words.at(-1)];
  const colon = Math.max(text.lastIndexOf('：'), text.lastIndexOf(':'));
  return colon >= 0 ? [text.slice(0, colon), text.slice(colon + 1)] : ['', text];
};
const unwrap = (text) => text.replace(/^[《「『（(]+|[》」』）)]+$/g, '');
const shortName = (name) => unwrap(splitName(name)[1]);
const titleOf = (name) => unwrap(splitName(name)[0]);

const hasSkill = (skill) => !!skill?.name && skill.name !== '無';

// The tags a slot shows only when they differ from the default, so a plain card stays quiet.
// HP‧攻擊力反轉 comes from a 結晶 or 潛能, so it is read off the calculation. EX-AS already shows
// in the SS CD row when that row is on.
const stateTags = ({ slotData, card, summand }, showCd) => {
  const tags = [];
  if (slotData.idx !== 5) {
    if (!showCd && slotData.exas && card.EXASData) tags.push('EXAS');
    if (slotData.legend) tags.push('傳奇');
    if (slotData.bond === false) tags.push('無羈絆');
  }
  if (summand.swap) tags.push('HP攻反轉');
  return tags;
};

// The SS the slot fires in its current form, with its CD after 潛能 and 結晶; EX-AS takes the
// SS place and has no CD.
const ssCd = ({ slotData, card, stats }) => {
  if (slotData.idx !== 5 && slotData.exas && card.EXASData?.type) return 'EX-AS';
  const useSS2 = slotData.idx !== 5 && slotData.legend && hasSkill(card.ss2Data);
  const i = useSS2 ? 1 : 0;
  return stats.cdf[i] === undefined ? '' : `${stats.cdf[i]}/${stats.cds[i]}`;
};

const ROWS = [
  {
    key: 'portrait',
    label: '',
    render: ({ card, hasCard, nameClash }) => (hasCard ? (
      <React.Fragment>
        <WikiImage filename={card.small_filename} height={60} width={60} />
        {nameClash ? <small className="showTitle">{titleOf(card.name)}</small> : null}
        <b className="showName">{shortName(card.name)}</b>
        <small>{`No.${card.id}`}</small>
      </React.Fragment>
    ) : '—'),
  },
  { key: 'hp', label: 'HP', render: ({ stats, hasCard }) => (hasCard ? stats.hp : '') },
  {
    key: 'atk',
    label: '攻擊',
    render: ({ stats, hasCard }) => (hasCard ? (
      <React.Fragment>
        <span>{stats.atk}</span>
        {stats.damage !== 1 ? <small>{`傷害×${Number(stats.damage.toFixed(3))}`}</small> : null}
      </React.Fragment>
    ) : ''),
  },
  {
    key: 'cost',
    label: 'COST',
    render: ({ stats, hasCard, costUnknown }) => {
      if (!hasCard) return '';
      return costUnknown ? `${stats.cost}+?` : stats.cost;
    },
  },
  {
    key: 'cd',
    label: (
      <React.Fragment>
        <span>SS CD</span>
        <small>初/再</small>
      </React.Fragment>
    ),
    optional: 'showCd',
    render: (view) => (view.hasCard ? ssCd(view) : ''),
  },
  {
    key: 'tuning',
    label: '強化',
    render: ({ slotData, hasCard }) => (hasCard ? (
      <React.Fragment>
        <span className={slotData.szSlot !== 10 ? 'showEmph' : ''}>{`潛能 ${slotData.szSlot}`}</span>
        <span>{`+${slotData.mana}`}</span>
      </React.Fragment>
    ) : ''),
  },
  {
    key: 'state',
    label: '狀態',
    hideWhenEmpty: true,
    render: (view) => (view.hasCard ? view.tags.map((tag) => (
      <span key={tag} className="showTag">{tag}</span>
    )) : ''),
  },
];

// The team as one table: a column per card, one row per kind of information, so every value
// lines up with the same value of the other cards. It is what the screenshot captures. An empty
// helper column and an empty state row are left out, to spare the space.
export default function DisplayTable({ slots, showCd }) {
  const { sourceCards, sourceEXCards } = useSelector((state) => state.cards);

  const allViews = slots.map(({ slotData, summand }) => {
    const card = sourceCards.find(({ id }) => id === slotData.id) ?? cardNotFoundTemplate;
    const hasCard = slotData.id !== '-1';
    const view = {
      slotData,
      summand,
      card,
      hasCard,
      stats: slotStats(card, summand, slotData, sourceEXCards),
      costUnknown: hasCard && crystalCostUnknown(slotData, sourceEXCards),
    };
    return { ...view, tags: hasCard ? stateTags(view, showCd) : [] };
  });
  // The same card twice (a member and the helper) is not a clash; two cards sharing a name are.
  const cardsByName = new Map();
  allViews.filter(({ hasCard }) => hasCard).forEach(({ card }) => {
    const name = shortName(card.name);
    cardsByName.set(name, new Set([...(cardsByName.get(name) ?? []), card.id]));
  });
  allViews.forEach((view) => {
    Object.assign(view, {
      nameClash: view.hasCard && cardsByName.get(shortName(view.card.name)).size > 1,
    });
  });
  const views = allViews.filter(({ slotData, hasCard }) => slotData.idx !== 5 || hasCard);
  const crystalRows = Math.max(1, ...views.map(({ slotData, hasCard }) => (
    hasCard ? slotData.exs.length : 0)));

  const rows = [
    ...ROWS.filter(({ optional, hideWhenEmpty }) => {
      if (optional === 'showCd') return showCd;
      if (hideWhenEmpty) return views.some(({ tags }) => tags.length > 0);
      return true;
    }),
    ...Array.from({ length: crystalRows }, (_, i) => ({
      key: `crystal-${i}`,
      label: i === 0 ? '結晶' : '',
      render: ({ slotData, hasCard }) => (
        hasCard && slotData.exs[i] ? <CrystalCell id={slotData.exs[i]} /> : ''),
    })),
  ];
  const cellClass = (base, idx) => `${base} ${idx === 5 ? 'is-helper' : ''}`;

  return (
    <div className="showTableScroll">
      <div
        className="showTable"
        role="table"
        style={{ gridTemplateColumns: `4.2em repeat(${views.length}, minmax(84px, 1fr))` }}
      >
        <div className="showRow" role="row">
          <span aria-label="位置" className="showLabel" role="rowheader" />
          {views.map(({ slotData: { idx } }) => (
            <span key={idx} className={cellClass('showHead', idx)} role="columnheader">
              {SLOT_LABELS[idx]}
            </span>
          ))}
        </div>
        {rows.map(({ key, label, render }) => (
          <div key={key} className={`showRow row-${key}`} role="row">
            <span className="showLabel" role="rowheader">{label}</span>
            {views.map((view) => (
              <span
                key={view.slotData.idx}
                className={cellClass('showCell', view.slotData.idx)}
                role="cell"
              >
                {render(view)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

DisplayTable.propTypes = {
  slots: PropTypes.arrayOf(PropTypes.shape({
    slotData: SlotDataFormat.isRequired,
    summand: SenzaiSummandFormat.isRequired,
  })).isRequired,
  showCd: PropTypes.bool.isRequired,
};
