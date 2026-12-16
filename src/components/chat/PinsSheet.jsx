import { useEffect, useState } from 'react';
import { ExternalLink, Pin, PinOff } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { Avatar } from '../ui/Avatar.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';

export function PinsSheet({
  open,
  onClose,
  channelId = null,
  threadId = null,
  conversationId = null,
  canPin = false,
  onJumpToMessage,
  onUnpinned,
}) {
  const [pins, setPins] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    const req = threadId
      ? chatApi.getThreadPins(threadId)
      : channelId
      ? chatApi.getChannelPins(channelId)
      : chatApi.getConversationPins(conversationId);

    req
      .then((res) => {
        if (active) setPins(res.pins || []);
      })
      .catch(() => {
        if (active) setPins([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, channelId, threadId, conversationId]);

  const handleUnpin = async (messageId) => {
    try {
      await chatApi.unpinMessage(messageId);
      setPins((prev) => prev.filter((p) => p.id !== messageId));
      onUnpinned?.(messageId);
    } catch {
      // Non-fatal
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Pinned Messages"
      subtitle="Important messages pinned in this conversation"
    >
      {loading ? (
        <p className="text-xs text-[#A1A1AA] py-6 text-center">Loading pins…</p>
      ) : pins.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <Pin className="h-7 w-7 text-[#818CF8] mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-[#FAFAFA]">No pinned messages</p>
          <p className="text-xs text-[#A1A1AA]">
            Long-press a message to pin it here for quick reference.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {pins.map((msg) => (
            <li
              key={msg.id}
              className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar name={msg.senderName} src={msg.senderAvatar} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                      {msg.senderName}
                    </p>
                    <p className="text-[10px] text-[#71717A] tabular-nums">
                      {formatRelativeTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onJumpToMessage?.(msg);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2.5 py-1 text-[11px] font-semibold text-[#818CF8] cursor-pointer"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    <span>Jump</span>
                  </button>
                  {canPin && (
                    <button
                      type="button"
                      onClick={() => handleUnpin(msg.id)}
                      aria-label="Unpin message"
                      className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
                    >
                      <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs text-[#A1A1AA] leading-relaxed whitespace-pre-wrap break-words">
                {msg.content || msg.body || (msg.poll ? `Poll: ${msg.poll.question}` : 'Attachment')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </BottomSheet>
  );
}
