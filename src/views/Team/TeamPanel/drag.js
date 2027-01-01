import React from 'react';

import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import {
  draggable, dropTargetForElements,
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';

import './touchDrag';
import { MAX_CRYSTALS } from '../utils';

const SLOT_DRAG = 'team-slot';
const CRYSTAL_DRAG = 'team-crystal';
const LEADER_EX_DRAG = 'team-leader-ex';
// A tile in a picker: { kind: 'card' | 'crystal' | 'leaderEX', id }.
const PICK_DRAG = 'team-pick';
const STRIP_DRAGS = [SLOT_DRAG, CRYSTAL_DRAG, LEADER_EX_DRAG];

// A slot holds its 結晶 places, which are drop targets too; it acts only on a drop over itself.
const isInnermost = ({ self, location }) => location.current.dropTargets[0]?.element
  === self.element;

// Whether letting go here takes the dragged card, 結晶 or 大結晶 off: over the page, but not the
// mini row.
const isRemoveDrop = (location) => Boolean(location.current.dropTargets[0]?.data.remove);

// A card is dragged by its portrait and dropped on any slot, empty ones included, to swap the two.
// A slot with a card also takes a 結晶 dropped anywhere outside its 結晶 places: in a free place,
// or over the last one when all are taken, as in the game. A picked card replaces its card.
export function useSlotDrag({
  idx, hasCard, crystalCount, onSwap, onMoveCrystal, onPick,
}) {
  const slotRef = React.useRef(null);
  const portraitRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [over, setOver] = React.useState(false);

  React.useEffect(() => {
    const showOver = (args) => setOver(isInnermost(args));
    return combine(
      draggable({
        element: portraitRef.current,
        canDrag: () => hasCard,
        getInitialData: () => ({ type: SLOT_DRAG, idx }),
        onDragStart: () => setDragging(true),
        onDropTargetChange: ({ location }) => setRemoving(isRemoveDrop(location)),
        onDrop: () => {
          setDragging(false);
          setRemoving(false);
        },
      }),
      dropTargetForElements({
        element: slotRef.current,
        canDrop: ({ source: { data } }) => {
          if (data.type === SLOT_DRAG) return data.idx !== idx;
          if (data.type === PICK_DRAG) {
            return data.kind === 'card' || (data.kind === 'crystal' && hasCard);
          }
          return data.type === CRYSTAL_DRAG && hasCard && data.slot !== idx;
        },
        onDragEnter: showOver,
        onDropTargetChange: showOver,
        onDragLeave: () => setOver(false),
        onDrop: (args) => {
          setOver(false);
          if (!isInnermost(args)) return;
          const { data } = args.source;
          const to = { slot: idx, index: crystalCount < MAX_CRYSTALS ? null : MAX_CRYSTALS - 1 };
          if (data.type === SLOT_DRAG) onSwap(data.idx, idx);
          else if (data.type === CRYSTAL_DRAG) {
            onMoveCrystal({ slot: data.slot, index: data.index }, to);
          } else onPick(data, to);
        },
      }),
    );
  }, [idx, hasCard, crystalCount, onSwap, onMoveCrystal, onPick]);

  return {
    slotRef, portraitRef, dragging, removing, over,
  };
}

// The 結晶 at index of slot, dragged to another member. A drop target with an index trades
// places with it; index null is a free place, which appends. onDrop gets moveCrystal's from, to.
// A 結晶 picked from the picker goes to the same place through onPick.
export function useCrystalDrag({
  slot, index, canDrag, onDrop, onPick,
}) {
  const ref = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [over, setOver] = React.useState(false);

  React.useEffect(() => {
    const target = onDrop && dropTargetForElements({
      element: ref.current,
      canDrop: ({ source: { data } }) => (data.type === CRYSTAL_DRAG && data.slot !== slot)
        || (data.type === PICK_DRAG && data.kind === 'crystal'),
      onDragEnter: () => setOver(true),
      onDragLeave: () => setOver(false),
      onDrop: ({ source: { data } }) => {
        setOver(false);
        if (data.type === PICK_DRAG) onPick(data, { slot, index });
        else onDrop({ slot: data.slot, index: data.index }, { slot, index });
      },
    });
    if (!canDrag) return target;
    const source = draggable({
      element: ref.current,
      getInitialData: () => ({ type: CRYSTAL_DRAG, slot, index }),
      onDragStart: () => setDragging(true),
      onDropTargetChange: ({ location }) => setRemoving(isRemoveDrop(location)),
      onDrop: () => {
        setDragging(false);
        setRemoving(false);
      },
    });
    return target ? combine(source, target) : source;
  }, [slot, index, canDrag, onDrop, onPick]);

  return {
    ref, dragging, removing, over,
  };
}

// A picker tile, dragged onto the mini row. kind is 'card', 'crystal' or 'leaderEX'; without one
// it stays put.
export function usePickDrag(kind, id) {
  const ref = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);

  React.useEffect(() => kind && draggable({
    element: ref.current,
    getInitialData: () => ({ type: PICK_DRAG, kind, id }),
    onDragStart: () => setDragging(true),
    onDrop: () => setDragging(false),
  }), [kind, id]);

  return { ref, dragging };
}

// The 大結晶 row: dragged out to take the 大結晶 off, and the place a 大結晶 tile is dropped on.
export function useLeaderEXDrag({ canDrag, onPick }) {
  const ref = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [over, setOver] = React.useState(false);

  React.useEffect(() => {
    const target = dropTargetForElements({
      element: ref.current,
      canDrop: ({ source: { data } }) => data.type === PICK_DRAG && data.kind === 'leaderEX',
      onDragEnter: () => setOver(true),
      onDragLeave: () => setOver(false),
      onDrop: ({ source: { data } }) => {
        setOver(false);
        onPick(data.id);
      },
    });
    if (!canDrag) return target;
    return combine(target, draggable({
      element: ref.current,
      getInitialData: () => ({ type: LEADER_EX_DRAG }),
      onDragStart: () => setDragging(true),
      onDropTargetChange: ({ location }) => setRemoving(isRemoveDrop(location)),
      onDrop: () => {
        setDragging(false);
        setRemoving(false);
      },
    }));
  }, [canDrag, onPick]);

  return {
    ref, dragging, removing, over,
  };
}

// A card, 結晶 or 大結晶 dragged out of the mini row and let go anywhere else on the page comes
// off: onRemoveCard gets the slot, onRemoveCrystal moveCrystal's from. Letting go on the mini row
// itself, where it started, changes nothing. A drag cancelled with Esc reaches no drop target,
// so it changes nothing either.
export function useRemoveOutside(stripRef, { onRemoveCard, onRemoveCrystal, onRemoveLeaderEX }) {
  React.useEffect(() => {
    const fromStrip = ({ source }) => STRIP_DRAGS.includes(source.data.type);
    return combine(
      dropTargetForElements({ element: stripRef.current, canDrop: fromStrip }),
      dropTargetForElements({
        element: document.documentElement,
        canDrop: fromStrip,
        getData: () => ({ remove: true }),
        onDrop: ({ source: { data }, location }) => {
          if (!isRemoveDrop(location)) return;
          if (data.type === SLOT_DRAG) onRemoveCard(data.idx);
          else if (data.type === LEADER_EX_DRAG) onRemoveLeaderEX();
          else onRemoveCrystal({ slot: data.slot, index: data.index });
        },
      }),
    );
  }, [stripRef, onRemoveCard, onRemoveCrystal, onRemoveLeaderEX]);
}
