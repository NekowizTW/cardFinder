import React from 'react';

import { X } from 'lucide-react';
import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import { SearchBar, SkillText } from '../../../components';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetExCards from '../../../hooks/useGetExCards';
import useGetSenzai from '../../../hooks/useGetSenzai';
import CrystalIcon from '../CrystalIcon';

// The 結晶 in focus, spelled out: the mini row only has room for its icon. A long effect is cut
// to fit; a tap on it lays the whole text over the tiles instead of pushing them down.
function CrystalInfo({ id, label, onRemove }) {
  const { exCard } = useGetExCard(id);
  const { info } = useGetSenzai(exCard.senzai_1);
  const attach = Number.parseInt(exCard.attachCost, 10);
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div className={`crystalInfoCard ${expanded ? 'is-expanded' : ''}`}>
      <div className="crystalInfoHead">
        <CrystalIcon id={id} size={20} />
        <b>{exCard.name}</b>
        <small>{`COST+${Number.isNaN(attach) ? '?' : attach}`}</small>
        <span className="crystalInfoLabel">{label}</span>
        {onRemove ? (
          <button className="pickerRemove" onClick={onRemove} type="button">
            <X aria-hidden size={12} />
            卸下這顆
          </button>
        ) : null}
      </div>
      <button
        aria-expanded={expanded}
        className="crystalInfoText"
        onClick={() => setExpanded(!expanded)}
        type="button"
      >
        <SkillText text={info || exCard.senzai_1} />
      </button>
    </div>
  );
}

CrystalInfo.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onRemove: PropTypes.func,
};

CrystalInfo.defaultProps = {
  onRemove: undefined,
};

// Picks a 結晶 for one slot. The mini row above says which: tap one of its 結晶 to replace it,
// or a free place to add one. target is the index a pick replaces, or null to add one. A tile
// can also be dragged onto any member.
export default function CrystalPicker({
  slot, exs, target, placed, onPick, onRemove,
}) {
  const { exCards, search, triggerFilter } = useGetExCards();
  const [inspected, setInspected] = React.useState(null);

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

  // Adding, there is no targeted 結晶, so the panel keeps the one just put on while it is on.
  let current = target === null ? null : exs[target];
  if (current === null && placed.slot === slot && exs.includes(placed.id)) current = placed.id;
  const shown = inspected ?? current;

  let label = '已裝備';
  if (shown !== current) label = '預覽';
  else if (target !== null) label = '點下方的結晶替換';

  return (
    <div className="picker">
      <div className="pickerToolbar pure-form">
        <SearchBar
          onSearch={triggerFilter}
          placeholder="請輸入結晶編號、名字或效果"
          style={{ flexGrow: 1 }}
        />
      </div>
      {/* Its height is fixed: a panel that grew under the mouse would push the tiles away. */}
      <section aria-label="結晶說明" aria-live="polite" className="crystalInfo">
        {shown === null ? (
          <p>點下方的結晶加入這張卡。</p>
        ) : (
          // Keyed by 結晶, so another one starts folded.
          <CrystalInfo
            key={shown}
            id={shown}
            label={label}
            onRemove={target !== null && shown === exs[target]
              ? () => onRemove(target) : undefined}
          />
        )}
      </section>
      <PickerGrid
        key={search}
        dragKind="crystal"
        emptyText="沒有符合的結晶。"
        items={items}
        onInspect={setInspected}
        onPick={onPick}
      />
    </div>
  );
}

CrystalPicker.propTypes = {
  slot: PropTypes.number.isRequired,
  exs: PropTypes.arrayOf(PropTypes.string).isRequired,
  target: PropTypes.number,
  placed: PropTypes.shape({ slot: PropTypes.number, id: PropTypes.string }).isRequired,
  onPick: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

CrystalPicker.defaultProps = {
  target: null,
};
