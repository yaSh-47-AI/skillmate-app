import { useEffect, useRef } from 'react';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import {
  ChevronDown,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ConnectionState } from 'livekit-client';
import { useCall } from '../../context/CallContext.jsx';
import { formatCallTimer } from '../../utils/callAudio.js';
import { Avatar } from '../ui/Avatar.jsx';
import {
  PRESS_TAP_ICON,
  SPRING_SHEET,
  TRANSITION_FAST_EXIT,
} from '../../lib/motion.js';

function VideoTrackSurface({ track, mirror = false, className = '' }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !track) return undefined;

    track.attach(el);
    return () => {
      try {
        track.detach(el);
      } catch {
        // Ignore cleanup errors if element already unmounted
      }
    };
  }, [track]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className={`h-full w-full object-cover ${mirror ? '-scale-x-100' : ''} ${className}`}
    />
  );
}

function ActiveCallLayer({
  callState,
  callType,
  remoteUser,
  durationSec,
  isMuted,
  isCameraOn,
  facingMode,
  isSpeakerOn,
  isRemoteMuted,
  isRemoteCameraOn,
  activeSpeakers,
  localVideoTrack,
  remoteVideoTrack,
  connectionState,
  endCall,
  cancelCall,
  toggleMute,
  toggleCamera,
  flipCamera,
  toggleSpeaker,
  minimizeCall,
}) {
  const isPresent = useIsPresent();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        minimizeCall();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [minimizeCall]);

  const peerName = remoteUser?.name || 'SkillMate Member';
  const hasRemoteVideo = Boolean(remoteVideoTrack) && isRemoteCameraOn;
  const hasLocalVideo = Boolean(localVideoTrack) && isCameraOn;
  const isVideoStage = callType === 'video' || hasRemoteVideo || hasLocalVideo;

  const statusText =
    callState === 'outgoing'
      ? 'Calling…'
      : callState === 'connecting'
      ? 'Connecting…'
      : connectionState === ConnectionState.Reconnecting
      ? 'Reconnecting…'
      : formatCallTimer(durationSec);

  const handlePrimaryHangup = () => {
    if (callState === 'outgoing') {
      cancelCall();
    } else {
      endCall();
    }
  };

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={`Active ${isVideoStage ? 'video' : 'voice'} call with ${peerName}`}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1, transition: SPRING_SHEET }}
      exit={{ opacity: 0, scale: 0.96, transition: TRANSITION_FAST_EXIT }}
      className={`fixed inset-0 z-[70] bg-[#09090B] flex flex-col justify-between overflow-hidden select-none ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Background / Remote Video Feed or Obsidian Audio Stage */}
      {isVideoStage && hasRemoteVideo ? (
        <div className="absolute inset-0 bg-black">
          <VideoTrackSurface track={remoteVideoTrack} />
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-300 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.22),transparent_62%)] ${
              activeSpeakers.remote || callState === 'outgoing'
                ? 'opacity-100'
                : 'opacity-45'
            }`}
          />

          <div className="relative flex flex-col items-center text-center gap-4">
            <div className="relative flex items-center justify-center">
              {(activeSpeakers.remote || callState === 'outgoing') && (
                <>
                  <span
                    aria-hidden="true"
                    className="call-pulse-ring absolute h-36 w-36 rounded-full border border-[#6366F1]/45"
                  />
                  <span
                    aria-hidden="true"
                    className="call-pulse-ring call-pulse-ring-delayed absolute h-44 w-44 rounded-full border border-[#6366F1]/25"
                  />
                </>
              )}
              <Avatar
                name={peerName}
                src={remoteUser?.avatar}
                className="[&>*]:h-28 [&>*]:w-28 [&>*]:text-2xl [&>*]:border-white/[0.15] shadow-2xl"
              />
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight text-[#FAFAFA]">
                {peerName}
              </h2>
              <p className="text-sm font-medium text-[#A1A1AA] tabular-nums">
                {statusText}
              </p>
              {callState === 'active' && isRemoteMuted && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#18181B] border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#A1A1AA] mt-1">
                  <MicOff className="h-3 w-3 text-[#F87171]" aria-hidden="true" />
                  <span>{peerName} is muted</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Overlay Header Bar */}
      <header className="relative z-10 pt-[calc(0.75rem+env(safe-area-inset-top))] px-4 pb-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between gap-3">
        <m.button
          type="button"
          whileTap={PRESS_TAP_ICON}
          onClick={minimizeCall}
          aria-label="Minimize call"
          title="Minimize call"
          className="h-10 w-10 rounded-full surface-frosted text-[#FAFAFA] flex items-center justify-center cursor-pointer shrink-0"
        >
          <ChevronDown className="h-5 w-5" aria-hidden="true" />
        </m.button>

        <div className="min-w-0 text-center">
          <p className="text-sm font-semibold text-[#FAFAFA] truncate">
            {peerName}
          </p>
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#D4D4D8] tabular-nums">
            {callState === 'active' && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#10B981]"
              />
            )}
            <span>{statusText}</span>
            {isVideoStage && callState === 'active' && isRemoteMuted && (
              <MicOff className="h-3 w-3 text-[#F87171]" aria-label="Peer muted" />
            )}
          </div>
        </div>

        <m.button
          type="button"
          whileTap={PRESS_TAP_ICON}
          onClick={toggleSpeaker}
          aria-label={isSpeakerOn ? 'Speaker on' : 'Speaker off'}
          aria-pressed={isSpeakerOn}
          title={isSpeakerOn ? 'Speakerphone On' : 'Earpiece / Default Audio'}
          className={`h-10 w-10 rounded-full surface-frosted flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
            isSpeakerOn
              ? 'border-[#6366F1]/50 text-[#FAFAFA] bg-[#6366F1]/25'
              : 'text-[#A1A1AA]'
          }`}
        >
          {isSpeakerOn ? (
            <Volume2 className="h-4.5 w-4.5" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </m.button>
      </header>

      {/* Self-View Rounded Corner PiP Preview */}
      {hasLocalVideo && (
        <m.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1, transition: SPRING_SHEET }}
          exit={{ opacity: 0, scale: 0.9, transition: TRANSITION_FAST_EXIT }}
          className="fixed bottom-[calc(7.25rem+env(safe-area-inset-bottom))] right-4 z-20 w-28 h-40 rounded-2xl overflow-hidden border border-white/[0.18] bg-[#121215] shadow-2xl"
        >
          <VideoTrackSurface
            track={localVideoTrack}
            mirror={facingMode === 'user'}
          />
          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={flipCamera}
            aria-label="Flip front or back camera"
            title="Tap to flip camera"
            className="absolute bottom-2 right-2 h-7 w-7 rounded-full surface-frosted text-white flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </m.button>
        </m.div>
      )}

      {/* Bottom Floating Glass Call Controls Pill */}
      <footer className="relative z-10 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-8 px-4 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex justify-center">
        <div className="inline-flex items-center gap-3 rounded-full surface-frosted px-4 py-2.5 shadow-2xl">
          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={toggleMute}
            disabled={callState === 'outgoing' || callState === 'connecting'}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            aria-pressed={isMuted}
            className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
              isMuted
                ? 'bg-[#FAFAFA] text-[#09090B]'
                : 'bg-[#18181B] border border-white/[0.08] text-[#FAFAFA] hover:bg-white/[0.1]'
            }`}
          >
            {isMuted ? (
              <MicOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" aria-hidden="true" />
            )}
          </m.button>

          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={toggleCamera}
            disabled={callState === 'outgoing' || callState === 'connecting'}
            aria-label={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
            aria-pressed={isCameraOn}
            title={isVideoStage ? 'Toggle Camera' : 'Upgrade to Video Call'}
            className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 ${
              isCameraOn
                ? 'bg-[#6366F1] text-white'
                : 'bg-[#18181B] border border-white/[0.08] text-[#FAFAFA] hover:bg-white/[0.1]'
            }`}
          >
            {isCameraOn ? (
              <Video className="h-5 w-5" aria-hidden="true" />
            ) : (
              <VideoOff className="h-5 w-5" aria-hidden="true" />
            )}
          </m.button>

          {isVideoStage && (
            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={flipCamera}
              disabled={!isCameraOn}
              aria-label="Flip camera"
              title="Flip front/back camera"
              className="h-12 w-12 rounded-full bg-[#18181B] border border-white/[0.08] text-[#FAFAFA] hover:bg-white/[0.1] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35"
            >
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
            </m.button>
          )}

          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={handlePrimaryHangup}
            aria-label={callState === 'outgoing' ? 'Cancel call' : 'End call'}
            className="h-12 px-5 rounded-full bg-[#EF4444] hover:bg-[#DC2626] text-white flex items-center justify-center gap-2 font-semibold text-xs shadow-lg shadow-[#EF4444]/30 cursor-pointer"
          >
            <PhoneOff className="h-5 w-5" aria-hidden="true" />
            {callState === 'outgoing' && <span>Cancel</span>}
          </m.button>
        </div>
      </footer>
    </m.div>
  );
}

