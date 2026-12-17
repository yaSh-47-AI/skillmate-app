import { Mic, MicOff, PhoneOff, Video } from 'lucide-react';
import { useCall } from '../../context/CallContext.jsx';
import { formatCallTimer } from '../../utils/callAudio.js';

export function MinimizedCallBar() {
  const {
    callState,
    isMinimized,
    callType,
    remoteUser,
    durationSec,
    isMuted,
    restoreCall,
    toggleMute,
    endCall,
    cancelCall,
  } = useCall();

  if (callState === 'idle' || !isMinimized) return null;

  const peerName = remoteUser?.name || 'Active Call';
  const statusLabel =
    callState === 'incoming'
      ? 'Incoming…'
      : callState === 'outgoing'
      ? 'Calling…'
      : callState === 'connecting'
      ? 'Connecting…'
      : formatCallTimer(durationSec);

  const handleHangup = (e) => {
    e.stopPropagation();
    if (callState === 'outgoing') cancelCall();
    else endCall();
  };

  return (
    <div className="fixed top-[calc(0.5rem+env(safe-area-inset-top))] inset-x-3 mx-auto max-w-md z-[68]">
      <div className="rounded-full bg-[#18181B]/95 backdrop-blur-xl border border-[#6366F1]/45 px-3 py-2 shadow-2xl flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={restoreCall}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer active:opacity-80"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#10B981] animate-pulse shrink-0" />
          {callType === 'video' && (
            <Video className="h-3.5 w-3.5 text-[#818CF8] shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#FAFAFA] truncate">
              {peerName} · <span className="tabular-nums text-[#10B981]">{statusLabel}</span>
            </p>
            <p className="text-[10px] text-[#A1A1AA]">Tap to return</p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {callState === 'active' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`h-8 w-8 rounded-full flex items-center justify-center active:scale-90 transition cursor-pointer ${
                isMuted
                  ? 'bg-[#FAFAFA] text-[#09090B]'
                  : 'bg-[#121215] border border-white/[0.08] text-[#FAFAFA]'
              }`}
            >
              {isMuted ? (
                <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleHangup}
            aria-label="End call"
            className="h-8 px-3 rounded-full bg-[#EF4444] text-white text-[11px] font-semibold flex items-center gap-1 active:scale-90 transition cursor-pointer"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>End</span>
          </button>
        </div>
      </div>
    </div>
  );
}
