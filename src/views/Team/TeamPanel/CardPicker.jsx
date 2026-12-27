import React from 'react';

import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import PickerGrid from './PickerGrid';
import {
  resetFilters, setBasicPropsFilter, setSearchFilter,
} from '../../../actions/filtersActions';
import { SearchBar } from '../../../components';
import useGetFilteredCards from '../../../hooks/useGetFilteredCards';
import { PROPS2, PROPS } from '../../../model/variables';

// A single-attribute card has an empty 副屬性, so 「單」 is simply that value. The card list's
// filter already matches it, and its 副屬性 select shows it by label.
const SUB_PROPS = [...PROPS2, { value: '', label: '單屬性' }];

// Players name a card by attribute, as in 「火水」 or 「火單」, so the main and sub attribute
// each get a row of chips.
const PROP_ROWS = [
  { key: 'prop', label: '主', options: PROPS },
  { key: 'prop2', label: '副', options: SUB_PROPS },
];

const LIST_FILTERS = ['prop', 'prop2', 'breed', 'rank', 'as', 'as2', 'ss', 'ss2', 'senzai',
  'exasCondition', 'exasType'];

// Whether the shared filters are where 重置 would put them, so 重置 has nothing to do.
const atDefaults = (filters) => !filters.search && filters.isMaxEvo && !filters.isHaifu
  && !filters.isSelectedOnly && LIST_FILTERS.every((key) => !filters[key]?.length);

// Picks the card for one slot. It shares the search filters with the card list page.
export default function CardPicker({ slot, cardId, onPick }) {
  const dispatch = useDispatch();
  const inputRef = React.useRef(null);
  const { filteredCards } = useGetFilteredCards();
  const sourceCards = useSelector((state) => state.cards.sourceCards);
  const filters = useSelector((state) => state.filters);
  const {
    prop, prop2, breed, rank,
  } = filters;
  const chosen = { prop, prop2 };

  // Newest first. Some IDs carry a suffix (「7498-2」), which plain subtraction turns into NaN and
  // a scrambled order, so compare the number and fall back to the whole ID.
  const items = React.useMemo(
    () => filteredCards
      .toSorted((lhs, rhs) => (Number.parseInt(rhs.id, 10) - Number.parseInt(lhs.id, 10))
        || rhs.id.localeCompare(lhs.id))
      .map((card) => ({
        key: card.id,
        filename: card.small_filename,
        no: `No.${card.id}`,
        name: card.name,
        selected: card.id === cardId,
      })),
    [cardId, filteredCards],
  );

  // A new filter starts the grid over at its first page.
  const gridKey = [
    filters.search,
    ...prop.map(({ value }) => value), '/', ...prop2.map(({ value }) => value || '單'),
  ].join('-');

  // Copying a guide fills slot after slot by card ID, so each new slot puts the cursor in the
  // search box with the old text selected. Only with a mouse: on a phone it would pop the
  // keyboard over the picker.
  React.useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [slot]);

  // Enter picks the card whose ID was typed, without waiting for the search to catch up, or the
  // only card left in the results.
  const handleEnter = (value) => {
    const exact = sourceCards.find(({ id }) => id === value.trim());
    if (exact) onPick(exact.id);
    else if (items.length === 1) onPick(items[0].key);
  };

  const isChosen = (key, option) => chosen[key].some(({ value }) => value === option.value);

  const toggleProp = (key, option) => dispatch(setBasicPropsFilter({
    prop,
    prop2,
    breed,
    rank,
    [key]: isChosen(key, option)
      ? chosen[key].filter(({ value }) => value !== option.value)
      : [...chosen[key], option],
  }));

  return (
    <div className="picker">
      <div className="pickerToolbar pure-form">
        <SearchBar
          defaultValue={filters.search ?? ''}
          inputRef={inputRef}
          onEnter={handleEnter}
          onSearch={(search) => dispatch(setSearchFilter({ search }))}
          placeholder="請輸入卡片編號或卡片名字"
          style={{ flexGrow: 1 }}
        />
        <button
          className="pure-button"
          disabled={atDefaults(filters)}
          onClick={() => dispatch(resetFilters())}
          type="button"
        >
          重置
        </button>
        <button
          className="pure-button button-error"
          disabled={cardId === '-1'}
          onClick={() => onPick('-1')}
          type="button"
        >
          移除卡片
        </button>
      </div>
      {PROP_ROWS.map(({ key, label, options }) => (
        <div key={key} className="pickerProps">
          <span className="pickerPropsLabel">{label}</span>
          {options.map((option) => (
            <button
              key={option.value || 'single'}
              aria-pressed={isChosen(key, option)}
              className={`propChip prop-${option.value || 'single'}`}
              onClick={() => toggleProp(key, option)}
              type="button"
              title={option.value
                ? `${label}屬性為${option.label}`
                : '只有主屬性、沒有副屬性的卡片'}
            >
              {option.value || '單'}
            </button>
          ))}
        </div>
      ))}
      <PickerGrid
        key={gridKey}
        emptyText="沒有符合的卡片。"
        items={items}
        onPick={onPick}
      />
    </div>
  );
}

CardPicker.propTypes = {
  slot: PropTypes.number.isRequired,
  cardId: PropTypes.string.isRequired,
  onPick: PropTypes.func.isRequired,
};
