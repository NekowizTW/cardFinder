import React from 'react';

import classes from './styles.module.scss';

// A spinner and the seconds waited, so a long load never looks frozen. The seconds stay out of
// the status region, or a screen reader would read them out ten times a second.
export default function LoadingOverlay() {
  const [elapsed, setElapsed] = React.useState(0);

  React.useEffect(() => {
    const since = Date.now();
    const id = setInterval(() => setElapsed((Date.now() - since) / 1000), 100);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      style={{
        width: '100%',
        minHeight: '40vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <p className={classes.busy}>
        <span aria-hidden="true" className={classes.spinner} />
        <span role="status">黑貓走路中...</span>
        <span aria-hidden="true" className={classes.elapsed}>
          {`${elapsed.toFixed(1)} 秒`}
        </span>
      </p>
    </div>
  );
}
