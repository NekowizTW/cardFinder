import React from 'react';

import { useDispatch, useSelector } from 'react-redux';

import { initCards } from '../actions/cardsActions';
import { indexCrystals, matchesQuery, parseQuery } from '../helper/crystalTerms';
import { FETCH_STATUS } from '../model/variables';

export default function useGetExCards() {
  const dispatch = useDispatch();
  const [search, setSearch] = React.useState('');
  const {
    sourceSenzais, sourceEXCards, sourceCrystalTerms, status,
  } = useSelector((state) => state.cards);

  // A crystal's effect is its 潛能 text, so each crystal is joined with its 潛能 once, when the
  // data arrives.
  const { rows, terms, termByKey } = React.useMemo(
    () => indexCrystals(sourceEXCards, sourceSenzais, sourceCrystalTerms),
    [sourceEXCards, sourceSenzais, sourceCrystalTerms],
  );
  const matchers = React.useMemo(() => parseQuery(search, termByKey), [search, termByKey]);
  const exCards = React.useMemo(
    () => rows.filter((row) => matchesQuery(matchers, row)),
    [rows, matchers],
  );
  const patterns = React.useMemo(() => matchers.flatMap((matcher) => matcher.patterns), [matchers]);

  const triggerFilter = (value) => setSearch(value);

  React.useEffect(() => {
    if (FETCH_STATUS.refetchReady(status)) {
      dispatch(initCards());
    }
  }, [dispatch, status]);

  return {
    exCards,
    patterns,
    search,
    status,
    terms,
    triggerFilter,
  };
}
