import React from 'react';

import { CustomSwitch } from '../../../../components';
import SlotContext from '../SlotContext';

export default function EditConfig() {
  const { slotData, onUpdate } = React.useContext(SlotContext);
  const [tempSzSlot, setTempSzSlot] = React.useState(slotData.szSlot.toString());
  const [tempMana, setTempMana] = React.useState(slotData.mana.toString());

  const handleChangeSzSlot = (e) => {
    const parsedVal = Number.parseInt(e.target.value, 10) || slotData.szSlot;
    onUpdate(parsedVal, 'szSlot');
    setTempSzSlot(e.target.value);
  };

  const handleChangeMana = (e) => {
    const parsedVal = Number.parseInt(e.target.value, 10);
    onUpdate(Number.isNaN(parsedVal) ? slotData.mana : parsedVal, 'mana');
    setTempMana(e.target.value);
  };

  const handleChangeManaFixed = (value) => {
    onUpdate(value, 'mana');
    setTempMana(value.toString());
  };

  const handleChangeEXAS = (checked) => {
    if (slotData.idx === 5) return;
    onUpdate(checked, 'exas');
  };

  const handleChangeLegend = (checked) => {
    if (slotData.idx === 5) return;
    onUpdate(checked, 'legend');
  };

  const handleChangeBond = (checked) => {
    if (slotData.idx === 5) return;
    onUpdate(checked, 'bond');
  };

  return (
    <div className="pure-u-1 pure-form pure-form-aligned">
      <div className="pure-control-group">
        <label htmlFor="szSlotInput">潛能</label>
        <input
          id="szSlotInput"
          max={10}
          min={0}
          onChange={handleChangeSzSlot}
          type="number"
          value={tempSzSlot}
        />
        <span className="pure-form-message-inline">
          可調整卡片的潛能開啟數量
        </span>
      </div>
      <div className="pure-control-group">
        <label htmlFor="manaInput">瑪娜</label>
        <input
          id="manaInput"
          max={400}
          min={0}
          onChange={handleChangeMana}
          type="number"
          value={tempMana}
        />
        <span className="pure-form-message-inline">
          可調整卡片的瑪娜值，或是使用下方的快捷按鈕迅速調整
        </span>
      </div>
      <div className="pure-controls">
        <div className="pure-button-group" role="group">
          <button
            className="pure-button button-small"
            onClick={() => handleChangeManaFixed(0)}
            type="button"
          >
            0
          </button>
          <button
            className="pure-button button-small"
            onClick={() => handleChangeManaFixed(200)}
            type="button"
          >
            +200
          </button>
          <button
            className="pure-button button-small"
            onClick={() => handleChangeManaFixed(400)}
            type="button"
          >
            +400
          </button>
        </div>
      </div>
      <div className="pure-controls">
        <CustomSwitch
          checked={slotData.exas}
          disabled={slotData.idx === 5}
          label="啟用EXAS"
          onChange={handleChangeEXAS}
        />
      </div>
      <div className="pure-controls">
        <CustomSwitch
          checked={slotData.idx !== 5 && slotData.bond !== false}
          disabled={slotData.idx === 5}
          label="羈絆減免 COST（×0.8）"
          onChange={handleChangeBond}
        />
      </div>
      <div className="pure-controls">
        <CustomSwitch
          checked={slotData.idx !== 5 && !!slotData.legend}
          disabled={slotData.idx === 5}
          label="傳奇型態（計入L潛能）"
          onChange={handleChangeLegend}
        />
      </div>
    </div>
  );
}
