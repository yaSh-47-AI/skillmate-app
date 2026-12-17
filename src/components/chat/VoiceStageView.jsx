import { useState } from 'react';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import {
  PRESS_TAP_ICON,
  SHEET_TRANSITION,
  TRANSITION_BACKDROP,
} from '../../lib/motion.js';
import { useOverlayBackDismiss } from '../../lib/overlayStack.js';
import {
  Hand,
  Headphones,
  HeadphoneOff,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  UserMinus,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { Button } from '../ui/Button.jsx';
import { hasChannelPerm } from '../../utils/chatHelpers.js';

function ParticipantTile({
  participant,
  isSelf,
  isStage,
  canModerate,
  onToggleSpeaker,
}) {
  return (
    <div
      className={`rounded-2xl bg-[#121215] border p-3.5 flex flex-col items-center text-center gap-2 relative transition ${
        participant.handRaised
          ? 'border-[#F59E0B]/50'
          : participant.isSpeaker && !participant.muted
          ? 'border-[#10B981]/35'
          : 'border-white/[0.08]'
      }`}
    >
      {participant.handRaised && (
        <span
          title="Hand raised"
          className="absolute top-2.5 right-2.5 h-6 w-6 rounded-full bg-[#F59E0B]/20 border border-[#F59E0B]/40 text-[#FBBF24] flex items-center justify-center"
        >
          <Hand className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}

      <div
        className={`rounded-full p-0.5 ${
          participant.isSpeaker && !participant.muted
            ? 'ring-2 ring-[#10B981]'
            : ''
        }`}
      >
        <Avatar
          name={participant.fullName}
          src={participant.avatarUrl}
          size="md"
        />
      </div>

      <div className="min-w-0 w-full">
        <p className="text-xs font-semibold text-[#FAFAFA] truncate">
          {participant.fullName}
          {isSelf ? ' (You)' : ''}
        </p>
        <div className="flex items-center justify-center gap-1.5 mt-1 text-[10px]">
          {participant.muted ? (
            <span className="inline-flex items-center gap-0.5 text-[#F87171]">
              <MicOff className="h-3 w-3" aria-hidden="true" />
              <span>Muted</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 text-[#10B981]">
              <Mic className="h-3 w-3" aria-hidden="true" />
              <span>Live</span>
            </span>
          )}
          {participant.deafened && (
            <HeadphoneOff className="h-3 w-3 text-[#F87171]" aria-label="Deafened" />
          )}
        </div>
      </div>

      {isStage && canModerate && !isSelf && (
        <button
          type="button"
          onClick={() => onToggleSpeaker?.(participant.userId, !participant.isSpeaker)}
          className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#18181B] border border-white/[0.1] px-2.5 py-1 text-[10px] font-medium text-[#818CF8] active:scale-95 transition cursor-pointer"
        >
          {participant.isSpeaker ? (
            <>
              <UserMinus className="h-3 w-3" aria-hidden="true" />
              <span>Move to audience</span>
            </>
          ) : (
            <>
              <UserPlus className="h-3 w-3" aria-hidden="true" />
              <span>Invite to stage</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

export function VoiceStageView({
  channel,
  serverDetail,
  currentUserId,
  participants = [],
  isConnectedToThisRoom = false,
  unreadLiveChatCount = 0,
  onJoin,
  onLeave,
  onToggleMute,
  onToggleDeafen,
  onToggleHand,
  onPromoteSpeaker,
  renderLiveChat,
}) {
  const [liveChatOpen, setLiveChatOpen] = useState(false);

  const isStage = channel?.type === 'stage';
  const selfParticipant = participants.find((p) => p.userId === currentUserId);
  const canModerate =
    hasChannelPerm(serverDetail, 'manage_channels') ||
    hasChannelPerm(serverDetail, 'manage_messages');

  const speakers = isStage
    ? participants.filter((p) => p.isSpeaker)
    : participants;
  const audience = isStage ? participants.filter((p) => !p.isSpeaker) : [];

  return (
    <div className="relative flex-1 flex flex-col min-h-0 bg-[#09090B]">
      {/* Main Voice / Stage Participant Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        <div className="rounded-2xl bg-[#121215] border border-white/[0.08] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 text-[#10B981] flex items-center justify-center shrink-0">
              {isStage ? (
                <Radio className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#FAFAFA] truncate">
                {isStage ? 'Live Stage Session' : 'Voice Channel'}
              </p>
              <p className="text-xs text-[#A1A1AA] truncate">
                {participants.length === 0
                  ? 'No one is connected yet — hop in to start'
                  : `${participants.length} ${
                      participants.length === 1 ? 'person' : 'people'
                    } in room`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLiveChatOpen(true)}
            className="relative inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#18181B] border border-white/[0.1] text-xs font-semibold text-[#FAFAFA] active:scale-95 transition cursor-pointer shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
            <span>Live Chat</span>
            {unreadLiveChatCount > 0 && (
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            )}
          </button>
        </div>

        {participants.length === 0 ? (
          <div className="rounded-2xl bg-[#121215]/70 border border-white/[0.08] p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#FAFAFA]">
              {isStage ? 'Stage is quiet right now' : 'Voice room is empty'}
            </p>
            <p className="text-xs text-[#A1A1AA] max-w-xs mx-auto">
              Join the session to talk live or open Live Chat to message members while listening.
            </p>
            <Button variant="primary" size="md" onClick={onJoin}>
              {isStage ? 'Join Stage Audience' : 'Join Voice'}
            </Button>
          </div>
        ) : (
          <>
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                {isStage ? `Speakers (${speakers.length})` : `Connected (${speakers.length})`}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {speakers.map((p) => (
                  <ParticipantTile
                    key={p.userId}
                    participant={p}
                    isSelf={p.userId === currentUserId}
                    isStage={isStage}
                    canModerate={canModerate}
                    onToggleSpeaker={onPromoteSpeaker}
                  />
                ))}
              </div>
            </section>

            {isStage && audience.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Audience ({audience.length})
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {audience.map((p) => (
                    <ParticipantTile
                      key={p.userId}
                      participant={p}
                      isSelf={p.userId === currentUserId}
                      isStage={isStage}
                      canModerate={canModerate}
                      onToggleSpeaker={onPromoteSpeaker}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* Bottom Voice / Stage Control Dock */}
      <div className="shrink-0 surface-frosted border-x-0 border-b-0 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {!isConnectedToThisRoom ? (
          <div className="flex items-center gap-2.5">
            <Button variant="primary" size="lg" onClick={onJoin} className="flex-1">
              {isStage ? 'Join Stage' : 'Join Voice'}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setLiveChatOpen(true)}
            >
              <MessageSquare className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
              <span>Chat</span>
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-around gap-2">
            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={() => onToggleMute(!selfParticipant?.muted)}
              aria-label={selfParticipant?.muted ? 'Unmute microphone' : 'Mute microphone'}
              className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                selfParticipant?.muted
                  ? 'bg-[#F87171]/20 border border-[#F87171]/40 text-[#F87171]'
                  : 'bg-[#18181B] border border-white/[0.12] text-[#FAFAFA]'
              }`}
            >
              {selfParticipant?.muted ? (
                <MicOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </m.button>

            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={() => onToggleDeafen(!selfParticipant?.deafened)}
              aria-label={selfParticipant?.deafened ? 'Undeafen' : 'Deafen'}
              className={`h-12 w-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                selfParticipant?.deafened
                  ? 'bg-[#F87171]/20 border border-[#F87171]/40 text-[#F87171]'
                  : 'bg-[#18181B] border border-white/[0.12] text-[#FAFAFA]'
              }`}
            >
              {selfParticipant?.deafened ? (
                <HeadphoneOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Headphones className="h-5 w-5" aria-hidden="true" />
              )}
            </m.button>

            {isStage && !selfParticipant?.isSpeaker && (
              <m.button
                type="button"
                whileTap={PRESS_TAP_ICON}
                onClick={() => onToggleHand(!selfParticipant?.handRaised)}
                aria-label={selfParticipant?.handRaised ? 'Lower hand' : 'Raise hand to speak'}
                className={`h-12 px-4 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selfParticipant?.handRaised
                    ? 'bg-[#F59E0B] text-[#09090B]'
                    : 'bg-[#18181B] border border-white/[0.12] text-[#FAFAFA]'
                }`}
              >
                <Hand className="h-4 w-4" aria-hidden="true" />
                <span>{selfParticipant?.handRaised ? 'Hand up' : 'Raise'}</span>
              </m.button>
            )}

            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={() => setLiveChatOpen(true)}
              aria-label="Open live text chat"
              className="relative h-12 w-12 rounded-full bg-[#18181B] border border-white/[0.12] text-[#818CF8] flex items-center justify-center cursor-pointer"
            >
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              {unreadLiveChatCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-[#121215]" />
              )}
            </m.button>

            <m.button
              type="button"
              whileTap={PRESS_TAP_ICON}
              onClick={onLeave}
              aria-label="Disconnect from voice"
              className="h-12 w-12 rounded-full bg-[#EF4444] text-white flex items-center justify-center cursor-pointer"
            >
              <PhoneOff className="h-5 w-5" aria-hidden="true" />
            </m.button>
          </div>
        )}
      </div>

      {/* Integrated Live Text Chat Slide-Over Panel */}
      <AnimatePresence>
        {liveChatOpen && (
          <LiveChatSlideOver
            key="voice-live-chat"
            channelName={channel?.name}
            isConnected={isConnectedToThisRoom}
            onClose={() => setLiveChatOpen(false)}
          >
            {renderLiveChat?.()}
          </LiveChatSlideOver>
        )}
      </AnimatePresence>
    </div>
  );
}

function LiveChatSlideOver({ channelName, isConnected, onClose, children }) {
  const isPresent = useIsPresent();
  useOverlayBackDismiss(true, onClose);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <m.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: TRANSITION_BACKDROP }}
        exit={{ opacity: 0, transition: TRANSITION_BACKDROP }}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <m.div
        role="dialog"
        aria-modal="true"
        aria-label="Live Voice Text Chat"
        variants={SHEET_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 flex-1 flex flex-col bg-[#09090B] pt-[env(safe-area-inset-top)]"
      >
        <div className="h-14 shrink-0 px-4 surface-frosted border-x-0 border-t-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#FAFAFA] truncate">
              Live Chat · #{channelName}
            </h2>
            <p className="text-[11px] text-[#10B981]">
              {isConnected
                ? 'Voice session stays active while chatting'
                : 'Channel text chat'}
            </p>
          </div>
          <m.button
            type="button"
            whileTap={PRESS_TAP_ICON}
            onClick={onClose}
            aria-label="Close live chat"
            className="h-9 w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#FAFAFA] flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </m.button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </m.div>
    </div>
  );
}
