import { useEffect, useId, useRef } from 'react';

const overlayStack = [];
let scrollLockCount = 0;
let previousOverflow = '';

/**
 * Dismisses the topmost currently registered modal/sheet/drawer cleanly.
 * Returns true if an overlay handled the back/escape request.
 */
export function dismissTopOverlay() {
  for (let i = overlayStack.length - 1; i >= 0; i -= 1) {
    const entry = overlayStack[i];
    if (entry?.canDismiss?.()) {
      entry.onDismiss();
      return true;
    }
  }
  return false;
}

export function isTopOverlay(id) {
  return overlayStack.length > 0 && overlayStack[overlayStack.length - 1].id === id;
}

/**
 * Registers an open overlay onto the LIFO dismiss stack so Android hardware back
 * and Escape close only the topmost overlay without state desync.
 */
export function useOverlayBackDismiss(isOpen, onDismiss, { canDismiss = true } = {}) {
  const id = useId();
  const dismissRef = useRef(onDismiss);
  const canDismissRef = useRef(canDismiss);

  dismissRef.current = onDismiss;
  canDismissRef.current = canDismiss;

  useEffect(() => {
    if (!isOpen) return undefined;

    const entry = {
      id,
      canDismiss: () => Boolean(canDismissRef.current && dismissRef.current),
      onDismiss: () => dismissRef.current?.(),
    };
    overlayStack.push(entry);

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isTopOverlay(id) && entry.canDismiss()) {
        e.preventDefault();
        entry.onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const idx = overlayStack.findIndex((item) => item.id === id);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }
    };
  }, [isOpen, id]);
}

/**
 * Reference-counted document body scroll lock while at least one modal/sheet is open.
 */
export function useBodyScrollLock(locked) {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return undefined;

    if (scrollLockCount === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    scrollLockCount += 1;

    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [locked]);
}
