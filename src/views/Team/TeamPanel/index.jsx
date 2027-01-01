import React from 'react';

import { ChevronDown, ChevronUp } from 'lucide-react';
import PropTypes from 'prop-types';

import CardPicker from './CardPicker';
import CrystalPicker from './CrystalPicker';
import LeaderEXPicker from './LeaderEXPicker';
import MiniStrip from './MiniStrip';
import SlotDetail from './SlotDetail';
import useMediaQuery from '../../../hooks/useMediaQuery';
import {
  MAX_CRYSTALS, NARROW_SCREEN, SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat,
} from '../utils';
import './style.scss';

const TABS = [
  { key: 'detail', label: '詳情' },
  { key: 'card', label: '更換' },
  { key: 'crystal', label: '結晶' },
  { key: 'leaderEX', label: '大結晶' },
];

const NOTHING_PLACED = { slot: null, id: null };

const PanelFocusFormat = PropTypes.shape({
  tab: PropTypes.oneOf(TABS.map(({ key }) => key)).isRequired,
  slot: PropTypes.number.isRequired,
  crystal: PropTypes.number,
});

// The panel under the strip. focus says which tab is open, which slot it works on, and for the
// 結晶 tab which 結晶 it replaces (null adds one). Every change is a history step.
export default function TeamPanel({
  focus, onFocus, slots, leaderEX, onChangeSlot, onChangeLeaderEX, onSwap, onMoveCrystal,
}) {
  const { tab, crystal } = focus;
  const sentinelRef = React.useRef(null);
  const headRef = React.useRef(null);
  const [stuck, setStuck] = React.useState(false);
  const narrow = useMediaQuery(NARROW_SCREEN);
  // On a narrow screen the mini row keeps the room for dragging and the tabs live in a drawer at
  // the bottom, open up to the pinned mini row. Anything that picks a tab opens it.
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  // The 結晶 last put on a member, by a tap or a drop, so the 結晶 tab can spell it out until
  // another 結晶 is chosen in the mini row.
  const [placed, setPlaced] = React.useState(NOTHING_PLACED);

  React.useEffect(() => {
    const head = headRef.current;
    const observer = new ResizeObserver(() => {
      head.parentElement.style.setProperty('--team-head-height', `${head.offsetHeight}px`);
    });
    observer.observe(head);
    return () => observer.disconnect();
  }, []);

  const focusTo = (next) => {
    onFocus(next);
    if (next.tab !== undefined) setDrawerOpen(true);
    if (next.crystal !== undefined) setPlaced(NOTHING_PLACED);
  };

  // The open drawer and the pinned mini row are the whole screen, as in the game. Opening it adds
  // room under the row, jumps the row to the top of the screen, then keeps the page behind still:
  // a drawer whose page of tiles fits has nothing to scroll, and a swipe on it would scroll the
  // page. The jump comes first and is not smooth, as Firefox stops a smooth scroll once the page
  // is locked.
  const sectionRef = React.useRef(null);
  React.useLayoutEffect(() => {
    if (!narrow || !drawerOpen) return undefined;
    sectionRef.current.scrollIntoView({ behavior: 'instant', block: 'start' });
    const root = document.documentElement;
    root.classList.add('teamDrawerOpen');
    return () => root.classList.remove('teamDrawerOpen');
  }, [narrow, drawerOpen]);

  // The head is stuck once the marker before it has scrolled past the line the head sticks to
  // (under the folded menu's button, 44px down). Only then does it cover what scrolls above it;
  // before that, the line above it (隊伍總 COST) must stay visible.
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 45),
      { rootMargin: '-45px 0px 0px 0px' },
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, []);
  const { slotData, summand: senzaiSummand } = slots[focus.slot];
  const { exs } = slotData;
  const hasCard = slotData.id !== '-1';

  const pickCard = (id) => {
    if (id !== slotData.id) onChangeSlot({ ...slotData, id });
  };

  // A member with all 3 結晶 has no free place, so a pick replaces the last one, as in the game.
  const crystalTarget = crystal ?? (exs.length < MAX_CRYSTALS ? null : MAX_CRYSTALS - 1);

  // Puts a 結晶 at index of a slot, or after its last one when index is null.
  const placeCrystal = (target, index, exId) => {
    setPlaced({ slot: target.idx, id: exId });
    if (index === null) onChangeSlot({ ...target, exs: [...target.exs, exId] });
    else if (target.exs[index] !== exId) {
      onChangeSlot({ ...target, exs: target.exs.with(index, exId) });
    }
  };

  const pickCrystal = (exId) => placeCrystal(slotData, crystalTarget, exId);

  // A card or 結晶 dragged from the picker onto a member; the panel then works on that member.
  const dropPick = ({ kind, id }, to) => {
    const target = slots[to.slot].slotData;
    if (kind === 'crystal') placeCrystal(target, to.index, id);
    else if (target.id !== id) onChangeSlot({ ...target, id });
    onFocus({ slot: to.slot });
  };

  // Taking a 結晶 out of this slot shifts the ones after it, so the target follows the 結晶 it
  // pointed at.
  const followRemoved = (index) => {
    if (crystal === index) onFocus({ crystal: null });
    else if (crystal !== null && crystal > index) onFocus({ crystal: crystal - 1 });
  };

  // Like 「移除卡片」, for a card dragged out of the mini row.
  const removeCard = (slot) => onChangeSlot({ ...slots[slot].slotData, id: '-1' });

  const removeCrystal = (from) => {
    const source = slots[from.slot].slotData;
    onChangeSlot({ ...source, exs: source.exs.filter((_, i) => i !== from.index) });
    if (from.slot === focus.slot) followRemoved(from.index);
  };

  // A 結晶 traded for another keeps its place; one moved to a free place leaves its slot.
  const moveCrystal = (from, to) => {
    onMoveCrystal(from, to);
    if (from.slot === focus.slot && to.index === null) followRemoved(from.index);
  };

  const pickLeaderEX = (value) => {
    if (value !== leaderEX) onChangeLeaderEX(value);
  };

  const tabBar = (
    <div className="teamPanelTabs" role="tablist">
      {TABS.map(({ key, label }) => (
        <button
          key={key}
          aria-selected={tab === key}
          onClick={() => focusTo({ tab: key, ...(key === 'crystal' && { crystal: null }) })}
          role="tab"
          type="button"
        >
          {label}
        </button>
      ))}
      {tab !== 'leaderEX' && tab !== 'detail' ? (
        <span className="teamPanelTarget">{`目標：${SLOT_LABELS[focus.slot]}`}</span>
      ) : null}
      {narrow ? (
        <button
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? '收起' : '展開'}
          className="drawerToggle"
          onClick={() => setDrawerOpen(!drawerOpen)}
          type="button"
        >
          {drawerOpen ? <ChevronDown aria-hidden size={18} /> : <ChevronUp aria-hidden size={18} />}
        </button>
      ) : null}
    </div>
  );

  const panelBody = (
    <div className="teamPanelBody" role="tabpanel">
      {tab === 'detail' ? (
        <SlotDetail
          onChangeSlot={onChangeSlot}
          onPickCard={() => focusTo({ tab: 'card' })}
          onSelect={(slot) => onFocus({ slot })}
          senzaiSummand={senzaiSummand}
          slotData={slotData}
        />
      ) : null}
      {tab === 'card' ? (
        <React.Fragment>
          <div className="swapRow">
            <span>交換位置</span>
            {SLOT_LABELS.map((label, i) => (i === focus.slot ? null : (
              <button
                key={label}
                disabled={!hasCard && slots[i].slotData.id === '-1'}
                onClick={() => onSwap(focus.slot, i)}
                type="button"
              >
                {label}
              </button>
            )))}
          </div>
          <CardPicker cardId={slotData.id} onPick={pickCard} slot={focus.slot} />
        </React.Fragment>
      ) : null}
      {tab === 'crystal' && hasCard ? (
        <CrystalPicker
          exs={exs}
          onPick={pickCrystal}
          onRemove={(index) => removeCrystal({ slot: focus.slot, index })}
          placed={placed}
          slot={focus.slot}
          target={crystalTarget}
        />
      ) : null}
      {tab === 'crystal' && !hasCard ? (
        <p className="pickerEmpty">
          {`${SLOT_LABELS[focus.slot]}還沒有卡片，先選一張卡才能裝結晶。`}
          <button
            className="pure-button button-small"
            onClick={() => focusTo({ tab: 'card' })}
            type="button"
          >
            選擇卡片
          </button>
        </p>
      ) : null}
      {tab === 'leaderEX' ? <LeaderEXPicker leaderEX={leaderEX} onPick={pickLeaderEX} /> : null}
    </div>
  );

  return (
    <section
      ref={sectionRef}
      className={`teamPanel ${narrow && drawerOpen ? 'is-drawer-open' : ''}`}
    >
      {/* The mini row and the tabs stick together, so scrolling never slides a tab under it. */}
      <div ref={sentinelRef} aria-hidden />
      <div ref={headRef} className={`teamPanelHead ${stuck ? 'is-stuck' : ''}`}>
        <MiniStrip
          focus={{ ...focus, crystal: crystalTarget }}
          leaderEX={leaderEX}
          onFocus={focusTo}
          onMoveCrystal={moveCrystal}
          onPick={dropPick}
          onPickLeaderEX={pickLeaderEX}
          onRemoveCard={removeCard}
          onRemoveCrystal={removeCrystal}
          onRemoveLeaderEX={() => pickLeaderEX('')}
          onSwap={onSwap}
          slots={slots}
        />
        {narrow ? null : tabBar}
      </div>
      {narrow ? (
        <div className={`teamDrawer ${drawerOpen ? 'is-open' : ''}`}>
          {tabBar}
          {drawerOpen ? panelBody : null}
        </div>
      ) : panelBody}
    </section>
  );
}

TeamPanel.propTypes = {
  focus: PanelFocusFormat.isRequired,
  onFocus: PropTypes.func.isRequired,
  slots: PropTypes.arrayOf(PropTypes.shape({
    slotData: SlotDataFormat.isRequired,
    summand: SenzaiSummandFormat.isRequired,
  })).isRequired,
  leaderEX: PropTypes.string.isRequired,
  onChangeSlot: PropTypes.func.isRequired,
  onChangeLeaderEX: PropTypes.func.isRequired,
  onSwap: PropTypes.func.isRequired,
  onMoveCrystal: PropTypes.func.isRequired,
};
