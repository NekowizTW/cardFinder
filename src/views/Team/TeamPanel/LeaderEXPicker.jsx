import React from 'react';

import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import PickerInfo from './PickerInfo';
import { SearchBar, WikiImage } from '../../../components';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import useGetLeaderExCards from '../../../hooks/useGetLeaderExCards';
import useMediaQuery from '../../../hooks/useMediaQuery';
import { COARSE_POINTER } from '../utils';

// Picks the team's 大結晶; its value is name plus rank, as the team code stores it.
export default function LeaderEXPicker({ leaderEX, onPick }) {
  const [search, setSearch] = React.useState('');
  const { leaderEXCards, triggerFilter } = useGetLeaderExCards();
  const [inspected, setInspected] = React.useState(null);
  // On touch a tap only shows a 大結晶, as the game does; 套用, or a drag, applies it. A mouse
  // shows one by hovering, so its click applies at once. Applying any 大結晶 drops the preview.
  const [preview, setPreview] = React.useState(null);
  const previewed = preview?.leaderEX === leaderEX && preview.id !== leaderEX ? preview.id : null;
  // Left stale, a preview would come back when Back restores the 大結晶 it was for.
  if (preview !== null && previewed === null) setPreview(null);
  const shownId = inspected ?? previewed ?? leaderEX;
  const current = useGetLeaderExCard(shownId);
  const pick = (id, { touch } = {}) => (touch ? setPreview({ id, leaderEX }) : onPick(id));
  const coarse = useMediaQuery(COARSE_POINTER);

  const items = React.useMemo(
    () => leaderEXCards.flatMap(([, group]) => group).map((leader) => ({
      key: `${leader.name}${leader.rank}`,
      filename: leader.small_filename,
      no: leader.rank,
      name: leader.name,
      selected: `${leader.name}${leader.rank}` === (previewed ?? leaderEX),
    })),
    [leaderEX, leaderEXCards, previewed],
  );

  const handleSearch = (value) => {
    setSearch(value);
    triggerFilter(value);
  };

  return (
    <div className="picker">
      <section aria-label="大結晶說明" aria-live="polite" className="pickerInfo">
        {shownId ? (
          <PickerInfo
            key={shownId}
            head={(
              <React.Fragment>
                <WikiImage filename={current.small_filename} height={20} width={20} />
                <b>{`${current.name} ${current.rank}`}</b>
                <span className="pickerInfoLabel">{shownId === leaderEX ? '已套用' : '預覽'}</span>
                {shownId === previewed ? (
                  <button className="pickerEquip" onClick={() => onPick(previewed)} type="button">
                    套用
                  </button>
                ) : null}
              </React.Fragment>
            )}
          >
            <span className="pickerInfoLine">{current.condition}</span>
            <span className="pickerInfoLine">{current.skill}</span>
          </PickerInfo>
        ) : (
          <p>
            {coarse
              ? '尚未選擇大結晶。點下方的大結晶看條件和效果，按「套用」或拖到大結晶列套用。'
              : '尚未選擇大結晶。點下方的大結晶套用。'}
          </p>
        )}
      </section>
      <div className="pickerToolbar pure-form">
        <SearchBar
          onSearch={handleSearch}
          placeholder="請輸入大結晶名字、條件或效果"
          style={{ flexGrow: 1 }}
        />
        <button
          className="pure-button button-error"
          disabled={!leaderEX}
          onClick={() => onPick('')}
          type="button"
        >
          取消大結晶
        </button>
      </div>
      <PickerGrid
        key={search}
        dragKind="leaderEX"
        emptyText="沒有符合的大結晶。"
        items={items}
        onInspect={setInspected}
        onPick={pick}
      />
    </div>
  );
}

LeaderEXPicker.propTypes = {
  leaderEX: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};
