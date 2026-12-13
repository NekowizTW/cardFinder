import React from 'react';

import PropTypes from 'prop-types';

import { normalizeText } from '../../helper/crystalTerms';

/**
 * Renders a string with the parts matched by the search highlighted.
 * @param {string} input - The input string to highlight.
 * @param {RegExp[]} patterns - Global regexes run against the normalized input; normalization
 * keeps the length, so match indexes are indexes into the input.
 * @returns {JSX.Element} A React component that renders the highlighted string.
 */
export default function StringHighlight({ input, patterns }) {
  if (!patterns.length) return input;

  let markedArr = [];
  let groups = [];
  let hasError = false;

  try {
    markedArr = new Array(input.length).fill(false);

    const normalized = normalizeText(input);
    patterns.forEach((pattern) => {
      [...normalized.matchAll(pattern)].forEach((m) => {
        markedArr.fill(true, m.index, m.index + m[0].length);
      });
    });

    groups = markedArr.reduce((acc, _, idx) => {
      if (acc.length === 0) {
        acc.push([idx]);
        return acc;
      }

      const prevGroup = acc[acc.length - 1];
      const isSameValue = markedArr[prevGroup[0]] === markedArr[idx];

      if (isSameValue) {
        prevGroup.push(idx);
      } else {
        acc.push([idx]);
      }
      return acc;
    }, []);
  } catch {
    hasError = true;
  }

  if (hasError) return input;

  return (
    <React.Fragment>
      {groups.map((group, groupIdx) => {
        const isHighlighted = markedArr[group[0]];
        const content = group.map((idx) => input[idx]).join('');

        return (
          <span
            // eslint-disable-next-line react/no-array-index-key
            key={groupIdx}
            className={isHighlighted ? 'highlight' : ''}
          >
            {content}
          </span>
        );
      })}
    </React.Fragment>
  );
}

StringHighlight.propTypes = {
  input: PropTypes.string.isRequired,
  patterns: PropTypes.arrayOf(PropTypes.instanceOf(RegExp)).isRequired,
};
