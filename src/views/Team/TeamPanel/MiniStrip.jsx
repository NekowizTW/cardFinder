import React from 'react';

import { ArrowDown, Plus } from 'lucide-react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';

import {
  useCrystalDrag, useLeaderEXDrag, useRemoveOutside, useSlotDrag,
} from './drag';
import { WikiImage } from '../../../components';
import useGetCard from '../../../hooks/useGetCard';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import CrystalIcon from '../CrystalIcon';
import {
  crystalCostUnknown, MAX_CRYSTALS, SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat, slotStats,
} from '../utils';

// Laid over a card, 結晶 or 大結晶 while letting go would take it off. It covers what is there
// rather than replacing it: on Firefox for Android a touch keeps the element it started on as its
// target, and once that element leaves the page its touchend never reaches the drag polyfill,
// which then never drops.
function RemoveHint() {
  return (
    <span className="miniRemoveHint">
      <ArrowDown aria-hidden size={14} strokeWidth={2.5} />
      放開取下
    </span>
  );
}

function MiniCrystal({
  id, slot, index, target, onClick, onMove, onPick,
}) {
  const { exCard } = useGetExCard(id);
  const {
    ref, dragging, removing, over,
  } = useCrystalDrag({
    slot, index, canDrag: true, onDrop: onMove, onPick,
  });
  const states = [dragging && 'is-dragging', removing && 'is-removing', over && 'is-drop-over'];
  return (
    <button
      ref={ref}
      aria-label={`替換結晶：${exCard.name}`}
      aria-pressed={target}
      className={['miniCrystal', ...states].filter(Boolean).join(' ')}
      onClick={onClick}
      title={exCard.name}
      type="button"
    >
      <CrystalIcon id={id} size={28} />
      {removing ? <RemoveHint /> : null}
    </button>
  );
}

MiniCrystal.propTypes = {
  id: PropTypes.string.isRequired,
  slot: PropTypes.number.isRequired,
  index: PropTypes.number.isRequired,
  target: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onPick: PropTypes.func.isRequired,
};

function MiniAddCrystal({
  slot, target, onClick, onMove, onPick,
}) {
  const { ref, over } = useCrystalDrag({
    slot, index: null, onDrop: onMove, onPick,
  });
  return (
    <button
      ref={ref}
      aria-label="裝備結晶"
      aria-pressed={target}
      className={`miniCrystal is-empty ${over ? 'is-drop-over' : ''}`}
      onClick={onClick}
      type="button"
    >
      <Plus aria-hidden size={12} />
    </button>
  );
}

MiniAddCrystal.propTypes = {
  slot: PropTypes.number.isRequired,
  target: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  onMove: PropTypes.func.isRequired,
  onPick: PropTypes.func.isRequired,
};

