import React from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import PropTypes from 'prop-types';

import { WikiImage } from '../../../components';

const TILE_MIN_WIDTH = 76;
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
      const cols = Math.max(1, Math.floor((grid.clientWidth + GAP) / (TILE_MIN_WIDTH + GAP)));
      const tileHeight = grid.firstElementChild?.offsetHeight || FALLBACK_TILE_HEIGHT;
      const offset = grid.getBoundingClientRect().top - panel.getBoundingClientRect().top;
      const room = window.innerHeight - offset - PAGER_HEIGHT;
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

// A grid of search results, one screen per page. Remount it (change its key) when the search
// changes, so it starts over at the first page.
export default function PickerGrid({ items, onPick, emptyText }) {
  const gridRef = React.useRef(null);
  const pageSize = useFitPageSize(gridRef);
  const [pageNum, setPageNum] = React.useState(0);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(pageNum, pageCount - 1);
  const sliced = items.slice(pageSize * page, pageSize * (page + 1));

  return (
    <React.Fragment>
      <ul ref={gridRef} className="pickerGrid">
        {sliced.map(({
          key, filename, no, name, title, selected,
        }) => (
          <li key={key}>
            <button
              aria-pressed={selected}
              className="pickerTile"
              onClick={() => onPick(key)}
              title={title ?? name}
              type="button"
            >
              <WikiImage filename={filename} height={56} width={56} />
              <span className="pickerNo">{no}</span>
              <span className="pickerName">{name}</span>
            </button>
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
};
