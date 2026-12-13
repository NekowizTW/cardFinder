import React from 'react';

import PropTypes from 'prop-types';

import StringHighlight from './StringHighlight';
import TermSearchBar from './TermSearchBar';
import { EXFormat, sourceParser } from './utils';
import {
  CustomTablePagination, SkillText, WikiImage,
} from '../../components';
import useGetExCards from '../../hooks/useGetExCards';
import { FETCH_STATUS } from '../../model/variables';

const EXCard = React.memo(({ ex, patterns }) => {
  const {
    name, description, smallFilename, source,
  } = ex;
  const { link, text } = sourceParser(source);

  return (
    <div className="pure-u-1 pure-u-md-1-2 excard-container">
      <div className="excard">
        <WikiImage filename={smallFilename} height={60} width={60} />
        <div className="info">
          <h3>{StringHighlight({ input: name, patterns })}</h3>
          <p className="detail">
            <SkillText
              renderText={(segment) => StringHighlight({ input: segment, patterns })}
              text={description}
            />
          </p>
          <p className="source">
            取得來源：
            {' '}
            <span>
              {link ? <a href={link.href}>{link.text}</a> : null}
              {text}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
});

EXCard.propTypes = {
  ex: EXFormat.isRequired,
  patterns: PropTypes.arrayOf(PropTypes.instanceOf(RegExp)).isRequired,
};

const PAGING_OPTIONS = [
  10, 25, 50, 100,
];

export default function EXCardsList() {
  const {
    exCards,
    patterns,
    search,
    status,
    terms,
    triggerFilter,
  } = useGetExCards();

  const [paging, setPaging] = React.useState(PAGING_OPTIONS[0]);
  const [pageNum, setPageNum] = React.useState(0);

  const totalCount = exCards.length;
  const slicedEXCards = exCards.slice(paging * pageNum, paging * (pageNum + 1));
  // Old V1 matched any of the words; say so when the words together find nothing.
  const words = search.split(/\s+/).filter(Boolean);
  const showAndHint = totalCount === 0 && words.length > 1;

  const handleSearch = (value) => {
    setPageNum(0);
    triggerFilter(value);
  };

  return (
    <div className="pure-u-1">
      <TermSearchBar
        disabled={status !== FETCH_STATUS.SUCCESS}
        onSearch={handleSearch}
        placeholder="名稱/效果/技能"
        terms={terms}
      />
      {showAndHint ? (
        <p className="term-hint">
          {`沒有同時符合${words.map((word) => `「${word}」`).join('')}的結晶，空格分隔的詞須全部符合`}
        </p>
      ) : null}
      <div className="pure-g" style={{ paddingTop: '0.5em' }}>
        {slicedEXCards.map((exCard) => (
          <EXCard key={exCard.id} ex={exCard} patterns={patterns} />
        ))}
      </div>
      <CustomTablePagination
        count={totalCount}
        onPageNumChange={setPageNum}
        onPagingChange={setPaging}
        pageNum={pageNum}
        paging={paging}
        pagingOptions={PAGING_OPTIONS}
      />
    </div>
  );
}
