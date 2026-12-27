import React from 'react';

// An edit that finishes in one action (a card, a crystal, a swap, a toggle) calls the marker so
// the address bar gets a new history entry and the browser's Back undoes it. Without the marker
// the sync replaces the current entry, which suits a value typed key by key.
const TeamHistoryContext = React.createContext(() => {});

export const TeamHistoryProvider = TeamHistoryContext.Provider;

export default function useMarkHistoryStep() {
  return React.useContext(TeamHistoryContext);
}
