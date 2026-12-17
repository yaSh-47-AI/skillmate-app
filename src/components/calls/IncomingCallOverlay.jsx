import { useRef, useState } from 'react';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import { ChevronUp, Phone, PhoneOff, Video } from 'lucide-react';
import { useCall } from '../../context/CallContext.jsx';
import {
  PRESS_TAP_ICON,
  SPRING_SHEET,
  TRANSITION_FAST_EXIT,
} from '../../lib/motion.js';
import { Avatar } from '../ui/Avatar.jsx';

function IncomingCallLayer({ callType, remoteUser, acceptCall, declineCall }) {
  const isPresent = useIsPresent();
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef(null);

  const isVideo = callType === 'video';
  const callerName = remoteUser?.name || 'SkillMate Member';

  const handleAcceptTouchStart = (e) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleAcceptTouchMove = (e) => {
    if (startYRef.current == null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta < 0) {
      setDragY(Math.max(-72, delta));
    }
  };

  const handleAcceptTouchEnd = () => {
    if (dragY <= -48) {
      setDragY(0);
      startYRef.current = null;
      acceptCall();
      return;
    }
    setDragY(0);
    startYRef.current = null;
  };

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={`Incoming ${isVideo ? 'video' : 'voice'} call from ${callerName}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, transition: SPRING_SHEET }}
      exit={{ opacity: 0, scale: 0.96, transition: TRANSITION_FAST_EXIT }}
      className={`fixed inset-0 z-[75] bg-[#09090B]/94 backdrop-blur-2xl flex flex-col justify-between pt-[calc(2rem+env(safe-area-inset-top))] pb-[calc(2.25rem+env(safe-area-inset-bottom))] px-6 overflow-hidden ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Ambient backdrop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.22),transparent_70%)]"
      />

      {/* Call type badge */}
      <div className="relative flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full surface-frosted px-4 py-1.5 text-xs font-semibold text-[#FAFAFA] shadow-lg">
          {isVideo ? (
            <Video className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
          ) : (
            <Phone className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          )}
          <span>{isVideo ? 'Incoming Video Call' : 'Incoming Voice Call'}</span>
        </div>
      </div>

      {/* Caller Hero */}
      <div className="relative flex flex-col items-center text-center gap-5 my-auto">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="call-pulse-ring absolute h-40 w-40 rounded-full border border-[#6366F1]/40"
          />
          <span
            aria-hidden="true"
            className="call-pulse-ring call-pulse-ring-delayed absolute h-48 w-48 rounded-full border border-[#6366F1]/25"
          />
          <Avatar
            name={callerName}
            src={remoteUser?.avatar}
            className="[&>*]:h-28 [&>*]:w-28 [&>*]:text-2xl [&>*]:border-[#6366F1]/50 shadow-2xl"
          />
        </div>

        <div className="space-y-1 max-w-xs">
          <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA] truncate">
            {callerName}
          </h2>
          {remoteUser?.username && (
            <p className="text-xs font-medium text-[#A1A1AA]">
              @{remoteUser.username}
            </p>
          )}
          <p className="text-xs text-[#818CF8] font-medium pt-1">
            SkillMate Encrypted 1-on-1 Call
          </p>
        </div>
      </div>

      {/* Decline / Accept Dock */}
      <div className="relative space-y-5 max-w-sm w-full mx-auto">
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#71717A]">
          <ChevronUp className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span>Tap or swipe up on Accept to answer</span>
        </div>

        <div className="flex items-center justify-around gap-6">
          <div className="flex flex-col items-center gap-2">
            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={declineCall}
              aria-label="Decline call"
              className="h-16 w-16 rounded-full bg-[#EF4444] hover:bg-[#DC2626] text-white flex items-center justify-center shadow-xl shadow-[#EF4444]/30 cursor-pointer"
            >
              <PhoneOff className="h-6 w-6" aria-hidden="true" />
            </m.button>
            <span className="text-xs font-semibold text-[#A1A1AA]">Decline</span>
          </div>

          <div
            className="flex flex-col items-center gap-2 transition-transform duration-100"
            style={{ transform: `translateY(${dragY}px)` }}
          >
            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={acceptCall}
              onTouchStart={handleAcceptTouchStart}
              onTouchMove={handleAcceptTouchMove}
              onTouchEnd={handleAcceptTouchEnd}
              aria-label={`Accept ${isVideo ? 'video' : 'voice'} call`}
              className="h-16 w-16 rounded-full bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center shadow-xl shadow-[#10B981]/35 cursor-pointer"
            >
              {isVideo ? (
                <Video className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Phone className="h-6 w-6" aria-hidden="true" />
              )}
            </m.button>
            <span className="text-xs font-semibold text-[#FAFAFA]">Accept</span>
          </div>
        </div>
      </div>
    </m.div>
  );
}

export function IncomingCallOverlay() {
  const { callState, isMinimized, callType, remoteUser, acceptCall, declineCall } =
    useCall();
  const isVisible = callState === 'incoming' && !isMinimized;

  return (
    <AnimatePresence>
      {isVisible && (
        <IncomingCallLayer
          key="incoming-call-overlay"
          callType={callType}
          remoteUser={remoteUser}
          acceptCall={acceptCall}
          declineCall={declineCall}
        />
      )}
    </AnimatePresence>
  );
}