function MiniSlot({
  slotData, summand, focus, onFocus, onDrop, onMoveCrystal, onPick,
}) {
  const { idx, id, exs } = slotData;
  const { card } = useGetCard(id);
  const sourceEXCards = useSelector((state) => state.cards.sourceEXCards);
  const stats = slotStats(card, summand, slotData, sourceEXCards);
  const costUnknown = crystalCostUnknown(slotData, sourceEXCards);
  const hasCard = id !== '-1';
  const {
    slotRef, portraitRef, dragging, removing, over,
  } = useSlotDrag({
    idx, hasCard, crystalCount: exs.length, onSwap: onDrop, onMoveCrystal, onPick,
  });
  const isSlot = focus.tab !== 'leaderEX' && focus.slot === idx;
  const crystalTarget = isSlot && focus.tab === 'crystal' ? focus.crystal : undefined;
  // Naming the tab, even the one already open, is what opens the drawer on a narrow screen. An
  // empty slot can only take a card; the 大結晶 tab has no slot to stay on.
  let nextTab = focus.tab === 'leaderEX' ? 'detail' : focus.tab;
  if (!hasCard) nextTab = 'card';

  const states = [isSlot && 'is-target', removing && 'is-removing', over && 'is-drop-over'];

  return (
    <li
      ref={slotRef}
      className={['miniSlot', ...states].filter(Boolean).join(' ')}
    >
      {removing ? <RemoveHint /> : null}
      <button
        ref={portraitRef}
        aria-label={`${SLOT_LABELS[idx]}：${hasCard ? card.name : '選擇卡片'}`}
        className={`miniPortrait ${dragging ? 'is-dragging' : ''}`}
        onClick={() => onFocus({ slot: idx, tab: nextTab })}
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
          <div className="miniCrystals">
            {exs.map((exId, i) => (
              <MiniCrystal
                  // eslint-disable-next-line react/no-array-index-key
                key={`${exId}-${i}`}
                id={exId}
                index={i}
                onClick={() => onFocus({ slot: idx, tab: 'crystal', crystal: i })}
                onMove={onMoveCrystal}
                onPick={onPick}
                slot={idx}
                target={crystalTarget === i}
              />
            ))}
            {Array.from({ length: MAX_CRYSTALS - exs.length }, (_, i) => (
              <MiniAddCrystal
                key={`free-${exs.length + i}`}
                onClick={() => onFocus({ slot: idx, tab: 'crystal', crystal: null })}
                onMove={onMoveCrystal}
                onPick={onPick}
                slot={idx}
                target={i === 0 && crystalTarget === null}
              />
            ))}
          </div>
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
  onDrop: PropTypes.func.isRequired,
  onMoveCrystal: PropTypes.func.isRequired,
  onPick: PropTypes.func.isRequired,
};

// Opens the 大結晶 tab; a 大結晶 tile dropped here is applied, and the row dragged out takes the
// 大結晶 off.
function MiniLeaderEX({
  leaderEX, pressed, onClick, onPick,
}) {
  const { name, rank } = useGetLeaderExCard(leaderEX);
  const {
    ref, dragging, removing, over,
  } = useLeaderEXDrag({ canDrag: Boolean(leaderEX), onPick });
  const states = [dragging && 'is-dragging', removing && 'is-removing', over && 'is-drop-over'];
  return (
    <button
      ref={ref}
      aria-pressed={pressed}
      className={['miniLeaderEX', ...states].filter(Boolean).join(' ')}
      onClick={onClick}
      type="button"
    >
      {leaderEX ? `大結晶：${name} ${rank}` : '大結晶：未選擇'}
      {removing ? <RemoveHint /> : null}
    </button>
  );
}

MiniLeaderEX.propTypes = {
  leaderEX: PropTypes.string.isRequired,
  pressed: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  onPick: PropTypes.func.isRequired,
};

// The team at a glance on top of the panel, pinned the way the game keeps its team row on
// screen. Every change shows here at once; a card click moves the panel to that card and keeps
// the tab, and a 結晶 click opens the 結晶 tab for it. Dragging a card onto another slot swaps
// the two; a 結晶 dragged onto another member's 結晶 trades places, onto a free place moves.
// A card or 結晶 dragged from the picker goes to the member it is dropped on through onPick, and
// a 大結晶 to the 大結晶 row. A card, 結晶 or 大結晶 let go outside the mini row comes off.
export default function MiniStrip({
  slots, leaderEX, focus, onFocus, onSwap, onMoveCrystal, onRemoveCard, onRemoveCrystal, onPick,
  onPickLeaderEX, onRemoveLeaderEX,
}) {
  const stripRef = React.useRef(null);
  useRemoveOutside(stripRef, { onRemoveCard, onRemoveCrystal, onRemoveLeaderEX });

  // The panel stays on the card that moved, not on the slot it left.
  const handleDrop = React.useCallback((from, to) => {
    onSwap(from, to);
    if (focus.slot === from) onFocus({ slot: to });
    else if (focus.slot === to) onFocus({ slot: from });
  }, [focus.slot, onFocus, onSwap]);

  return (
    <div ref={stripRef} className="miniStrip">
      <ul>
        {slots.map(({ slotData, summand }) => (
          <MiniSlot
            key={slotData.idx}
            focus={focus}
            onDrop={handleDrop}
            onFocus={onFocus}
            onMoveCrystal={onMoveCrystal}
            onPick={onPick}
            slotData={slotData}
            summand={summand}
          />
        ))}
      </ul>
      <MiniLeaderEX
        leaderEX={leaderEX}
        onClick={() => onFocus({ tab: 'leaderEX' })}
        onPick={onPickLeaderEX}
        pressed={focus.tab === 'leaderEX'}
      />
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
  onSwap: PropTypes.func.isRequired,
  onMoveCrystal: PropTypes.func.isRequired,
  onRemoveCard: PropTypes.func.isRequired,
  onRemoveCrystal: PropTypes.func.isRequired,
  onPick: PropTypes.func.isRequired,
  onPickLeaderEX: PropTypes.func.isRequired,
  onRemoveLeaderEX: PropTypes.func.isRequired,
};
