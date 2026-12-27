import React from 'react';

import { toPng } from 'html-to-image';
import { Copy, ScreenShare } from 'lucide-react';
import PropTypes from 'prop-types';
import { flushSync } from 'react-dom';
import { useSelector } from 'react-redux';

import DisplayTable from './DisplayTable';
import './style.scss';
import { CustomSwitch, WikiImage } from '../../../components';
import useGetLeaderExCard from '../../../hooks/useGetLeaderExCard';
import { crystalCostUnknown, SenzaiSummandFormat, SlotDataFormat } from '../utils';

function LeaderEXLine({ leaderEX, capturing }) {
  const {
    name, rank, small_filename: smallFilename, condition, skill,
  } = useGetLeaderExCard(leaderEX);

  if (!leaderEX) return capturing ? null : <p className="showLeaderEX">大結晶：未選擇</p>;

  return (
    <div className="showLeaderEX">
      <WikiImage filename={smallFilename} height={40} width={40} />
      <span>
        <b>{`大結晶：${name} ${rank}`}</b>
        <span>{condition}</span>
        <span>{skill}</span>
      </span>
    </div>
  );
}

LeaderEXLine.propTypes = {
  leaderEX: PropTypes.string.isRequired,
  capturing: PropTypes.bool.isRequired,
};

// The 顯示 tab: the team laid out to be read and shared. Nothing here edits the team.
export default function TeamShow({
  slots, leaderEX, totalCost, teamCode, teamUrl, helperSwitch,
}) {
  const captureRef = React.useRef(null);
  const [capturing, setCapturing] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [showCd, setShowCd] = React.useState(true);
  const sourceEXCards = useSelector((state) => state.cards.sourceEXCards);
  // The team COST leaves the helper out, so only the leader and members can make it unknown.
  const costUnknown = slots.some(({ slotData }) => (
    slotData.idx !== 5 && slotData.id !== '-1' && crystalCostUnknown(slotData, sourceEXCards)));

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(teamUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 500);
  };

  // The picture is drawn at a fixed width, so render that layout before the capture starts.
  const handleScreenShot = () => {
    flushSync(() => setCapturing(true));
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
      .finally(() => setCapturing(false));
  };

  return (
    <React.Fragment>
      <div className="pure-form showShare">
        <input readOnly aria-label="隊伍網址" type="text" value={teamUrl} />
        <button
          className={`pure-button ${copied ? 'button-success' : ''}`}
          disabled={copied || !teamCode}
          onClick={handleCopyUrl}
          type="button"
        >
          <Copy aria-hidden size={16} />
          {copied ? '已複製' : '複製網址'}
        </button>
        <button
          className="pure-button"
          disabled={capturing || !teamCode}
          onClick={handleScreenShot}
          type="button"
        >
          <ScreenShare aria-hidden size={16} />
          {capturing ? '生成中' : '下載截圖'}
        </button>
      </div>
      <div className="pure-form showOptions">
        {helperSwitch}
        <CustomSwitch checked={showCd} label="顯示 SS CD" onChange={setShowCd} />
      </div>
      <div ref={captureRef} className={`showCapture ${capturing ? 'is-capturing' : ''}`}>
        <DisplayTable showCd={showCd} slots={slots} />
        <LeaderEXLine capturing={capturing} leaderEX={leaderEX} />
        <p className="showTotal">
          {`隊伍總 COST：${totalCost}${costUnknown ? '+?' : ''}（隊長與 4 名隊員，不含援助者）`}
          {costUnknown ? <small>「+?」表示有結晶缺少 COST 資料，實際 COST 會更高。</small> : null}
        </p>
      </div>
    </React.Fragment>
  );
}

TeamShow.propTypes = {
  slots: PropTypes.arrayOf(PropTypes.shape({
    slotData: SlotDataFormat.isRequired,
    summand: SenzaiSummandFormat.isRequired,
  })).isRequired,
  leaderEX: PropTypes.string.isRequired,
  totalCost: PropTypes.number.isRequired,
  teamCode: PropTypes.string.isRequired,
  teamUrl: PropTypes.string.isRequired,
  helperSwitch: PropTypes.node.isRequired,
};
