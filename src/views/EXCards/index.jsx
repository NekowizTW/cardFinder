import React from 'react';

import EXCardsList from './EXCardsList';
import LeaderEXCardsList from './LeaderEXCardsList';
import './styles.scss';
import { CustomTabs } from '../../components';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const TABS = [
  { key: 'exCards', label: '精靈用結晶', Slot: <EXCardsList /> },
  { key: 'leaderEXCards', label: '隊伍用精靈大結晶', Slot: <LeaderEXCardsList /> },
];

export default function EXCards() {
  useDocumentTitle('結晶搜尋');

  return (
    <CustomTabs defaultKey={TABS[0].key} tabs={TABS} />
  );
}
