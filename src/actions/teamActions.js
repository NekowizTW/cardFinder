import { createAction, createAsyncThunk } from '@reduxjs/toolkit';

import CalculateHelper from '../helper/CalculateHelper';
import {
  cardNotFoundTemplate,
  exCardNotFoundTemplate,
  senzaiNotFoundTemplate,
} from '../model/NotFoundTemplates';

export const RestoreTeam = createAsyncThunk(
  'team/restore',
  async ({ leaderEX, teamSlot, helperSlot }) => ({
    leaderEX, teamSlot, helperSlot,
  }),
);

export const SetTeamSlotData = createAsyncThunk(
  'team/setTeamSlotData',
  async ({ index, slotData }) => ({
    index, slotData,
  }),
);

export const SetLeaderEXData = createAsyncThunk(
  'team/setLeaderEXData',
  async ({ leaderEX }) => ({ leaderEX }),
);

// Payload { a, b }: the two slot indexes to swap, 5 being the helper.
export const SwapTeamSlots = createAction('team/swapSlots');

// Payload { from, to }: { slot, index } each, as moveCrystal takes them.
export const MoveCrystal = createAction('team/moveCrystal');

// Show the quest view (helper counted) instead of the in-game team screen.
export const SetHelperMode = createAction('team/setHelperMode');

// Back to an empty team; the view mode (withHelper) stays.
export const ClearTeam = createAction('team/clear');

export const SetLegendMode = createAsyncThunk(
  'team/setLegendMode',
  async ({ legend }) => ({ legend }),
);

export const UpdateCalculation = createAsyncThunk(
  'team/updateCalculation',
  async ({ team }, { getState, rejectWithValue }) => {
    const { sourceCards, sourceEXCards, sourceSenzais } = getState().cards;
    if (sourceCards.length === 0) return rejectWithValue('not ready');

    const findSenzai = (szName) => sourceSenzais.find((senzai) => senzai.name === szName)
      || senzaiNotFoundTemplate;

    const remapTeam = team.map((teamSlot) => {
      const targetCard = sourceCards.find((card) => card.id === teamSlot.id)
        || cardNotFoundTemplate;
      const unlocked = targetCard.senzaiArr.slice(0, teamSlot.szSlot ?? 10).map(findSenzai);
      const legendSenzais = (targetCard.senzaiLArr ?? [])
        .map((szName) => ({ ...findSenzai(szName), isLegend: true }));
      const targetEXs = teamSlot.exs.map((ex) => {
        const targetEXCard = sourceEXCards.find((exCard) => exCard.id === ex)
          || exCardNotFoundTemplate;
        return findSenzai(targetEXCard.senzai_1);
      });

      return {
        ...targetCard,
        exasMode: !!teamSlot.exas && !!targetCard.EXASData,
        legend: !!teamSlot.legend,
        sz: [...unlocked, ...legendSenzais],
        exs: targetEXs,
      };
    });

    return {
      isCalculated: true,
      ...CalculateHelper(remapTeam),
    };
  },
);
