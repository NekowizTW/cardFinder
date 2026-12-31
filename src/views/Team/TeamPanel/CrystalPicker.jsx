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
function CrystalInfo({
  id, label, equipLabel, onEquip, onRemove,
}) {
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
        {onEquip ? (
          <button className="pickerEquip" onClick={onEquip} type="button">{equipLabel}</button>
        ) : null}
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
  equipLabel: PropTypes.string,
  onEquip: PropTypes.func,
  onRemove: PropTypes.func,
};

CrystalInfo.defaultProps = {
  equipLabel: '裝上',
  onEquip: undefined,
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
  // On touch a tap only shows a 結晶, as the game does; 裝上, or a drag, equips it. A mouse shows
  // one by hovering, so its click equips at once. Putting any 結晶 on drops the preview.
  const [preview, setPreview] = React.useState(null);
  const previewed = preview?.slot === slot && preview.placed === placed ? preview.id : null;
  const pick = (id, { touch } = {}) => (touch ? setPreview({ slot, id, placed }) : onPick(id));

  const items = React.useMemo(
    () => exCards.map((exCard) => ({
      key: exCard.id,
      filename: exCard.smallFilename,
      no: `No.${exCard.id}`,
      name: exCard.name,
      selected: exCard.id === previewed || (target !== null && exCard.id === exs[target]),
    })),
    [exCards, exs, target, previewed],
  );

  // Adding, there is no targeted 結晶, so the panel keeps the one just put on while it is on.
  let current = target === null ? null : exs[target];
  if (current === null && placed.slot === slot && exs.includes(placed.id)) current = placed.id;
  const shown = inspected ?? previewed ?? current;

  let label = '已裝備';
  if (shown !== current) label = '預覽';
  else if (target !== null) label = '點下方的結晶替換';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const equip = shown === previewed && previewed !== current ? () => onPick(previewed) : undefined;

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
          <p>{coarse ? '點下方的結晶看說明，按「裝上」或拖到隊員身上裝備。' : '點下方的結晶加入這張卡。'}</p>
        ) : (
          // Keyed by 結晶, so another one starts folded.
          <CrystalInfo
            key={shown}
            equipLabel={target === null ? '裝上' : '替換'}
            id={shown}
            label={label}
            onEquip={equip}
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
        onPick={pick}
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
