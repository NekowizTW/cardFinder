import React from 'react';

import PropTypes from 'prop-types';

import { suggestTerms } from '../../helper/crystalTerms';

const SEARCH_DELAY = 750;

/**
 * A search box whose dropdown inserts search terms (effect categories, elements, races, skill
 * names) as words of the query. The box text stays the query: words are ANDed.
 * The 分類 button opens the list without focusing the box, so a phone shows no keyboard over it;
 * focusing the box opens nothing until a word is typed, and then only the terms matching it show.
 */
export default function TermSearchBar({
  terms, onSearch, placeholder, disabled,
}) {
  const [inputValue, setInputValue] = React.useState('');
  const [isOpen, setIsOpen] = React.useState(false);
  const [browsing, setBrowsing] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(-1);
  const timeoutRef = React.useRef(null);
  const containerRef = React.useRef(null);

  const typing = /\S$/.test(inputValue);
  const options = React.useMemo(
    () => (browsing || typing ? suggestTerms(terms, inputValue) : []),
    [terms, inputValue, browsing, typing],
  );

  React.useEffect(() => () => clearTimeout(timeoutRef.current), []);

  const close = () => {
    setIsOpen(false);
    setBrowsing(false);
  };

  // The list opened by the button stays open while terms are picked; a tap elsewhere closes it.
  React.useEffect(() => {
    if (!browsing) return undefined;
    const onPointerDown = (e) => {
      if (!containerRef.current?.contains(e.target)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [browsing]);

  const changeQuery = (value, delay) => {
    setInputValue(value);
    setActiveIdx(-1);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => onSearch(value), delay);
  };

  const pickTerm = ({ label }) => {
    changeQuery(`${inputValue.replace(/\S*$/, '')}${label} `, 0);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setIsOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIdx((idx) => Math.min(Math.max(idx + step, 0), options.length - 1));
    } else if (e.key === 'Enter') {
      if (isOpen && options[activeIdx]) {
        pickTerm(options[activeIdx]);
      } else {
        changeQuery(inputValue, 0);
        close();
      }
    } else if (e.key === 'Escape') {
      close();
    }
  };

  return (
    <div ref={containerRef} className="pure-form term-search-bar">
      <button
        className={`pure-button ${browsing ? 'pure-button-active' : ''}`}
        disabled={disabled}
        type="button"
        onClick={() => {
          setBrowsing(!browsing);
          setIsOpen(!browsing);
        }}
      >
        分類
      </button>
      <input
        disabled={disabled}
        onBlur={() => !browsing && setIsOpen(false)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        type="text"
        value={inputValue}
        onChange={(e) => {
          setIsOpen(true);
          changeQuery(e.target.value, SEARCH_DELAY);
        }}
      />
      {isOpen && options.length > 0 ? (
        <div className="term-options">
          {!typing && <div className="term-hint">技能名請直接輸入，如「大魔術」</div>}
          {options.map((term, idx) => (
            <React.Fragment key={term.key}>
              {term.group !== options[idx - 1]?.group && (
                <div className="term-group">{term.group}</div>
              )}
              <button
                ref={idx === activeIdx ? (el) => el?.scrollIntoView({ block: 'nearest' }) : null}
                className={`term-option ${idx === activeIdx ? 'active' : ''}`}
                onClick={() => pickTerm(term)}
                // Keeps focus in the input, so the dropdown stays open for the next word.
                onMouseDown={(e) => e.preventDefault()}
                type="button"
              >
                {term.label}
                <span className="term-count">{term.count}</span>
              </button>
            </React.Fragment>
          ))}
        </div>
      ) : null}
      <button
        className="button-error pure-button"
        disabled={disabled}
        onClick={() => changeQuery('', 0)}
        type="button"
      >
        清除
      </button>
    </div>
  );
}

TermSearchBar.propTypes = {
  terms: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string,
    label: PropTypes.string,
    group: PropTypes.string,
    count: PropTypes.number,
  })).isRequired,
  onSearch: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  disabled: PropTypes.bool,
};

TermSearchBar.defaultProps = {
  placeholder: '',
  disabled: false,
};
