import React from 'react';

import PropTypes from 'prop-types';

import StringHighlight from './StringHighlight';
import { EXFormat, sourceParser } from './utils';
import {
  CustomTablePagination, SearchBar, SkillText, WikiImage,
} from '../../components';
import useGetExCards from '../../hooks/useGetExCards';
import { FETCH_STATUS } from '../../model/variables';

const EXCard = React.memo(({ ex, tokens }) => {
  const {
    name, description, smallFilename, source,
  } = ex;
  const { link, text } = sourceParser(source);

  return (
    <div className="pure-u-1 pure-u-md-1-2 excard-container">
      <div className="excard">
        <WikiImage filename={smallFilename} height={60} width={60} />
        <div className="info">
          <h3>{StringHighlight({ input: name, tokens })}</h3>
          <p className="detail">
            <SkillText
              renderText={(segment) => StringHighlight({ input: segment, tokens })}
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
  tokens: PropTypes.arrayOf(PropTypes.string).isRequired,
};

const PAGING_OPTIONS = [
  10, 25, 50, 100,
];

export default function EXCardsList() {
  const {
    exCards,
    status,
    tokens,
    triggerFilter,
  } = useGetExCards();

  const [paging, setPaging] = React.useState(PAGING_OPTIONS[0]);
  const [pageNum, setPageNum] = React.useState(0);

  const totalCount = exCards.length;
  const slicedEXCards = exCards.slice(paging * pageNum, paging * (pageNum + 1));

  const handleSearch = (value) => {
    setPageNum(0);
    triggerFilter(value);
  };

  const handleReset = () => {
    setPageNum(0);
    triggerFilter('');
  };

  return (
    <div className="pure-u-1">
      <div className="pure-form" style={{ display: 'flex', width: '100%' }}>
        <SearchBar
          disabled={status !== FETCH_STATUS.SUCCESS}
          onSearch={handleSearch}
          placeholder="請輸入結晶名稱或效果關鍵詞"
          style={{ flexGrow: 1 }}
        />
        <button
          className="button-error pure-button"
          disabled={status !== FETCH_STATUS.SUCCESS}
          onClick={handleReset}
          style={{ height: 36.4, flex: 0.2 }}
          type="button"
        >
          清除
        </button>
      </div>
      <div className="pure-g" style={{ paddingTop: '0.5em' }}>
        {slicedEXCards.map((exCard) => (
          <EXCard key={exCard.id} ex={exCard} tokens={tokens} />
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
