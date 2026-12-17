import { useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { X } from 'lucide-react';
import {
  PRESS_TAP_ICON,
  SHEET_TRANSITION,
  TRANSITION_BACKDROP,
} from '../../lib/motion.js';
import {
  useBodyScrollLock,
  useOverlayBackDismiss,
} from '../../lib/overlayStack.js';

function BottomSheetLayer({ open, onClose, title, subtitle, children }) {
  const titleId = useId();
  const isPresent = useIsPresent();
  const interactive = isPresent && open;

  useOverlayBackDismiss(open, onClose);
  useBodyScrollLock(open);

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-end justify-center ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <m.div
        aria-hidden="true"
        onClick={() => onClose?.()}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: TRANSITION_BACKDROP }}
        exit={{ opacity: 0, transition: TRANSITION_BACKDROP }}
        className="absolute inset-0 bg-black/72 backdrop-blur-[10px]"
      />

      <m.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        variants={SHEET_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-t-[22px] surface-frosted border-b-0 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl overscroll-contain"
      >
        <div
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/18 shrink-0"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-3 mb-4 shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold tracking-tight text-[#FAFAFA] truncate"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>
            )}
          </div>
          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={() => onClose?.()}
            aria-label="Close sheet"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-white/[0.16] transition-colors duration-150 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </m.button>
        </div>
        <div className="overflow-y-auto overscroll-contain max-h-[68dvh]">
          {children}
        </div>
      </m.div>
    </div>
  );
}

export function BottomSheet({ open, onClose, title, subtitle, children }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <BottomSheetLayer
          key="bottom-sheet"
          open={open}
          onClose={onClose}
          title={title}
          subtitle={subtitle}
        >
          {children}
        </BottomSheetLayer>
      )}
    </AnimatePresence>,
    document.body
  );
}
