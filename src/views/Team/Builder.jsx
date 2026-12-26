import React from 'react';

import { toPng } from 'html-to-image';
import { Copy, Eraser, ScreenShare } from 'lucide-react';
import { flushSync } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import LeaderEXRow from './LeaderEXRow';
import SlotDataRow from './SlotDataRow';
import { encode, slotCost } from './utils';
import {
  ClearTeam, SetHelperMode, SetLeaderEXData, SetLegendMode, SetTeamSlotData, SwapTeamSlots,
  UpdateCalculation,
} from '../../actions/teamActions';
import { CustomSwitch } from '../../components';
import { ScreenShotProvider } from '../../hooks/useOnScreenShotMode';

const getPagePrefix = () => {
  const lstSlash = window.location.href.lastIndexOf('team') + 4;
  return window.location.href.substring(0, lstSlash);
};

export default function Builder() {
  const [dismiss, setDismiss] = React.useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const captureRef = React.useRef(null);
  const {
    leaderEX, teamSlot, helperSlot, withHelper, isCalculated, calculated,
    calculatedWithHelper, errorSenzai,
  } = useSelector((state) => state.team);
  const { sourceCards, sourceEXCards } = useSelector((state) => state.cards);
  const [copyStatus, setCopyStatus] = React.useState(false);
  const [isEnabled, setIsEnabled] = React.useState(false);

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

  // The rows must hide their edit controls before the capture starts, so render first.
  const handleScreenShot = () => {
    flushSync(() => setIsEnabled(true));
    toPng(captureRef.current, { cacheBust: true })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = `Team${teamCode}.png`;
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.log(err);
      })
      .finally(() => setIsEnabled(false));
  };

  // A new history entry rather than a replace, so the browser's back button restores the team.
  // The store empties first; the route is then already in step and is not rewritten back.
  const handleClear = () => {
    dispatch(ClearTeam());
    navigate('/team');
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(teamFullUrl);
    setCopyStatus(true);
    setTimeout(() => setCopyStatus(false), 500);
  };

  const handleChangeLeaderEX = (newValue) => {
    setDismiss(false);
    dispatch(SetLeaderEXData({ leaderEX: newValue }));
  };

  const handleChangeSlotData = (newValue) => {
    setDismiss(false);
    dispatch(SetTeamSlotData({ index: newValue.idx, slotData: newValue }));
  };

  const handleSwapSlots = (a, b) => {
    setDismiss(false);
    dispatch(SwapTeamSlots({ a, b }));
  };

  React.useEffect(() => {
    if (!isCalculated) {
      dispatch(UpdateCalculation({ team: [...teamSlot, helperSlot] }));
    }
  }, [dispatch, helperSlot, isCalculated, teamSlot]);

  const members = teamSlot.filter(({ id }) => id !== '-1');
  const allLegend = members.length > 0 && members.every(({ legend }) => legend);

  // The in-game team screen shows stats before a helper is picked; the helper's own row only
  // makes sense with the helper counted.
  const summandOf = (idx) => (withHelper || idx === 5 ? calculatedWithHelper : calculated)[idx];

  // The in-game team COST counts the leader and the four members, not the helper.
  const totalCost = teamSlot.reduce((sum, slot, idx) => {
    const card = sourceCards.find(({ id }) => id === slot.id);
    return card ? sum + slotCost(card, slot, summandOf(idx)?.cost ?? 0, sourceEXCards) : sum;
  }, 0);

  const allSlots = [...teamSlot, helperSlot].map((slot, idx) => ({ ...slot, idx }));

  return (
    <ScreenShotProvider value={isEnabled}>
      <div className="pure-form">
        <h4>分享組隊成果</h4>
        <input
          readOnly
          style={{ width: '100%' }}
          type="text"
          value={teamFullUrl}
        />
        <div className="button-group">
          <button
            className={`pure-button ${copyStatus ? 'button-success' : ''}`}
            disabled={copyStatus}
            onClick={handleCopyUrl}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            type="button"
          >
            <Copy size={16} />
            {copyStatus ? '已複製' : '複製網址'}
          </button>
          <button
            className="pure-button"
            disabled={isEnabled}
            onClick={handleScreenShot}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            type="button"
          >
            <ScreenShare size={16} />
            {isEnabled ? '生成中' : '下載截圖'}
          </button>
          <button
            className="button-error pure-button"
            onClick={handleClear}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            title="瀏覽器的上一頁可以找回清除前的隊伍"
            type="button"
          >
            <Eraser size={16} />
            清除隊伍
          </button>
        </div>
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
      <div
        ref={captureRef}
        style={{
          backgroundColor: isEnabled ? '#fafafa' : 'inherit',
          width: isEnabled ? '800px' : 'auto',
        }}
      >
        <div>
          <h4>隊伍內容</h4>
          <div
            className="pure-form"
            style={{
              display: isEnabled ? 'none' : 'flex', flexWrap: 'wrap', gap: '8px 24px',
            }}
          >
            <CustomSwitch
              checked={allLegend}
              label="全部隊員傳奇型態（計入L潛能）"
              onChange={(checked) => dispatch(SetLegendMode({ legend: checked }))}
            />
            <CustomSwitch
              checked={withHelper}
              label="計入援助者潛能（進入任務後）"
              onChange={(checked) => dispatch(SetHelperMode(checked))}
            />
          </div>
          <p>{`隊伍總 COST：${totalCost}（隊長與 4 名隊員，不含援助者）`}</p>
          <div className="">
            {allSlots
              .map((slot, idx) => ({ ...slot, idx }))
              .map((slotData) => (
                <SlotDataRow
                  key={`team-${slotData.idx}`}
                  onChange={handleChangeSlotData}
                  onSwap={handleSwapSlots}
                  senzaiSummand={summandOf(slotData.idx)}
                  slotData={slotData}
                />
              ))}
          </div>
        </div>
        <div>
          <h4>大結晶</h4>
          <div className="cardItem teamItem pure-g">
            <LeaderEXRow leaderEX={leaderEX} onChange={handleChangeLeaderEX} />
          </div>
        </div>
      </div>
    </ScreenShotProvider>
  );
}
