import { useRef, useState } from 'react';
import { m } from 'framer-motion';
import { EASE_FLUID, PRESS_TAP_ICON } from '../../lib/motion.js';
import {
  AlertTriangle,
  Bookmark,
  ExternalLink,
  FileText,
  Megaphone,
  MoreVertical,
  Pin,
  SmilePlus,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { resolveMediaUrl } from '../../config/env.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { formatBytes } from '../../utils/chatHelpers.js';
import { RichMessageText } from '../../utils/markdownLinks.jsx';
import { speakTtsMessage } from '../../context/SocketContext.jsx';
import { Avatar } from '../ui/Avatar.jsx';
import { PollCard } from './PollCard.jsx';
import { VoiceWaveformPlayer } from './VoiceWaveformPlayer.jsx';
import { CallEventBubble } from '../calls/CallEventBubble.jsx';

export function MessageBubble({
  message,
  currentUserId,
  canModerate = false,
  canPin = false,
  canCallBack = false,
  isHighlighted = false,
  isLiveNew = false,
  onOpenActions,
  onOpenReactionPicker,
  onToggleReaction,
  onOpenReactionBreakdown,
  onSuppressEmbed,
  onImageClick,
  onPollUpdated,
  onSaveEdit,
  onCallBack,
  onError,
}) {
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [burstKey, setBurstKey] = useState('');

  const msgPressTimerRef = useRef(null);
  const reactPressTimerRef = useRef(null);

  if (message?.messageType === 'call_event') {
    const bubble = (
      <CallEventBubble
        message={message}
        currentUserId={currentUserId}
        canCallBack={canCallBack}
        onCallBack={onCallBack}
      />
    );
    if (!isLiveNew) return bubble;
    return (
      <m.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: EASE_FLUID }}
      >
        {bubble}
      </m.div>
    );
  }

  const isMine = message.senderId === currentUserId;
  const text = message.content || message.body || '';
  const attachments = Array.isArray(message.attachments) ? message.attachments : [];
  const previews =
    !message.suppressEmbeds && Array.isArray(message.linkPreviews)
      ? message.linkPreviews
      : [];
  const reactions = Array.isArray(message.reactions) ? message.reactions : [];

  const startMsgLongPress = () => {
    clearTimeout(msgPressTimerRef.current);
    msgPressTimerRef.current = setTimeout(() => {
      onOpenActions?.(message, () => {
        setEditDraft(text);
        setEditing(true);
      });
    }, 450);
  };

  const cancelMsgLongPress = () => {
    clearTimeout(msgPressTimerRef.current);
  };

  const startReactLongPress = (bucketKey) => {
    clearTimeout(reactPressTimerRef.current);
    reactPressTimerRef.current = setTimeout(() => {
      onOpenReactionBreakdown?.(message, bucketKey);
    }, 450);
  };

  const cancelReactLongPress = () => {
    clearTimeout(reactPressTimerRef.current);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const cleaned = editDraft.trim();
    if (!cleaned || savingEdit) return;
    setSavingEdit(true);
    try {
      await onSaveEdit?.(message.id, cleaned);
      setEditing(false);
    } catch (err) {
      onError?.(err.message || 'Could not save edit.');
    } finally {
      setSavingEdit(false);
    }
  };

  const Container = isLiveNew ? m.article : 'article';
  const liveMotionProps = isLiveNew
    ? {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.16, ease: EASE_FLUID },
      }
    : {};

  return (
    <Container
      id={`msg-${message.id}`}
      {...liveMotionProps}
      onTouchStart={startMsgLongPress}
      onTouchEnd={cancelMsgLongPress}
      onTouchMove={cancelMsgLongPress}
      onContextMenu={(e) => {
        e.preventDefault();
        onOpenActions?.(message, () => {
          setEditDraft(text);
          setEditing(true);
        });
      }}
      className={`group relative flex items-start gap-2.5 rounded-2xl px-2.5 py-2 transition-colors ${
        isHighlighted
          ? 'msg-jump-highlight border border-[#6366F1]/40'
          : 'hover:bg-white/[0.025]'
      }`}
    >
      <Avatar
        name={message.senderName}
        src={message.senderAvatar}
        size="sm"
        className="mt-0.5"
      />

      <div className="min-w-0 flex-1">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="text-xs font-semibold text-[#FAFAFA] truncate">
              {message.senderName}
            </span>
            <span className="text-[10px] text-[#71717A] tabular-nums shrink-0">
              {formatRelativeTime(message.createdAt)}
            </span>
            {message.editedAt && (
              <span className="text-[10px] text-[#71717A]">(edited)</span>
            )}
            {message.isTts && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakTtsMessage(message.senderName, text);
                }}
                title="Play Text-to-Speech"
                className="inline-flex items-center gap-1 rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2 py-0.5 text-[10px] font-semibold text-[#818CF8] active:scale-95 cursor-pointer"
              >
                <Volume2 className="h-2.5 w-2.5" aria-hidden="true" />
                <span>TTS</span>
              </button>
            )}
            {message.sourceChannelId && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#6366F1]/15 px-2 py-0.5 text-[10px] text-[#818CF8]">
                <Megaphone className="h-2.5 w-2.5" aria-hidden="true" />
                <span>Announcement</span>
              </span>
            )}
            {message.isPinned && (
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[#F59E0B]">
                <Pin className="h-2.5 w-2.5" aria-hidden="true" />
                <span>Pinned</span>
              </span>
            )}
            {message.isBookmarked && (
              <Bookmark
                className="h-3 w-3 text-[#818CF8] fill-[#818CF8]"
                aria-label="Bookmarked"
              />
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReactionPicker?.(message);
              }}
              aria-label={`React to ${message.senderName}'s message`}
              className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#FAFAFA] hover:bg-white/[0.06] flex items-center justify-center active:scale-90 transition cursor-pointer"
            >
              <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenActions?.(message, () => {
                  setEditDraft(text);
                  setEditing(true);
                });
              }}
              aria-label={`Actions for ${message.senderName}'s message`}
              className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#FAFAFA] hover:bg-white/[0.06] flex items-center justify-center active:scale-90 transition cursor-pointer"
            >
              <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* AutoMod Flagged Banner */}
        {message.isFlagged && (
          <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B]/12 border border-[#F59E0B]/30 px-2.5 py-1 text-[11px] text-[#FBBF24]">
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{message.flagReason || 'Flagged by AutoMod'}</span>
          </div>
        )}

        {/* Message Text or Inline Edit */}
        {editing ? (
          <form onSubmit={handleSaveEdit} className="mt-1.5 space-y-2">
            <textarea
              rows={2}
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              maxLength={4000}
              className="studio-input w-full rounded-xl bg-[#09090B] border border-[#6366F1]/60 px-3 py-2 text-sm text-[#FAFAFA] resize-none"
            />
            <div className="flex items-center gap-2 text-xs">
              <button
                type="submit"
                disabled={savingEdit || !editDraft.trim()}
                className="px-3 py-1 rounded-full bg-[#6366F1] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingEdit ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-3 py-1 rounded-full bg-[#18181B] text-[#A1A1AA] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          text && (
            <p className="mt-0.5 text-sm text-[#FAFAFA]/92 leading-relaxed whitespace-pre-wrap break-words">
              <RichMessageText text={text} />
            </p>
          )
        )}

        {/* Sticker */}
        {message.sticker && (
          <div className="mt-1.5 inline-block">
            <img
              src={resolveMediaUrl(message.sticker.imageUrl)}
              alt={message.sticker.name || 'Sticker'}
              className="h-24 w-24 object-contain rounded-2xl"
            />
          </div>
        )}

        {/* Attachments (Images, Videos, Voice Clips, PDFs/Docs) */}
        {attachments.length > 0 && (
          <div className="mt-2 space-y-2">
            {attachments.map((att, idx) => {
              const mime = String(att.mime_type || '').toLowerCase();
              const src = resolveMediaUrl(att.url);

              if (mime.startsWith('image/')) {
                return (
                  <button
                    key={`${att.url}-${idx}`}
                    type="button"
                    onClick={() => onImageClick?.({ url: src, title: att.name })}
                    className="block rounded-xl overflow-hidden border border-white/[0.1] bg-[#09090B] max-w-xs active:scale-[0.99] transition cursor-zoom-in"
                  >
                    <img
                      src={src}
                      alt={att.name || 'Image attachment'}
                      loading="lazy"
                      className="max-h-64 w-auto object-cover"
                    />
                  </button>
                );
              }

              if (mime.startsWith('video/')) {
                return (
                  <div
                    key={`${att.url}-${idx}`}
                    className="rounded-xl overflow-hidden border border-white/[0.1] bg-black max-w-xs"
                  >
                    <video
                      src={src}
                      controls
                      playsInline
                      preload="metadata"
                      className="max-h-64 w-full"
                    />
                  </div>
                );
              }

              if (mime.startsWith('audio/')) {
                return (
                  <VoiceWaveformPlayer key={`${att.url}-${idx}`} attachment={att} />
                );
              }

              return (
                <a
                  key={`${att.url}-${idx}`}
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#121215] border border-white/[0.08] px-3 py-2.5 max-w-xs hover:border-[#6366F1]/40 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-[#6366F1]/15 text-[#818CF8] flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                        {att.name || 'Document'}
                      </p>
                      <p className="text-[10px] text-[#71717A] tabular-nums">
                        {formatBytes(att.size_bytes)}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-[#A1A1AA] shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        )}

        {/* OpenGraph Link Embed Cards */}
        {previews.length > 0 && (
          <div className="mt-2 space-y-2 max-w-md">
            {previews.map((og, idx) => (
              <div
                key={`${og.url}-${idx}`}
                className="relative rounded-xl bg-[#121215] border border-white/[0.08] overflow-hidden"
              >
                {(isMine || canModerate) && (
                  <button
                    type="button"
                    onClick={() => onSuppressEmbed?.(message.id)}
                    aria-label="Suppress embed preview"
                    title="Suppress Embed"
                    className="absolute top-2 right-2 z-10 h-6 w-6 rounded-full bg-[#09090B]/85 border border-white/[0.15] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                <a
                  href={og.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 space-y-1.5"
                >
                  {og.siteName && (
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#818CF8]">
                      {og.siteName}
                    </p>
                  )}
                  <p className="text-xs font-semibold text-[#FAFAFA] pr-6 line-clamp-2">
                    {og.title}
                  </p>
                  {og.description && (
                    <p className="text-[11px] text-[#A1A1AA] line-clamp-2">
                      {og.description}
                    </p>
                  )}
                  {og.image && (
                    <img
                      src={og.image}
                      alt={og.title || 'Link preview'}
                      loading="lazy"
                      className="mt-1.5 w-full max-h-40 object-cover rounded-lg border border-white/[0.06]"
                    />
                  )}
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Live Poll */}
        {message.poll && (
          <PollCard
            poll={message.poll}
            onPollUpdated={(poll) => onPollUpdated?.(message.id, poll)}
            onError={onError}
          />
        )}

        {/* Reactions & Super Reactions */}
        {reactions.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {reactions.map((r) => {
              const bucketKey = `${r.isSuper ? 'super' : 'std'}:${r.emoji}`;
              const isBursting = r.isSuper && burstKey === bucketKey;

              return (
                <m.button
                  key={bucketKey}
                  type="button"
                  whileTap={PRESS_TAP_ICON}
                  layout
                  transition={{ duration: 0.15, ease: EASE_FLUID }}
                  onClick={() => {
                    if (r.isSuper && !r.me) {
                      setBurstKey(bucketKey);
                      setTimeout(() => setBurstKey(''), 650);
                    }
                    onToggleReaction?.(message.id, r.emoji, r.isSuper, r.me);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    startReactLongPress(bucketKey);
                  }}
                  onTouchEnd={cancelReactLongPress}
                  onTouchMove={cancelReactLongPress}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onOpenReactionBreakdown?.(message, bucketKey);
                  }}
                  aria-pressed={r.me}
                  title="Tap to toggle · Long-press to see who reacted"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    r.isSuper
                      ? `super-reaction-pill ${isBursting ? 'super-reaction-burst' : ''} text-[#FAFAFA]`
                      : r.me
                      ? 'bg-[#6366F1]/20 border border-[#6366F1]/45 text-[#818CF8]'
                      : 'bg-[#121215] border border-white/[0.08] text-[#A1A1AA]'
                  }`}
                >
                  <span>{r.emoji}</span>
                  {r.isSuper && (
                    <Sparkles className="h-2.5 w-2.5 text-[#F59E0B]" aria-hidden="true" />
                  )}
                  <span className="tabular-nums text-[11px]">{r.count}</span>
                </m.button>
              );
            })}
          </div>
        )}
      </div>
    </Container>
  );
}
