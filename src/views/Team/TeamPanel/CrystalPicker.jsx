import React from 'react';

import { Plus, X } from 'lucide-react';
import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import { SearchBar } from '../../../components';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetExCards from '../../../hooks/useGetExCards';
import CrystalIcon from '../CrystalIcon';

export const MAX_CRYSTALS = 3;

function EquippedCrystal({
  id, target, onTarget, onRemove,
}) {
  const { exCard } = useGetExCard(id);
  const attach = Number.parseInt(exCard.attachCost, 10);
  return (
    <li className={target ? 'is-target' : ''}>
      <button aria-pressed={target} className="equippedMain" onClick={onTarget} type="button">
        <CrystalIcon id={id} size={22} />
        <span>{exCard.name}</span>
        <small>{`COST+${Number.isNaN(attach) ? '?' : attach}`}</small>
      </button>
      <button
        aria-label={`卸下${exCard.name}`}
        className="equippedRemove"
        onClick={onRemove}
        title="卸下"
        type="button"
      >
        <X aria-hidden size={14} />
      </button>
    </li>
  );
}

EquippedCrystal.propTypes = {
  id: PropTypes.string.isRequired,
  target: PropTypes.bool.isRequired,
  onTarget: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

// Picks a 結晶 for one slot. The slot's 結晶 sit on top: click one to replace it, × to remove it,
// or 「新增結晶」 to add. target is the index a pick replaces, or null to add one.
export default function CrystalPicker({
  exs, target, onPick, onTarget, onRemove,
}) {
  const { exCards, search, triggerFilter } = useGetExCards();
  const full = target === null && exs.length >= MAX_CRYSTALS;

  const items = React.useMemo(
    () => exCards.map((exCard) => ({
      key: exCard.id,
      filename: exCard.smallFilename,
      no: `No.${exCard.id}`,
      name: exCard.name,
      selected: target !== null && exCard.id === exs[target],
    })),
    [exCards, exs, target],
  );

  let hint = '點下方的結晶加入這張卡。';
  if (target !== null) hint = `點下方的結晶替換第 ${target + 1} 顆。`;
  else if (full) hint = '已裝滿 3 顆，點上面的一顆來替換。';

  return (
    <div className="picker">
      <ul className="equippedCrystals">
        {exs.map((exId, i) => (
          <EquippedCrystal
            // eslint-disable-next-line react/no-array-index-key
            key={`${exId}-${i}`}
            id={exId}
            onRemove={() => onRemove(i)}
            onTarget={() => onTarget(i)}
            target={target === i}
          />
        ))}
        {exs.length < MAX_CRYSTALS ? (
          <li className={target === null ? 'is-target' : ''}>
            <button
              aria-pressed={target === null}
              className="equippedMain"
              onClick={() => onTarget(null)}
              type="button"
            >
              <Plus aria-hidden size={16} />
              <span>新增結晶</span>
            </button>
          </li>
        ) : null}
      </ul>
      <div className="pickerToolbar pure-form">
        <SearchBar
          onSearch={triggerFilter}
          placeholder="請輸入結晶編號、名字或效果"
          style={{ flexGrow: 1 }}
        />
      </div>
      <p className="pickerTarget">{hint}</p>
      {full ? null : (
        <PickerGrid key={search} emptyText="沒有符合的結晶。" items={items} onPick={onPick} />
      )}
    </div>
  );
}

CrystalPicker.propTypes = {
  exs: PropTypes.arrayOf(PropTypes.string).isRequired,
  target: PropTypes.number,
  onPick: PropTypes.func.isRequired,
  onTarget: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

CrystalPicker.defaultProps = {
  target: null,
};
