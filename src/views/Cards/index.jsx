import React from 'react';

import FilterForm from './FilterForm';
import List from './List';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Cards() {
  useDocumentTitle('卡片搜尋');

  return (
    <div>
      <FilterForm />
      <List />
    </div>
  );
}
