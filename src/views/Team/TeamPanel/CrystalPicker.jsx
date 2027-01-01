import React from 'react';

import { X } from 'lucide-react';
import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import { SearchBar, SkillText } from '../../../components';
import useGetExCard from '../../../hooks/useGetExCard';
import useGetExCards from '../../../hooks/useGetExCards';
import useGetSenzai from '../../../hooks/useGetSenzai';
import useMediaQuery from '../../../hooks/useMediaQuery';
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
  equipLabel: PropTypes.string.isRequired,
  onEquip: PropTypes.func,
  onRemove: PropTypes.func,
};

CrystalInfo.defaultProps = {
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
  // one by hovering, so its click equips at once. Putting any 結晶 on, or choosing another place
  // in the mini row, drops the preview.
  const [preview, setPreview] = React.useState(null);
  const previewed = preview?.slot === slot && preview.target === target
    && preview.placed === placed ? preview.id : null;
  const pick = (id, { touch } = {}) => (touch
    ? setPreview({
      slot, target, placed, id,
    })
    : onPick(id));
  const coarse = useMediaQuery('(pointer: coarse)');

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

  // The one just put on, by a tap or a drop, stays in the panel while it is on; otherwise the
  // panel shows the 結晶 a pick replaces.
  const replaced = target === null ? null : exs[target];
  const justPlaced = placed.slot === slot && exs.includes(placed.id) ? placed.id : null;
  const looking = inspected ?? previewed;
  const shown = looking ?? justPlaced ?? replaced;

  // Adding, even a 結晶 the member already has is one more.
  const isNew = (id) => id !== null && (target === null || id !== replaced);
  let label = '已裝備';
  if (isNew(looking)) label = '預覽';
  else if (shown === replaced) label = '點下方的結晶替換';
  const equip = shown === previewed && isNew(previewed) ? () => onPick(previewed) : undefined;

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
            onRemove={shown === replaced ? () => onRemove(target) : undefined}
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
