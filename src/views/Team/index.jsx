import React from 'react';

import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';

import Builder from './Builder';
import Introduction from './Introduction';
import Statistics from './Statistics';
import { TeamHistoryProvider } from './teamHistory';
import { decode, encode } from './utils';
import { RestoreTeam } from '../../actions/teamActions';
import { LoadingOverlay } from '../../components';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import useGetCard from '../../hooks/useGetCard';
import { FETCH_STATUS } from '../../model/variables';

export default function Team() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { team = '' } = useParams();
  const { status } = useGetCard('10000');
  const teamCode = useSelector(({ team: { leaderEX, teamSlot, helperSlot } }) => (
    encode({ leaderEX, teamSlot, helperSlot })));
  // The URL code whose team is in the store; until then the store may hold an older team.
  const [restored, setRestored] = React.useState(null);

  const ready = !team || restored === team;

  useDocumentTitle('隊伍生成');

  React.useEffect(() => {
    if (!team) return undefined;
    let live = true;
    dispatch(RestoreTeam(decode(team))).then(() => {
      if (live) setRestored(team);
    });
    return () => {
      live = false;
    };
  }, [dispatch, team]);

  const pushNext = React.useRef(false);
  const markHistoryStep = React.useCallback(() => {
    pushNext.current = true;
  }, []);

  // Keep the address bar on the edited team, so a reload or bookmark keeps every edit.
  React.useEffect(() => {
    if (!ready || teamCode === team) return;
    const replace = !pushNext.current;
    pushNext.current = false;
    // Keep the scroll position: the root ScrollRestoration would jump a new entry to the top.
    navigate(teamCode ? `/team/${teamCode}` : '/team', { replace, preventScrollReset: true });
  }, [navigate, ready, team, teamCode]);

  if (status !== FETCH_STATUS.SUCCESS) {
    return (
      <LoadingOverlay />
    );
  }

  return (
    <TeamHistoryProvider value={markHistoryStep}>
      <Builder />
      <Statistics />
      <Introduction />
    </TeamHistoryProvider>
  );
}
