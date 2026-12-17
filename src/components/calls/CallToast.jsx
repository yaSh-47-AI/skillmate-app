import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { AlertCircle, AlertTriangle, Phone, X } from 'lucide-react';
import { useCall } from '../../context/CallContext.jsx';
import { PRESS_TAP_ICON, TOAST_DROP_TRANSITION } from '../../lib/motion.js';

function CallToastLayer({ callToast, onDismiss }) {
  const isPresent = useIsPresent();
  const isError = callToast.type === 'error';
  const isWarning = callToast.type === 'warning';

  const borderClass = isError
    ? 'border-[#F87171]/45'
    : isWarning
    ? 'border-[#F59E0B]/45'
    : 'border-[#6366F1]/45';

  const iconBgClass = isError
    ? 'bg-[#F87171]/15 text-[#F87171]'
    : isWarning
    ? 'bg-[#F59E0B]/15 text-[#FBBF24]'
    : 'bg-[#6366F1]/20 text-[#818CF8]';

  return (
    <m.div
      role="status"
      aria-live="assertive"
      variants={TOAST_DROP_TRANSITION}
      initial="initial"
      animate="animate"
      exit="exit"
      className={`fixed top-[calc(0.75rem+env(safe-area-inset-top))] inset-x-3 mx-auto max-w-md z-[85] rounded-2xl surface-frosted ${borderClass} p-3 shadow-2xl flex items-center gap-3 ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div className={`h-8 w-8 rounded-xl ${iconBgClass} flex items-center justify-center shrink-0`}>
        {isError ? (
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
        ) : isWarning ? (
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Phone className="h-4 w-4" aria-hidden="true" />
        )}
      </div>
      <p className="text-xs font-medium text-[#FAFAFA] flex-1 leading-snug">
        {callToast.message}
      </p>
      <m.button
        type="button"
        whileTap={PRESS_TAP_ICON}
        onClick={onDismiss}
        aria-label="Dismiss call notification"
        className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#FAFAFA] flex items-center justify-center cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </m.button>
    </m.div>
  );
}

export function CallToast() {
  const { callToast, dismissCallToast } = useCall();

  return (
    <AnimatePresence>
      {callToast && (
        <CallToastLayer
          key={callToast.id}
          callToast={callToast}
          onDismiss={dismissCallToast}
        />
      )}
    </AnimatePresence>
  );
}
