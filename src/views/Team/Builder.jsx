import React from 'react';

import { Eraser } from 'lucide-react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import './style.scss';
import useMarkHistoryStep from './teamHistory';
import TeamPanel from './TeamPanel';
import TeamShow from './TeamShow';
import {
  canEnterLegend, EMPTY_SUMMAND, encode, NARROW_SCREEN, slotCost,
} from './utils';
import {
  ClearTeam, MoveCrystal, SetHelperMode, SetLeaderEXData, SetLegendMode, SetTeamSlotData,
  SwapTeamSlots, UpdateCalculation,
} from '../../actions/teamActions';
import { CustomSwitch } from '../../components';

const getPagePrefix = () => {
  const lstSlash = window.location.href.lastIndexOf('team') + 4;
  return window.location.href.substring(0, lstSlash);
};

const VIEWS = [
  { key: 'edit', label: '編輯' },
  { key: 'show', label: '顯示' },
];

// Building a team and showing it are two jobs: 編輯 is laid out for changing the team, 顯示 for
// reading and sharing it. They share the team state and the calculation below.
export default function Builder({ view, onViewChange }) {
  const [dismiss, setDismiss] = React.useState(false);
  const [focus, setFocus] = React.useState({ tab: 'detail', slot: 0, crystal: null });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const markHistoryStep = useMarkHistoryStep();
  const panelRef = React.useRef(null);
  const {
    leaderEX, teamSlot, helperSlot, withHelper, isCalculated, calculated,
    calculatedWithHelper, errorSenzai,
  } = useSelector((state) => state.team);
  const { sourceCards, sourceEXCards } = useSelector((state) => state.cards);

  const teamCode = React.useMemo(
    () => encode({ leaderEX, teamSlot, helperSlot }),
    [leaderEX, teamSlot, helperSlot],
  );
  const teamFullUrl = `${getPagePrefix()}/${teamCode}`;

  const reportMessage = ['使用隊伍搜尋器計算潛能時發生問題，潛能列表如下：', ...errorSenzai].join('\n');
  const reportLink = [
    'https://docs.google.com/forms/d/e/',
    '1FAIpQLSee_Qv-mXFiYq5T3eFhjRR4zU21ut9FUKGLU4ud53RJv0aSgw/viewform?usp=pp_url',
    `&entry.1990257246=${encodeURIComponent(reportMessage)}`,
    `&entry.1921144916=${encodeURIComponent(teamFullUrl)}`,
  ].join('');

  // A new history entry rather than a replace, so the browser's back button restores the team.
  // The store empties first; the route is then already in step and is not rewritten back.
  const handleClear = () => {
    dispatch(ClearTeam());
    navigate('/team');
  };

  // Every edit applies at once. One that finishes in one action is a history step, so Back
  // undoes it; typing a 瑪娜 value passes step: false after its first key.
  const handleChangeLeaderEX = (newValue) => {
    setDismiss(false);
    markHistoryStep();
    dispatch(SetLeaderEXData({ leaderEX: newValue }));
  };

  const handleChangeSlotData = (newValue, { step } = { step: true }) => {
    setDismiss(false);
    if (step) markHistoryStep();
    dispatch(SetTeamSlotData({ index: newValue.idx, slotData: newValue }));
  };

  const handleSwapSlots = (a, b) => {
    setDismiss(false);
    markHistoryStep();
    dispatch(SwapTeamSlots({ a, b }));
  };

  const handleMoveCrystal = (from, to) => {
    setDismiss(false);
    markHistoryStep();
    dispatch(MoveCrystal({ from, to }));
  };

  const handleLegendMode = (checked) => {
    markHistoryStep();
    dispatch(SetLegendMode({ legend: checked }));
  };

  // Choosing another slot starts the 結晶 tab over at adding one, so a stale index never leaks
  // into a slot with fewer 結晶.
  const handleFocus = (next) => {
    setFocus((prev) => {
      const merged = { ...prev, ...next };
      if (next.slot !== undefined && next.slot !== prev.slot && next.crystal === undefined) {
        merged.crystal = null;
      }
      return merged;
    });
    // Opening a tab pins the panel, with its mini team row, to the top of the screen, as the
    // game keeps its team row and picker on one screen. On a narrow screen the drawer that opens
    // with the tab does it.
    if (next.tab !== undefined && !window.matchMedia(NARROW_SCREEN).matches
      && Math.abs(panelRef.current.getBoundingClientRect().top) > 2) {
      panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  React.useEffect(() => {
    if (!isCalculated) {
      dispatch(UpdateCalculation({ team: [...teamSlot, helperSlot] }));
    }
  }, [dispatch, helperSlot, isCalculated, teamSlot]);

  const members = teamSlot.filter(({ id }) => id !== '-1');
  const allLegend = members.length > 0 && members.every(({ legend }) => legend);
  const anyCanLegend = members.some(({ id }) => {
    const card = sourceCards.find((source) => source.id === id);
    return card && canEnterLegend(card);
  });

  // The in-game team screen shows stats before a helper is picked; the helper's own row only
  // makes sense with the helper counted.
  const summandOf = (idx) => (withHelper || idx === 5 ? calculatedWithHelper : calculated)[idx];

  // The in-game team COST counts the leader and the four members, not the helper.
  const totalCost = teamSlot.reduce((sum, slot, idx) => {
    const card = sourceCards.find(({ id }) => id === slot.id);
    return card ? sum + slotCost(card, slot, summandOf(idx)?.cost ?? 0, sourceEXCards) : sum;
  }, 0);

  const allSlots = [...teamSlot, helperSlot].map((slot, idx) => ({ ...slot, idx }));

  // The panel follows its card, not its slot: after a swap, or Back undoing one, it keeps
  // showing the card that moved. A card that appears twice, or was replaced, keeps the slot.
  const idsKey = allSlots.map(({ id }) => id).join(',');
  const prevIdsRef = React.useRef(idsKey.split(','));
  React.useEffect(() => {
    const prevIds = prevIdsRef.current;
    const nextIds = idsKey.split(',');
    prevIdsRef.current = nextIds;
    setFocus((prev) => {
      const was = prevIds[prev.slot];
      if (was === '-1' || nextIds[prev.slot] === was) return prev;
      const once = (ids) => ids.filter((id) => id === was).length === 1;
      const at = nextIds.indexOf(was);
      return at >= 0 && once(prevIds) && once(nextIds) ? { ...prev, slot: at } : prev;
    });
  }, [idsKey]);
  const slots = allSlots.map((slotData) => ({
    slotData, summand: summandOf(slotData.idx) ?? EMPTY_SUMMAND,
  }));

  const helperSwitch = (
    <CustomSwitch
      checked={withHelper}
      label="計入援助者潛能（進入任務後）"
      onChange={(checked) => dispatch(SetHelperMode(checked))}
    />
  );

  return (
    <React.Fragment>
      <div className="teamViews" role="tablist">
        {VIEWS.map(({ key, label }) => (
          <button
            key={key}
            aria-selected={view === key}
            onClick={() => onViewChange(key)}
            role="tab"
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      {errorSenzai.length !== 0 && !dismiss && (
      <div className="alert">
        <button
          className="closebtn"
          onClick={() => setDismiss(true)}
          style={{ background: 'none', border: 'none' }}
          type="button"
        >
          &times;
        </button>
        {' '}
        以下潛能在計算期間出現問題，隊伍部份數值可能不正確。
        <a href={reportLink} rel="noreferrer" target="_blank">點此回報</a>
        <ol>
          {errorSenzai.map((name) => <li key={name}>{name}</li>)}
        </ol>
      </div>
      )}
      {view === 'show' ? (
        <TeamShow
          helperSwitch={helperSwitch}
          leaderEX={leaderEX}
          slots={slots}
          teamCode={teamCode}
          teamUrl={teamFullUrl}
          totalCost={totalCost}
        />
      ) : (
        <div>
          <div className="pure-form teamSwitches">
            <CustomSwitch
              checked={allLegend}
              disabled={!anyCanLegend}
              label="全部隊員傳奇型態（計入L潛能）"
              onChange={handleLegendMode}
            />
            <button
              className="button-error pure-button"
              disabled={!teamCode}
              onClick={handleClear}
              title="瀏覽器的上一頁可以找回清除前的隊伍"
              type="button"
            >
              <Eraser aria-hidden size={16} />
              清除隊伍
            </button>
          </div>
          <p>{`隊伍總 COST：${totalCost}（隊長與 4 名隊員，不含援助者）`}</p>
          <div ref={panelRef} className="teamPanelAnchor">
            <TeamPanel
              focus={focus}
              leaderEX={leaderEX}
              onChangeLeaderEX={handleChangeLeaderEX}
              onChangeSlot={handleChangeSlotData}
              onFocus={handleFocus}
              onMoveCrystal={handleMoveCrystal}
              onSwap={handleSwapSlots}
              slots={slots}
            />
          </div>
        </div>
      )}
    </React.Fragment>
  );
}

Builder.propTypes = {
  view: PropTypes.oneOf(VIEWS.map(({ key }) => key)).isRequired,
  onViewChange: PropTypes.func.isRequired,
};
