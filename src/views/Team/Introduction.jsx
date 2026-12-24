import React from 'react';

import { Link } from 'react-router-dom';

export default function Introduction() {
  return (
    <React.Fragment>
      <h2 className="content-subhead">使用說明</h2>
      <h3>隊伍編輯</h3>
      <ul>
        <li>可編輯項目：卡片、潛能數、瑪那、EXAS切換、羈絆減免、傳奇型態、結晶。</li>
        <li>點選編輯可以編輯卡片，點選下方完成或是右上方的x皆可退出編輯。</li>
        <li>編輯區下方可用搜尋來檢索你的卡片，僅篩選配布卡以及自選卡片，並顯示最多100個結果。</li>
        <li>瑪那預設為+200，另有快捷按鈕(+0, +200, +400)；潛能預設為10潛。</li>
        <li>COST預設套用羈絆減免(×0.8)，可在每張卡的強化設定中關閉。</li>
        <li>EXAS切換僅適用隊長與隊員，預設為特殊技能。</li>
        <li>「清除隊伍」會清空所有成員、援助者與隊長EX；按瀏覽器的上一頁可以找回清除前的隊伍。</li>
        <li>
          結晶僅提供下拉搜尋，最大設置兩個，台版特製卡請先設置優先權較高的結晶上去。
          <br />
          在塞滿兩結晶時清空第一結晶會導致第二結晶遞補至第一結晶，若因此無法編輯可以先點完成再點編輯。

        </li>
      </ul>
      <h3>隊伍匯出</h3>
      <ul>
        <li>本隊伍連結適用於再編輯，編輯後會生成新的網址。</li>
        <li>
          隊伍截圖會遮蔽AS, EXAS技能種類、SS技能CD時間以及編輯按鈕，在預設寬度下(800px)截圖。
          <br />
          但實際截圖後大小則依據設備而定，請自行縮放至需要的大小
        </li>
      </ul>
      <h3>潛能統計</h3>
      <ul>
        <li>已納入面板數值的潛能與結晶：HP、ATK、Cost、首回技能冷卻回合CD(F)、次回技能冷卻回合CD(S)，以及攻擊力旁的傷害倍率。</li>
        <li>隊伍總COST為隊長與4名隊員的合計，不含援助者。</li>
        <li>傳奇型態：每位隊員在強化設定中各自切換，預設關閉；開啟後計入該隊員的L潛能與「傳奇型態時」的效果。</li>
        <li>上方開關可一次切換全部隊員。援助者的L潛能一律不計入，因為只有倒下替補上場時才會立即進入傳奇型態。</li>
        <li>「計入援助者潛能」開關：關閉時與遊戲內隊伍編輯畫面相同；開啟時為進入任務後的狀態，援助者在候補時潛能就會生效。</li>
        <li>成立條件無法從隊伍組成判斷的效果（例如答對N色、隊伍中越多越強），以及戰鬥中才發生的效果，列在「未計入數值的效果」，不加進面板數值。</li>
        <li>若在隊伍中使用天邪鬼結晶，計算結果會與運作機制一致。</li>
      </ul>
      <div className="pure-group">
        <Link className="pure-button button-primary" to="/">←返回搜尋頁面</Link>
        <button
          className="pure-button button-success"
          type="button"
          // onClick={() => builderRef.current.scrollIntoView()}
        >
          回到隊伍
        </button>
      </div>
    </React.Fragment>
  );
}
