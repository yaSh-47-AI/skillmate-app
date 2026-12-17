import { createPortal } from 'react-dom';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { X } from 'lucide-react';
import { resolveMediaUrl } from '../../config/env.js';
import {
  MODAL_TRANSITION,
  PRESS_TAP_ICON,
  TRANSITION_BACKDROP,
} from '../../lib/motion.js';
import {
  useBodyScrollLock,
  useOverlayBackDismiss,
} from '../../lib/overlayStack.js';

function LightboxLayer({ image, onClose }) {
  const isPresent = useIsPresent();
  const interactive = isPresent && Boolean(image);

  useOverlayBackDismiss(Boolean(image), onClose);
  useBodyScrollLock(Boolean(image));

  return (
    <div
      className={`fixed inset-0 z-[65] flex items-center justify-center p-4 ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <m.div
        aria-hidden="true"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: TRANSITION_BACKDROP }}
        exit={{ opacity: 0, transition: TRANSITION_BACKDROP }}
        className="absolute inset-0 bg-black/84 backdrop-blur-md"
      />

      <m.div
        role="dialog"
        aria-modal="true"
        aria-label={image.title || 'Image preview'}
        variants={MODAL_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 max-w-4xl w-full flex flex-col items-center"
      >
        <m.button
          type="button"
          whileTap={PRESS_TAP_ICON}
          onClick={onClose}
          aria-label="Close image preview"
          className="absolute top-3 right-3 z-20 h-9 w-9 rounded-full surface-frosted text-[#FAFAFA] flex items-center justify-center cursor-pointer shadow-lg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </m.button>
        <img
          src={resolveMediaUrl(image.url)}
          alt={image.title || 'Post media'}
          className="max-h-[85dvh] w-auto max-w-full rounded-2xl border border-white/[0.12] object-contain shadow-2xl"
        />
      </m.div>
    </div>
  );
}

export function ImageLightbox({ image, onClose }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {image && (
        <LightboxLayer key="image-lightbox" image={image} onClose={onClose} />
      )}
    </AnimatePresence>,
    document.body
  );
}
