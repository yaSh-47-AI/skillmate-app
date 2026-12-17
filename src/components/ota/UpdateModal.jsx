import { useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { AlertCircle, Download, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import {
  MODAL_TRANSITION,
  TRANSITION_BACKDROP,
  TRANSITION_VIEW,
} from '../../lib/motion.js';
import {
  useBodyScrollLock,
  useOverlayBackDismiss,
} from '../../lib/overlayStack.js';

function UpdateModalLayer({
  update,
  downloading,
  progress,
  error,
  onUpdateNow,
  onUpdateLater,
}) {
  const titleId = useId();
  const isPresent = useIsPresent();
  const interactive = isPresent && Boolean(update);

  useOverlayBackDismiss(
    Boolean(update),
    () => {
      if (!downloading) onUpdateLater?.();
    },
    { canDismiss: !downloading }
  );
  useBodyScrollLock(Boolean(update));

  return (
    <div
      className={`fixed inset-0 z-[88] flex items-center justify-center p-4 ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <m.div
        aria-hidden="true"
        onClick={() => {
          if (!downloading) onUpdateLater?.();
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: TRANSITION_BACKDROP }}
        exit={{ opacity: 0, transition: TRANSITION_BACKDROP }}
        className="absolute inset-0 bg-black/78 backdrop-blur-md"
      />

      <m.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        variants={MODAL_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 w-full max-w-sm rounded-2xl surface-frosted p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#6366F1]/18 border border-[#6366F1]/35 text-[#818CF8] flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h1
                id={titleId}
                className="text-base font-semibold tracking-tight text-[#FAFAFA]"
              >
                Update Available
              </h1>
              {update?.version && (
                <p className="text-xs text-[#818CF8] font-medium tabular-nums">
                  v{update.version}
                </p>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#A1A1AA] leading-relaxed whitespace-pre-line">
          {update?.changelog}
        </p>

        {downloading && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#A1A1AA]">Downloading update bundle…</span>
              <span className="text-[#818CF8] font-semibold tabular-nums">
                {progress}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#09090B] border border-white/[0.08] overflow-hidden">
              <m.div
                className="h-full w-full origin-left rounded-full bg-[#6366F1]"
                initial={{ scaleX: 0.05 }}
                animate={{
                  scaleX: Math.max(0.05, Math.min(1, Number(progress || 0) / 100)),
                }}
                transition={TRANSITION_VIEW}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={downloading}
            onClick={onUpdateLater}
          >
            Update Later
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={downloading}
            onClick={onUpdateNow}
          >
            {!downloading && <Download className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{downloading ? 'Updating…' : 'Update Now'}</span>
          </Button>
        </div>
      </m.div>
    </div>
  );
}

export function UpdateModal({
  update,
  downloading,
  progress,
  error,
  onUpdateNow,
  onUpdateLater,
}) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {update && (
        <UpdateModalLayer
          key="update-modal"
          update={update}
          downloading={downloading}
          progress={progress}
          error={error}
          onUpdateNow={onUpdateNow}
          onUpdateLater={onUpdateLater}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}
