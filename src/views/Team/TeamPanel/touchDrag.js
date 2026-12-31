// Firefox for Android starts no native drag from touch (Bugzilla 1764177), so drags there run
// on mobile-drag-drop. It needs three fixes to work with Pragmatic drag and drop.
function applyPolyfill({ polyfill }, { scrollBehaviourDragImageTranslateOverride }) {
  polyfill({
    forceApply: true,
    holdToDrag: 300,
    // The default looks the target up in composedPath() after holdToDrag, when it is empty.
    tryFindDraggableTarget: (event) => event.target.closest?.('[draggable="true"]') ?? undefined,
    dragImageTranslateOverride: scrollBehaviourDragImageTranslateOverride,
  });

  let dragging = false;
  window.addEventListener('dragstart', (event) => {
    const { dataTransfer } = event;
    // The minified polyfill renames its store, so it is found by shape.
    const store = dataTransfer
      && Object.values(dataTransfer).find((value) => Array.isArray(value?.types));
    if (!store) return;
    // Its types getter freezes the store's own list, so a setData after reading types throws.
    Object.defineProperty(dataTransfer, 'types', { get: () => Object.freeze([...store.types]) });
    dragging = true;
  }, true);
  // Pragmatic ends a drag after 20 pointermove events, and touch keeps sending them here.
  window.addEventListener('pointermove', (event) => {
    if (dragging) event.stopImmediatePropagation();
  }, true);
  window.addEventListener('dragend', () => {
    dragging = false;
  }, true);
}

if (/Android/.test(navigator.userAgent) && /Firefox/.test(navigator.userAgent)) {
  Promise.all([
    import('mobile-drag-drop'),
    import('mobile-drag-drop/scroll-behaviour'),
    import('mobile-drag-drop/default.css'),
  ]).then(([core, scroll]) => applyPolyfill(core, scroll));
}
