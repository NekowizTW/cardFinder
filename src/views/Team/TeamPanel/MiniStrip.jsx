import React from 'react';

import { Plus } from 'lucide-react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';

import { MAX_CRYSTALS } from './CrystalPicker';
import { WikiImage } from '../../../components';
import useGetCard from '../../../hooks/useGetCard';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import useMediaQuery from '../../../hooks/useMediaQuery';
import CrystalIcon from '../CrystalIcon';
import {
  crystalCostUnknown, SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat, slotStats,
} from '../utils';

function MiniCrystal({ id, target, onClick }) {
  const { exCard } = useGetExCard(id);
  return (
    <button
      aria-label={`替換結晶：${exCard.name}`}
      aria-pressed={target}
      className="miniCrystal"
      onClick={onClick}
      title={exCard.name}
      type="button"
    >
      <CrystalIcon id={id} size={16} />
    </button>
  );
}

MiniCrystal.propTypes = {
  id: PropTypes.string.isRequired,
  target: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
};

function MiniSlot({
  slotData, summand, focus, onFocus,
}) {
  const { idx, id, exs } = slotData;
  const { card } = useGetCard(id);
  const sourceEXCards = useSelector((state) => state.cards.sourceEXCards);
  const stats = slotStats(card, summand, slotData, sourceEXCards);
  const costUnknown = crystalCostUnknown(slotData, sourceEXCards);
  const hasCard = id !== '-1';
  const isSlot = focus.tab !== 'leaderEX' && focus.slot === idx;
  const crystalTarget = isSlot && focus.tab === 'crystal' ? focus.crystal : undefined;
  // Three 結晶 cannot each get a finger-sized target in a sixth of a phone, so on touch the whole
  // 結晶 area is one button and the 結晶 tab's list picks which one.
  const coarse = useMediaQuery('(pointer: coarse)');

  // An empty slot can only take a card; the 大結晶 tab has no slot to stay on.
  let nextTab;
  if (!hasCard) nextTab = 'card';
  else if (focus.tab === 'leaderEX') nextTab = 'detail';

  return (
    <li className={`miniSlot ${isSlot ? 'is-target' : ''}`}>
      <button
        aria-label={`${SLOT_LABELS[idx]}：${hasCard ? card.name : '選擇卡片'}`}
        className="miniPortrait"
        onClick={() => onFocus(nextTab ? { slot: idx, tab: nextTab } : { slot: idx })}
        title={hasCard ? card.name : SLOT_LABELS[idx]}
        type="button"
      >
        {hasCard ? (
          <WikiImage filename={card.small_filename} height="auto" width="100%" />
        ) : (
          <Plus aria-hidden size={16} />
        )}
      </button>
      {hasCard ? (
        <React.Fragment>
          {coarse ? (
            <button
              aria-label={`${SLOT_LABELS[idx]}的結晶`}
              aria-pressed={crystalTarget !== undefined}
              className="miniCrystals is-touch"
              onClick={() => onFocus({ slot: idx, tab: 'crystal', crystal: null })}
              type="button"
            >
              {exs.map((exId, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <CrystalIcon key={`${exId}-${i}`} id={exId} size={16} />
              ))}
              {exs.length < MAX_CRYSTALS ? <Plus aria-hidden size={10} /> : null}
            </button>
          ) : (
            <div className="miniCrystals">
              {exs.map((exId, i) => (
                <MiniCrystal
                // eslint-disable-next-line react/no-array-index-key
                  key={`${exId}-${i}`}
                  id={exId}
                  onClick={() => onFocus({ slot: idx, tab: 'crystal', crystal: i })}
                  target={crystalTarget === i}
                />
              ))}
              {exs.length < MAX_CRYSTALS ? (
                <button
                  aria-label="裝備結晶"
                  aria-pressed={crystalTarget === null}
                  className="miniCrystal is-empty"
                  onClick={() => onFocus({ slot: idx, tab: 'crystal', crystal: null })}
                  type="button"
                >
                  <Plus aria-hidden size={10} />
                </button>
              ) : null}
            </div>
          )}
          <dl className="miniStats">
            <dt>HP</dt>
            <dd>{stats.hp}</dd>
            <dt>攻</dt>
            <dd>{stats.atk}</dd>
            <dt>C</dt>
            <dd>{costUnknown ? `${stats.cost}+?` : stats.cost}</dd>
          </dl>
        </React.Fragment>
      ) : null}
    </li>
  );
}

MiniSlot.propTypes = {
  slotData: SlotDataFormat.isRequired,
  summand: SenzaiSummandFormat.isRequired,
  focus: PropTypes.shape({
    tab: PropTypes.string, slot: PropTypes.number, crystal: PropTypes.number,
  }).isRequired,
  onFocus: PropTypes.func.isRequired,
};

// The team at a glance on top of the panel, pinned the way the game keeps its team row on
// screen. Every change shows here at once; a card click moves the panel to that card and keeps
// the tab, and a 結晶 click opens the 結晶 tab for it.
export default function MiniStrip({
  slots, leaderEX, focus, onFocus,
}) {
  const { name, rank } = useGetLeaderExCard(leaderEX);

  return (
    <div className="miniStrip">
      <ul>
        {slots.map(({ slotData, summand }) => (
          <MiniSlot
            key={slotData.idx}
            focus={focus}
            onFocus={onFocus}
            slotData={slotData}
            summand={summand}
          />
        ))}
      </ul>
      <button
        aria-pressed={focus.tab === 'leaderEX'}
        className="miniLeaderEX"
        onClick={() => onFocus({ tab: 'leaderEX' })}
        type="button"
      >
        {leaderEX ? `大結晶：${name} ${rank}` : '大結晶：未選擇'}
      </button>
    </div>
  );
}

MiniStrip.propTypes = {
  slots: PropTypes.arrayOf(PropTypes.shape({
    slotData: SlotDataFormat.isRequired,
    summand: SenzaiSummandFormat.isRequired,
  })).isRequired,
  leaderEX: PropTypes.string.isRequired,
  focus: PropTypes.shape({
    tab: PropTypes.string, slot: PropTypes.number, crystal: PropTypes.number,
  }).isRequired,
  onFocus: PropTypes.func.isRequired,
};
