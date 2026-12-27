import React from 'react';

import PropTypes from 'prop-types';

const EDGE = 8;

// A chip that opens a small panel under itself. The panel shifts sideways to stay on screen,
// since the strip's first and last columns sit at the page edge.
export default function ChipMenu({
  label, title, className, children,
}) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef(null);
  const panelRef = React.useRef(null);

  const close = React.useCallback(() => setOpen(false), []);

  React.useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (!rootRef.current.contains(e.target)) close();
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [close, open]);

  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const { left, right } = panel.getBoundingClientRect();
    let shift = 0;
    if (left < EDGE) shift = EDGE - left;
    else if (right > window.innerWidth - EDGE) shift = window.innerWidth - EDGE - right;
    panel.style.setProperty('--shift', `${shift}px`);
  }, [open]);

  return (
    <span ref={rootRef} className="chipMenu">
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`slotChip ${className}`}
        onClick={() => setOpen((prev) => !prev)}
        title={title}
        type="button"
      >
        {label}
      </button>
      {open ? (
        <div ref={panelRef} aria-label={title} className="chipMenuPanel" role="dialog">
          {children(close)}
        </div>
      ) : null}
    </span>
  );
}

ChipMenu.propTypes = {
  label: PropTypes.node.isRequired,
  title: PropTypes.string.isRequired,
  className: PropTypes.string,
  children: PropTypes.func.isRequired,
};

ChipMenu.defaultProps = {
  className: '',
};
