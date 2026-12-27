import React from 'react';

import { Crown, Link2, Sparkles } from 'lucide-react';
import PropTypes from 'prop-types';

import ChipMenu from './ChipMenu';
import { canEnterLegend, clamp, SlotDataFormat } from '../utils';

const SZ_SLOTS = Array.from({ length: 11 }, (_, i) => i);
const MANA_PRESETS = [0, 200, 400];

const TOGGLES = [
  {
    key: 'exas',
    label: 'EXAS',
    title: '啟用 EX-AS',
    Icon: Sparkles,
    isOn: (slot) => !!slot.exas,
    appliesTo: (card) => !!card.EXASData?.type,
    unavailable: '這張卡沒有 EX-AS',
  },
  {
    key: 'bond',
    label: '羈絆',
    title: '羈絆減免 COST（×0.8）',
    Icon: Link2,
    isOn: (slot) => slot.bond !== false,
    appliesTo: () => true,
    unavailable: '',
  },
  {
    key: 'legend',
    label: '傳奇',
    title: '傳奇型態（計入L潛能）',
    Icon: Crown,
    isOn: (slot) => !!slot.legend,
    appliesTo: canEnterLegend,
    unavailable: '這張卡沒有傳奇型態',
  },
];

function ManaPanel({ mana, onChange, close }) {
  const [text, setText] = React.useState(String(mana));
  const typed = React.useRef(false);

  const handlePreset = (value) => {
    if (value !== mana) onChange(value, { step: true });
    close();
  };

  // Only the first keystroke adds a history entry, so Back returns to the value before typing.
  const handleType = (e) => {
    setText(e.target.value);
    const parsed = Number.parseInt(e.target.value, 10);
    if (Number.isNaN(parsed)) return;
    const value = clamp(parsed, { min: 0, max: 400 });
    if (value === mana) return;
    onChange(value, { step: !typed.current });
    typed.current = true;
  };

  return (
    <div className="manaPanel">
      <div className="chipMenuOptions">
        {MANA_PRESETS.map((value) => (
          <button
            key={value}
            aria-pressed={value === mana}
            onClick={() => handlePreset(value)}
            type="button"
          >
            {`+${value}`}
          </button>
        ))}
      </div>
      <input
        aria-label="瑪娜（0～400）"
        inputMode="numeric"
        max={400}
        min={0}
        onChange={handleType}
        onKeyDown={(e) => e.key === 'Enter' && close()}
        type="number"
        value={text}
      />
    </div>
  );
}

ManaPanel.propTypes = {
  mana: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  close: PropTypes.func.isRequired,
};

export default function SlotControls({ card, slotData, onChange }) {
  const { idx, szSlot, mana } = slotData;

  const update = (key, value, options) => onChange({ ...slotData, [key]: value }, options);

  // Every member shows all toggles, so the row keeps its shape; one that cannot apply to the card
  // is disabled, unless an old team left it on and it has to be switched off.
  const toggles = idx === 5 ? [] : TOGGLES;

  return (
    <div className="slotControls">
      <ChipMenu className="szChip" label={`潛能 ${szSlot}`} title="潛能開啟數量">
        {(close) => (
          <div className="chipMenuOptions szOptions">
            {SZ_SLOTS.map((value) => (
              <button
                key={value}
                aria-pressed={value === szSlot}
                type="button"
                onClick={() => {
                  if (value !== szSlot) update('szSlot', value, { step: true });
                  close();
                }}
              >
                {value}
              </button>
            ))}
          </div>
        )}
      </ChipMenu>
      <ChipMenu className="manaChip" label={`瑪娜 +${mana}`} title="瑪娜">
        {(close) => (
          <ManaPanel
            close={close}
            mana={mana}
            onChange={(value, options) => update('mana', value, options)}
          />
        )}
      </ChipMenu>
      {toggles.map(({
        key, label, title, Icon, isOn, appliesTo, unavailable,
      }) => {
        const on = isOn(slotData);
        const applies = appliesTo(card);
        return (
          <button
            key={key}
            aria-pressed={on}
            className="slotChip toggleChip"
            disabled={!applies && !on}
            onClick={() => update(key, !on, { step: true })}
            title={applies ? title : unavailable}
            type="button"
          >
            <Icon aria-hidden size={12} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

SlotControls.propTypes = {
  card: PropTypes.shape({ EXASData: PropTypes.shape({}) }).isRequired,
  slotData: SlotDataFormat.isRequired,
  onChange: PropTypes.func.isRequired,
};
