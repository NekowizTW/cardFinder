import React from 'react';

import { useDispatch, useSelector } from 'react-redux';

import { initCards } from '../actions/cardsActions';
import { matchesQuery, normalizeText, parseQuery } from '../helper/crystalTerms';
import { FETCH_STATUS } from '../model/variables';

const getLeaderEXGroupLabel = ({ name, small_filename: smallFilename }) => {
  const nameWithRank = smallFilename.replace(/精靈大結晶_(.*)\.png/, '$1');
  const rank = nameWithRank.replace(name, '');

  return `${name}${rank.length > 0 ? `(${rank})` : ''}`;
};

export default function useGetLeaderExCards() {
  const dispatch = useDispatch();
  const [search, setSearch] = React.useState('');
  const { sourceLeaderEXCards, status } = useSelector((state) => state.cards);

  const rows = React.useMemo(
    () => sourceLeaderEXCards.map((leaderEXCard) => ({
      leaderEXCard,
      texts: [leaderEXCard.name, leaderEXCard.condition, leaderEXCard.skill].map(normalizeText),
    })),
    [sourceLeaderEXCards],
  );
  const matchers = React.useMemo(() => parseQuery(search), [search]);
  const patterns = React.useMemo(() => matchers.flatMap((matcher) => matcher.patterns), [matchers]);

  const leaderEXCards = React.useMemo(
    () => {
      const groups = rows
        .filter((row) => matchesQuery(matchers, row))
        .reduce((acc, { leaderEXCard }) => {
          const label = getLeaderEXGroupLabel(leaderEXCard);

          if (!Object.hasOwn(acc, label)) {
            acc[label] = [];
          }

          acc[label].push(leaderEXCard);

          return acc;
        }, {});

      return Object.entries(groups);
    },
    [rows, matchers],
  );

  const triggerFilter = (value) => setSearch(value);

  React.useEffect(() => {
    if (FETCH_STATUS.refetchReady(status)) {
      dispatch(initCards());
    }
  }, [dispatch, status]);

  return {
    leaderEXCards,
    patterns,
    status,
    triggerFilter,
  };
}