export function ActiveCallScreen() {
  const ctx = useCall();
  const isVisible =
    (ctx.callState === 'outgoing' ||
      ctx.callState === 'connecting' ||
      ctx.callState === 'active') &&
    !ctx.isMinimized;

  return (
    <AnimatePresence>
      {isVisible && (
        <ActiveCallLayer
          key="active-call-screen"
          callState={ctx.callState}
          callType={ctx.callType}
          remoteUser={ctx.remoteUser}
          durationSec={ctx.durationSec}
          isMuted={ctx.isMuted}
          isCameraOn={ctx.isCameraOn}
          facingMode={ctx.facingMode}
          isSpeakerOn={ctx.isSpeakerOn}
          isRemoteMuted={ctx.isRemoteMuted}
          isRemoteCameraOn={ctx.isRemoteCameraOn}
          activeSpeakers={ctx.activeSpeakers}
          localVideoTrack={ctx.localVideoTrack}
          remoteVideoTrack={ctx.remoteVideoTrack}
          connectionState={ctx.connectionState}
          endCall={ctx.endCall}
          cancelCall={ctx.cancelCall}
          toggleMute={ctx.toggleMute}
          toggleCamera={ctx.toggleCamera}
          flipCamera={ctx.flipCamera}
          toggleSpeaker={ctx.toggleSpeaker}
          minimizeCall={ctx.minimizeCall}
        />
      )}
    </AnimatePresence>
  );
}
