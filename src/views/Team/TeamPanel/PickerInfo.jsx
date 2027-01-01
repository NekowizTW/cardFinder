import React from 'react';

import PropTypes from 'prop-types';

import useMediaQuery from '../../../hooks/useMediaQuery';
import { NARROW_SCREEN } from '../utils';

// The 結晶 or 大結晶 in focus, spelled out above the tiles. Its box never grows, so the tiles
// stay put. On a phone the text is cut to one line and a tap lays the whole of it over the
// tiles; on a wider screen the few texts too long for the box scroll in it. Key it by what it
// shows, so another one starts folded.
export default function PickerInfo({ head, children }) {
  const narrow = useMediaQuery(NARROW_SCREEN);
  const [expanded, setExpanded] = React.useState(false);
  return (
    <div className={`pickerInfoCard ${expanded ? 'is-expanded' : ''}`}>
      <div className="pickerInfoHead">{head}</div>
      {narrow ? (
        <button
          aria-expanded={expanded}
          className="pickerInfoText"
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {children}
        </button>
      ) : <div className="pickerInfoScroll">{children}</div>}
    </div>
  );
}

PickerInfo.propTypes = {
  head: PropTypes.node.isRequired,
  children: PropTypes.node.isRequired,
};
