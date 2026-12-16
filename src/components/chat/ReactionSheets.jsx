import { useEffect, useState } from 'react';
import { Sparkles, Trash2, Zap } from 'lucide-react';
import { FULL_EMOJIS, QUICK_EMOJIS } from '../../utils/chatHelpers.js';
import { Avatar } from '../ui/Avatar.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';

export function EmojiReactionSheet({
  open,
  onClose,
  onSelectEmoji,
  initialSuper = false,
}) {
  const [isSuper, setIsSuper] = useState(initialSuper);

  useEffect(() => {
    if (open) setIsSuper(initialSuper);
  }, [open, initialSuper]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Add Reaction"
      subtitle="Tap an emoji or activate Super Reaction for a burst highlight"
    >
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setIsSuper((prev) => !prev)}
          aria-pressed={isSuper}
          className={`w-full flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition cursor-pointer ${
            isSuper
              ? 'super-reaction-pill text-[#FAFAFA]'
              : 'bg-[#09090B] border border-white/[0.08] text-[#A1A1AA]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Zap
              className={`h-4 w-4 ${isSuper ? 'text-[#F59E0B]' : 'text-[#818CF8]'}`}
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-semibold text-[#FAFAFA]">
                Super Reaction
              </p>
              <p className="text-[11px] text-[#A1A1AA]">
                Gradient glow + animated burst effect
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
              isSuper ? 'bg-[#6366F1] text-white' : 'bg-[#18181B] text-[#71717A]'
            }`}
          >
            {isSuper ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            Quick reactions
          </p>
          <div className="grid grid-cols-6 gap-2">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  onSelectEmoji?.(em, isSuper);
                  onClose?.();
                }}
                className={`h-12 rounded-xl text-xl flex items-center justify-center active:scale-90 transition cursor-pointer ${
                  isSuper
                    ? 'super-reaction-pill'
                    : 'bg-[#09090B] border border-white/[0.08] hover:border-[#6366F1]/50'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#71717A]">
            All emojis
          </p>
          <div className="grid grid-cols-8 gap-1.5">
            {FULL_EMOJIS.map((em) => (
              <button
                key={`full-${em}`}
                type="button"
                onClick={() => {
                  onSelectEmoji?.(em, isSuper);
                  onClose?.();
                }}
                className="h-10 rounded-xl bg-[#09090B] border border-white/[0.06] text-lg flex items-center justify-center active:scale-90 transition cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

export function ReactionBreakdownSheet({
  open,
  onClose,
  message,
  initialBucketKey = '',
  canModerate = false,
  currentUserId,
  onRemoveReaction,
}) {
  const reactions = message?.reactions || [];
  const [selectedKey, setSelectedKey] = useState(initialBucketKey);

  useEffect(() => {
    if (open) {
      if (initialBucketKey) {
        setSelectedKey(initialBucketKey);
      } else if (reactions[0]) {
        setSelectedKey(
          `${reactions[0].isSuper ? 'super' : 'std'}:${reactions[0].emoji}`
        );
      }
    }
  }, [open, initialBucketKey, reactions]);

  const activeBucket =
    reactions.find(
      (r) => `${r.isSuper ? 'super' : 'std'}:${r.emoji}` === selectedKey
    ) || reactions[0];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Reactions"
      subtitle="See everyone who reacted to this message"
    >
      {reactions.length === 0 ? (
        <p className="text-xs text-[#A1A1AA] py-4 text-center">
          No reactions on this message yet.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {reactions.map((r) => {
              const key = `${r.isSuper ? 'super' : 'std'}:${r.emoji}`;
              const isSelected =
                activeBucket &&
                `${activeBucket.isSuper ? 'super' : 'std'}:${activeBucket.emoji}` === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedKey(key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    r.isSuper
                      ? 'super-reaction-pill text-[#FAFAFA]'
                      : isSelected
                      ? 'bg-[#6366F1] text-white'
                      : 'bg-[#09090B] border border-white/[0.08] text-[#A1A1AA]'
                  }`}
                >
                  <span>{r.emoji}</span>
                  {r.isSuper && <Sparkles className="h-3 w-3 text-[#F59E0B]" />}
                  <span className="tabular-nums">{r.count}</span>
                </button>
              );
            })}
          </div>

          {activeBucket && (
            <ul className="space-y-2">
              {(activeBucket.users || []).map((u) => {
                const canRemove = canModerate || u.id === currentUserId;
                return (
                  <li
                    key={`${u.id}-${activeBucket.emoji}-${activeBucket.isSuper}`}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={u.fullName} src={u.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                          {u.fullName}
                        </p>
                        {u.username && (
                          <p className="text-[11px] text-[#71717A] truncate">
                            @{u.username}
                          </p>
                        )}
                      </div>
                    </div>

                    {canRemove && (
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveReaction?.(message.id, {
                            emoji: activeBucket.emoji,
                            isSuper: activeBucket.isSuper,
                            targetUserId: u.id,
                          })
                        }
                        aria-label={`Remove ${u.fullName}'s reaction`}
                        className="h-8 w-8 rounded-full text-[#71717A] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
