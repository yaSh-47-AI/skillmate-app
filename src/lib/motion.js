/**
 * Centralized GPU-composited Fluent / Obsidian motion choreography presets.
 * Animates only transform and opacity with restrained < 300ms feel.
 */

export const EASE_FLUID = [0.22, 1, 0.36, 1];

export const SPRING_SHEET = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.9,
};

export const SPRING_PILL = {
  type: 'spring',
  stiffness: 500,
  damping: 35,
};

export const PRESS_TAP = { scale: 0.97 };
export const PRESS_TAP_ICON = { scale: 0.92 };

export const TRANSITION_VIEW = {
  duration: 0.18,
  ease: EASE_FLUID,
};

export const TRANSITION_FAST_EXIT = {
  duration: 0.15,
  ease: EASE_FLUID,
};

export const TRANSITION_SHEET_EXIT = {
  duration: 0.18,
  ease: EASE_FLUID,
};

export const TRANSITION_BACKDROP = {
  duration: 0.16,
  ease: EASE_FLUID,
};

export const MODAL_TRANSITION = {
  initial: { opacity: 0, scale: 0.94 },
  animate: { opacity: 1, scale: 1, transition: SPRING_SHEET },
  exit: { opacity: 0, scale: 0.96, transition: TRANSITION_FAST_EXIT },
};

export const SHEET_TRANSITION = {
  initial: { y: '100%' },
  animate: { y: 0, transition: SPRING_SHEET },
  exit: { y: '100%', transition: TRANSITION_SHEET_EXIT },
};

export const DRAWER_TRANSITION = {
  initial: { x: '-100%' },
  animate: { x: 0, transition: SPRING_SHEET },
  exit: { x: '-100%', transition: TRANSITION_SHEET_EXIT },
};

export const TOAST_DROP_TRANSITION = {
  initial: { opacity: 0, y: -24, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1, transition: SPRING_SHEET },
  exit: { opacity: 0, y: -20, scale: 0.97, transition: TRANSITION_FAST_EXIT },
};
