import { createReducer } from '@reduxjs/toolkit';

import {
  ClearTeam, MoveCrystal, RestoreTeam, SetHelperMode, SetLeaderEXData, SetLegendMode,
  SetTeamSlotData, SwapTeamSlots, UpdateCalculation,
} from '../actions/teamActions';
import { moveCrystal, swapSlots } from '../views/Team/utils';

const initCalculate = {
  isCalculated: true,
  calculated: [],
  calculatedWithHelper: [],
  conditional: { withoutHelper: [], withHelper: [] },
  globalFlags: { withoutHelper: {}, withHelper: {} },
  certainFlags: [],
  errorSenzai: [],
};

const initialState = {
  leaderEX: '',
  withHelper: false,
  teamSlot: Array.from(
    { length: 5 },
    () => ({
      id: '-1', exas: false, bond: true, legend: false, szSlot: 10, mana: 200, exs: [],
    }),
  ),
  helperSlot: {
    id: '-1', szSlot: 10, mana: 200, exs: [],
  },
  ...initCalculate,
};

const teamReducer = createReducer(initialState, (builder) => {
  builder
    .addCase(RestoreTeam.fulfilled, (state, action) => ({
      ...state,
      leaderEX: action.payload.leaderEX,
      teamSlot: action.payload.teamSlot,
      helperSlot: action.payload.helperSlot,
      isCalculated: false,
    }))
    .addCase(SetTeamSlotData.fulfilled, (state, action) => {
      if (action.payload.index === 5) {
        const {
          exas, bond, legend, ...helperSlot
        } = action.payload.slotData;
        return {
          ...state,
          helperSlot,
          isCalculated: false,
        };
      }

      return {
        ...state,
        teamSlot: state.teamSlot.with(action.payload.index, action.payload.slotData),
        isCalculated: false,
      };
    })
    .addCase(SwapTeamSlots, (state, action) => ({
      ...state,
      ...swapSlots(state, action.payload.a, action.payload.b),
      isCalculated: false,
    }))
    .addCase(MoveCrystal, (state, action) => ({
      ...state,
      ...moveCrystal(state, action.payload.from, action.payload.to),
      isCalculated: false,
    }))
    .addCase(SetLeaderEXData.fulfilled, (state, action) => ({
      ...state,
      leaderEX: action.payload.leaderEX,
    }))
    .addCase(SetLegendMode.fulfilled, (state, action) => ({
      ...state,
      teamSlot: state.teamSlot.map((slot) => ({ ...slot, legend: action.payload.legend })),
      isCalculated: false,
    }))
    .addCase(ClearTeam, (state) => ({
      ...initialState,
      withHelper: state.withHelper,
      isCalculated: false,
    }))
    .addCase(SetHelperMode, (state, action) => ({
      ...state,
      withHelper: action.payload,
    }))
    .addCase(UpdateCalculation.fulfilled, (state, action) => ({
      ...state,
      ...action.payload,
    }))
    .addCase(UpdateCalculation.rejected, (state, action) => {
      console.error({ state, action });
      throw new Error('Calculation Rejected');
    });
});

export default teamReducer;
