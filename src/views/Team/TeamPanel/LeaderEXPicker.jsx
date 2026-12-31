import React from 'react';

import PropTypes from 'prop-types';

import PickerGrid from './PickerGrid';
import { SearchBar, WikiImage } from '../../../components';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import useGetLeaderExCards from '../../../hooks/useGetLeaderExCards';

// Picks the team's 大結晶; its value is name plus rank, as the team code stores it.
export default function LeaderEXPicker({ leaderEX, onPick }) {
  const [search, setSearch] = React.useState('');
  const { leaderEXCards, triggerFilter } = useGetLeaderExCards();
  const current = useGetLeaderExCard(leaderEX);

  const items = React.useMemo(
    () => leaderEXCards.flatMap(([, group]) => group).map((leader) => ({
      key: `${leader.name}${leader.rank}`,
      filename: leader.small_filename,
      no: leader.rank,
      name: leader.name,
      title: `${leader.name} ${leader.rank}\n${leader.condition}\n${leader.skill}`,
      selected: `${leader.name}${leader.rank}` === leaderEX,
    })),
    [leaderEX, leaderEXCards],
  );

  const handleSearch = (value) => {
    setSearch(value);
    triggerFilter(value);
  };

  return (
    <div className="picker">
      {/* A pick applies at once and Back undoes it, so tapping a tile is also how to read it. */}
      <div className="leaderEXCurrent">
        {leaderEX ? (
          <React.Fragment>
            <WikiImage filename={current.small_filename} height={40} width={40} />
            <span>
              <b>{`${current.name} ${current.rank}`}</b>
              <span>{current.condition}</span>
              <span>{current.skill}</span>
            </span>
          </React.Fragment>
        ) : <span>尚未選擇大結晶。點下方的大結晶就會套用並在這裡顯示條件和效果。</span>}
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
        onPick={onPick}
      />
    </div>
  );
}

LeaderEXPicker.propTypes = {
  leaderEX: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};
