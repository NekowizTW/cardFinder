import React from 'react';

// Tab titles read {feature}-cardFinder-NekowizTW, the format cardFinder-kit shares. Empty parts
// drop out, so a card page still has a title while its card loads.
export default function useDocumentTitle(...parts) {
  const title = [...parts, 'cardFinder', 'NekowizTW'].filter(Boolean).join('-');

  React.useEffect(() => {
    document.title = title;
  }, [title]);
}
