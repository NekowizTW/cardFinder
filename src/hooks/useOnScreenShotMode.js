import React from 'react';

// The team builder owns screenshot mode; every row reads it here, so one switch hides the
// edit controls in all of them.
const ScreenShotContext = React.createContext(false);

export const ScreenShotProvider = ScreenShotContext.Provider;

export default function useOnScreenShotMode() {
  const isEnabled = React.useContext(ScreenShotContext);

  return {
    isEnabled,
    md: isEnabled ? '' : '-md',
    rwd: isEnabled ? '' : 'pure-u-1',
  };
}
