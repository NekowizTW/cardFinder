import React from 'react';

import PropTypes from 'prop-types';

import './styles.scss';

// Wiki editors append notes after "//" to explain what the game text leaves vague.
// They are not game text, so they go in one block set apart from the text, one note per line.
const WIKI_NOTE_SEPARATOR = '//';

export default function SkillText({ text, renderText }) {
  const [main, ...notes] = text.split(WIKI_NOTE_SEPARATOR);

  return (
    <React.Fragment>
      {renderText(main)}
      {notes.length > 0 && (
        <span className="wiki-notes">
          <span className="wiki-notes-label">wiki 補充</span>
          {notes.map((note, idx) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={idx} className="wiki-note">
              {renderText(note)}
            </span>
          ))}
        </span>
      )}
    </React.Fragment>
  );
}

SkillText.propTypes = {
  text: PropTypes.string,
  renderText: PropTypes.func,
};

SkillText.defaultProps = {
  text: '',
  renderText: (segment) => segment,
};
