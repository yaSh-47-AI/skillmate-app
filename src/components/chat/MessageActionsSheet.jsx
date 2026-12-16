import {
  Bookmark,
  Clock,
  EyeOff,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  SmilePlus,
  Trash2,
  Zap,
} from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { QUICK_EMOJIS } from '../../utils/chatHelpers.js';

export function MessageActionsSheet({
  open,
  onClose,
  message,
  currentUserId,
  canPin = false,
  canModerate = false,
  canBranchThread = false,
  onToggleReaction,
  onOpenFullReactions,
  onBranchThread,
  onTogglePin,
  onOpenBookmarkReminder,
  onSuppressEmbed,
  onStartEdit,
  onDeleteMessage,
}) {
  if (!message) return null;

  const isMine = message.senderId === currentUserId;
  const canDelete = isMine || canModerate;
  const hasVisibleEmbeds =
    !message.suppressEmbeds &&
    Array.isArray(message.linkPreviews) &&
    message.linkPreviews.length > 0;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Message Actions"
      subtitle={`Sent by ${message.senderName}`}
    >
      <div className="space-y-4">
        {/* Quick Emoji Bar */}
        <div className="flex items-center justify-between gap-1.5">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                onToggleReaction?.(message.id, em, false, false);
                onClose?.();
              }}
              className="flex-1 h-11 rounded-xl bg-[#09090B] border border-white/[0.08] text-lg flex items-center justify-center active:scale-90 transition cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>

        {/* Action List */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onOpenFullReactions?.(message, false);
            }}
            className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
          >
            <SmilePlus className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
            <span>More Emojis</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              onOpenFullReactions?.(message, true);
            }}
            className="w-full flex items-center gap-3 rounded-xl super-reaction-pill px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
          >
            <Zap className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Add Super Reaction</span>
          </button>

          {canBranchThread && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onBranchThread?.(message);
              }}
              className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
              <span>Reply in Thread</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose?.();
              onOpenBookmarkReminder?.(message);
            }}
            className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
          >
            {message.isBookmarked ? (
              <Clock className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
            )}
            <span>
              {message.isBookmarked ? 'Edit Bookmark / Set Reminder' : 'Bookmark or Set Reminder'}
            </span>
          </button>

          {canPin && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onTogglePin?.(message);
              }}
              className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
            >
              {message.isPinned ? (
                <>
                  <PinOff className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>Unpin Message</span>
                </>
              ) : (
                <>
                  <Pin className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>Pin Message</span>
                </>
              )}
            </button>
          )}

          {hasVisibleEmbeds && (isMine || canModerate) && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onSuppressEmbed?.(message.id);
              }}
              className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
            >
              <EyeOff className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
              <span>Suppress Embed Preview</span>
            </button>
          )}

          {isMine && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onStartEdit?.();
              }}
              className="w-full flex items-center gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-xs font-semibold text-[#FAFAFA] active:scale-[0.99] cursor-pointer"
            >
              <Pencil className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
              <span>Edit Message</span>
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onDeleteMessage?.(message.id);
              }}
              className="w-full flex items-center gap-3 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-3 text-xs font-semibold text-[#F87171] active:scale-[0.99] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete Message</span>
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
