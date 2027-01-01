import React from 'react';

import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import { SearchBar, WikiImage } from '../../../components';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import useGetLeaderExCards from '../../../hooks/useGetLeaderExCards';
import useMediaQuery from '../../../hooks/useMediaQuery';

// Picks the team's 大結晶; its value is name plus rank, as the team code stores it.
export default function LeaderEXPicker({ leaderEX, onPick }) {
  const [search, setSearch] = React.useState('');
  const { leaderEXCards, triggerFilter } = useGetLeaderExCards();
  // On touch a tap only shows a 大結晶, as the game does; 套用, or a drag, applies it. A mouse
  // click applies at once. Applying any 大結晶 drops the preview.
  const [preview, setPreview] = React.useState(null);
  const previewed = preview?.leaderEX === leaderEX && preview.id !== leaderEX ? preview.id : null;
  const shownId = previewed ?? leaderEX;
  const current = useGetLeaderExCard(shownId);
  const pick = (id, { touch } = {}) => (touch ? setPreview({ id, leaderEX }) : onPick(id));
  const coarse = useMediaQuery('(pointer: coarse)');

  const items = React.useMemo(
    () => leaderEXCards.flatMap(([, group]) => group).map((leader) => ({
      key: `${leader.name}${leader.rank}`,
      filename: leader.small_filename,
      no: leader.rank,
      name: leader.name,
      title: `${leader.name} ${leader.rank}\n${leader.condition}\n${leader.skill}`,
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
      <div className="leaderEXCurrent">
        {shownId ? (
          <React.Fragment>
            <WikiImage filename={current.small_filename} height={40} width={40} />
            <span>
              <b>{`${current.name} ${current.rank}`}</b>
              <span>{current.condition}</span>
              <span>{current.skill}</span>
            </span>
            {previewed ? (
              <React.Fragment>
                <span className="crystalInfoLabel">預覽</span>
                <button className="pickerEquip" onClick={() => onPick(previewed)} type="button">
                  套用
                </button>
              </React.Fragment>
            ) : null}
          </React.Fragment>
        ) : (
          <span>
            {coarse
              ? '尚未選擇大結晶。點下方的大結晶看條件和效果，按「套用」或拖到大結晶列套用。'
              : '尚未選擇大結晶。點下方的大結晶就會套用並在這裡顯示條件和效果。'}
          </span>
        )}
      </div>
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
        onPick={pick}
      />
    </div>
  );
}

LeaderEXPicker.propTypes = {
  leaderEX: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};
