import React from 'react';

import { useSelector } from 'react-redux';

import CertainSenzai from './DisplayHelper/CertainSenzai';
import GlobalSenzai from './DisplayHelper/GlobalSenzai';
import SenzaiTotals from './DisplayHelper/SenzaiTotals';

export default function Statistics() {
  const {
    globalFlags, certainFlags, calculated, calculatedWithHelper, conditional, withHelper,
  } = useSelector((state) => state.team);
  const view = withHelper ? 'withHelper' : 'withoutHelper';
  const shownFlags = withHelper ? certainFlags : certainFlags.filter(({ owner }) => owner !== 5);

  return (
    <React.Fragment>
      <h2 className="content-subhead">潛能統計</h2>
      <h3>全域潛能統計</h3>
      <p>{withHelper ? '以下為任務中（含援助者）的統計。' : '以下為隊伍畫面（不含援助者）的統計。'}</p>
      <GlobalSenzai globalFlags={globalFlags[view]} />
      <h3>隊員潛能統計</h3>
      <CertainSenzai certainFlags={shownFlags} withHelper={withHelper} />
      <SenzaiTotals
        calculated={withHelper ? calculatedWithHelper : calculated}
        conditional={conditional[view]}
        withHelper={withHelper}
      />
    </React.Fragment>
  );
}
