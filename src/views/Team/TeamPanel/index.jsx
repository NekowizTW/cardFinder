import React from 'react';

import PropTypes from 'prop-types';

import CardPicker from './CardPicker';
import CrystalPicker, { MAX_CRYSTALS } from './CrystalPicker';
import LeaderEXPicker from './LeaderEXPicker';
import MiniStrip from './MiniStrip';
import SlotDetail from './SlotDetail';
import { SenzaiSummandFormat, SLOT_LABELS, SlotDataFormat } from '../utils';
import './style.scss';
import './touchDrag';

const TABS = [
  { key: 'detail', label: '詳情' },
  { key: 'card', label: '更換' },
  { key: 'crystal', label: '結晶' },
  { key: 'leaderEX', label: '大結晶' },
];

const PanelFocusFormat = PropTypes.shape({
  tab: PropTypes.oneOf(TABS.map(({ key }) => key)).isRequired,
  slot: PropTypes.number.isRequired,
  crystal: PropTypes.number,
});

// The panel under the strip. focus says which tab is open, which slot it works on, and for the
// 結晶 tab which 結晶 it replaces (null adds one). Every pick applies at once as a history step.
export default function TeamPanel({
  focus, onFocus, slots, leaderEX, onChangeSlot, onChangeLeaderEX, onSwap,
}) {
  const { tab, crystal } = focus;
  const sentinelRef = React.useRef(null);
  const [stuck, setStuck] = React.useState(false);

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

  const pickCrystal = (exId) => {
    if (crystal !== null) {
      if (exs[crystal] !== exId) onChangeSlot({ ...slotData, exs: exs.with(crystal, exId) });
    } else if (exs.length < MAX_CRYSTALS) {
      onChangeSlot({ ...slotData, exs: [...exs, exId] });
    }
  };

  // Removing a 結晶 shifts the ones after it, so the target follows the 結晶 it pointed at.
  const removeCrystal = (index) => {
    onChangeSlot({ ...slotData, exs: exs.filter((_, i) => i !== index) });
    if (crystal === index) onFocus({ crystal: null });
    else if (crystal !== null && crystal > index) onFocus({ crystal: crystal - 1 });
  };

  const pickLeaderEX = (value) => {
    if (value !== leaderEX) onChangeLeaderEX(value);
  };

  return (
    <section className="teamPanel">
      {/* The mini row and the tabs stick together, so scrolling never slides a tab under it. */}
      <div ref={sentinelRef} aria-hidden />
      <div className={`teamPanelHead ${stuck ? 'is-stuck' : ''}`}>
        <MiniStrip focus={focus} leaderEX={leaderEX} onFocus={onFocus} slots={slots} />
        <div className="teamPanelTabs" role="tablist">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              aria-selected={tab === key}
              onClick={() => onFocus({ tab: key, ...(key === 'crystal' && { crystal: null }) })}
              role="tab"
              type="button"
            >
              {label}
            </button>
          ))}
          {tab !== 'leaderEX' && tab !== 'detail' ? (
            <span className="teamPanelTarget">{`目標：${SLOT_LABELS[focus.slot]}`}</span>
          ) : null}
        </div>
      </div>
      <div className="teamPanelBody" role="tabpanel">
        {tab === 'detail' ? (
          <SlotDetail
            onChangeSlot={onChangeSlot}
            onPickCard={() => onFocus({ tab: 'card' })}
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
            onRemove={removeCrystal}
            onTarget={(index) => onFocus({ crystal: index })}
            target={crystal}
          />
        ) : null}
        {tab === 'crystal' && !hasCard ? (
          <p className="pickerEmpty">
            {`${SLOT_LABELS[focus.slot]}還沒有卡片，先選一張卡才能裝結晶。`}
            <button
              className="pure-button button-small"
              onClick={() => onFocus({ tab: 'card' })}
              type="button"
            >
              選擇卡片
            </button>
          </p>
        ) : null}
        {tab === 'leaderEX' ? <LeaderEXPicker leaderEX={leaderEX} onPick={pickLeaderEX} /> : null}
      </div>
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
};
