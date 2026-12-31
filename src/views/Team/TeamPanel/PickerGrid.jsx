import React from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import PropTypes from 'prop-types';

import { usePickDrag } from './drag';
import { WikiImage } from '../../../components';

const GAP = 6;
const FALLBACK_TILE_HEIGHT = 96;
const PAGER_HEIGHT = 40;
const MIN_ROWS = 2;

// Like the game's picker, a page holds what fits on screen under the pinned team row, so the
// page never grows past the screen; more results are a page turn away instead of a scroll.
function useFitPageSize(gridRef) {
  const [size, setSize] = React.useState({ cols: 6, rows: 3 });

  React.useLayoutEffect(() => {
    const grid = gridRef.current;
    const panel = grid?.closest('.teamPanel');
    if (!grid || !panel) return undefined;
    const measure = () => {
      // The stylesheet decides how narrow a tile gets, so read the columns it laid out.
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      const tileHeight = grid.firstElementChild?.offsetHeight || FALLBACK_TILE_HEIGHT;
      // In the narrow-screen drawer the page is what fits above the drawer's bottom edge.
      const drawer = grid.closest('.teamDrawer');
      const { top } = grid.getBoundingClientRect();
      const room = drawer
        ? drawer.getBoundingClientRect().bottom - top - PAGER_HEIGHT - GAP * 2
        : window.innerHeight - (top - panel.getBoundingClientRect().top) - PAGER_HEIGHT;
      const rows = Math.max(MIN_ROWS, Math.floor((room + GAP) / (tileHeight + GAP)));
      setSize((prev) => (prev.cols === cols && prev.rows === rows ? prev : { cols, rows }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [gridRef]);

  return size.cols * size.rows;
}

function PickerTile({
  id, filename, no, name, title, selected, dragKind, onPick, onInspect,
}) {
  const { ref, dragging } = usePickDrag(dragKind, id);
  // A mouse or the keyboard can look at a tile without picking it; a touch cannot.
  const inspect = onInspect && {
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') onInspect(id);
    },
    onPointerLeave: () => onInspect(null),
    onFocus: (e) => {
      if (e.target.matches(':focus-visible')) onInspect(id);
    },
    onBlur: () => onInspect(null),
  };
  return (
    <button
      ref={ref}
      aria-pressed={selected}
      className={`pickerTile ${dragging ? 'is-dragging' : ''}`}
      onClick={() => onPick(id)}
      title={title ?? name}
      type="button"
      {...inspect}
    >
      <WikiImage filename={filename} height={56} width={56} />
      <span className="pickerNo">{no}</span>
      <span className="pickerName">{name}</span>
    </button>
  );
}

PickerTile.propTypes = {
  id: PropTypes.string.isRequired,
  filename: PropTypes.string,
  no: PropTypes.string,
  name: PropTypes.string,
  title: PropTypes.string,
  selected: PropTypes.bool,
  dragKind: PropTypes.oneOf(['card', 'crystal', 'leaderEX']),
  onPick: PropTypes.func.isRequired,
  onInspect: PropTypes.func,
};

PickerTile.defaultProps = {
  filename: undefined,
  no: undefined,
  name: undefined,
  title: undefined,
  selected: false,
  dragKind: undefined,
  onInspect: undefined,
};

// A grid of search results, one screen per page. Remount it (change its key) when the search
// changes, so it starts over at the first page. With a dragKind, a tile can also be dragged onto
// a member in the mini row.
export default function PickerGrid({
  items, onPick, emptyText, dragKind, onInspect,
}) {
  const gridRef = React.useRef(null);
  const pageSize = useFitPageSize(gridRef);
  const [pageNum, setPageNum] = React.useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(pageNum, pageCount - 1);
  const sliced = items.slice(pageSize * page, pageSize * (page + 1));

  return (
    <React.Fragment>
      <ul ref={gridRef} className="pickerGrid">
        {sliced.map(({ key, ...item }) => (
          <li key={key}>
            <PickerTile
              {...item}
              dragKind={dragKind}
              id={key}
              onInspect={onInspect}
              onPick={onPick}
            />
          </li>
        ))}
      </ul>
      {items.length === 0 ? <p className="pickerEmpty">{emptyText}</p> : (
        <div className="pickerPager">
          <button
            aria-label="上一頁"
            disabled={page === 0}
            onClick={() => setPageNum(page - 1)}
            type="button"
          >
            <ChevronLeft aria-hidden size={18} />
          </button>
          <span>{`${page + 1} / ${pageCount}`}</span>
          <button
            aria-label="下一頁"
            disabled={page >= pageCount - 1}
            onClick={() => setPageNum(page + 1)}
            type="button"
          >
            <ChevronRight aria-hidden size={18} />
          </button>
        </div>
      )}
    </React.Fragment>
  );
}

PickerGrid.propTypes = {
  items: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    filename: PropTypes.string,
    no: PropTypes.string,
    name: PropTypes.string,
    title: PropTypes.string,
    selected: PropTypes.bool,
  })).isRequired,
  onPick: PropTypes.func.isRequired,
  emptyText: PropTypes.string.isRequired,
  dragKind: PropTypes.oneOf(['card', 'crystal', 'leaderEX']),
  onInspect: PropTypes.func,
};

PickerGrid.defaultProps = {
  dragKind: undefined,
  onInspect: undefined,
};
