import { useState } from 'react';
import { m } from 'framer-motion';
import { BarChart3, Check, Clock } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { EASE_FLUID, PRESS_TAP } from '../../lib/motion.js';

function formatExpiresLabel(expiresAt, isExpired) {
  if (isExpired) return 'Poll closed';
  if (!expiresAt) return 'Active';
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) return 'Poll closed';
  const hours = Math.floor(diffMs / 3600000);
  if (hours >= 24) {
    const days = Math.ceil(hours / 24);
    return `${days}d left`;
  }
  if (hours >= 1) return `${hours}h left`;
  const mins = Math.max(1, Math.ceil(diffMs / 60000));
  return `${mins}m left`;
}

export function PollCard({ poll, onPollUpdated, onError }) {
  const [voting, setVoting] = useState(false);
  if (!poll) return null;

  const totalVotes = Number(poll.totalVotes || 0);
  const myVotes = Array.isArray(poll.myVotes) ? poll.myVotes : [];

  const handleToggleOption = async (optionId) => {
    if (poll.isExpired || voting) return;
    let nextOptionIds;
    if (poll.allowMultiselect) {
      nextOptionIds = myVotes.includes(optionId)
        ? myVotes.filter((id) => id !== optionId)
        : [...myVotes, optionId];
    } else {
      nextOptionIds = myVotes.includes(optionId) ? [] : [optionId];
    }

    setVoting(true);
    try {
      const res = await chatApi.votePoll(poll.id, nextOptionIds);
      if (res?.poll) {
        onPollUpdated?.(res.poll);
      }
    } catch (err) {
      onError?.(err.message || 'Could not submit vote.');
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="mt-2 rounded-2xl bg-[#121215] border border-white/[0.1] p-3.5 space-y-3 max-w-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#818CF8]">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{poll.allowMultiselect ? 'Multi-select Poll' : 'Poll'}</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] text-[#71717A] tabular-nums">
          <Clock className="h-3 w-3" aria-hidden="true" />
          <span>{formatExpiresLabel(poll.expiresAt, poll.isExpired)}</span>
        </span>
      </div>

      <p className="text-sm font-semibold text-[#FAFAFA] leading-snug">
        {poll.question}
      </p>

      <div className="space-y-1.5">
        {(poll.options || []).map((opt) => {
          const isSelected = myVotes.includes(opt.id);
          const count = Number(opt.votesCount || 0);
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

          return (
            <m.button
              key={opt.id}
              type="button"
              whileTap={poll.isExpired || voting ? undefined : PRESS_TAP}
              disabled={poll.isExpired || voting}
              onClick={() => handleToggleOption(opt.id)}
              aria-pressed={isSelected}
              className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-default ${
                isSelected
                  ? 'border-[#6366F1]/60 bg-[#6366F1]/10'
                  : 'border-white/[0.08] bg-[#09090B]'
              }`}
            >
              <m.div
                initial={false}
                animate={{ scaleX: pct / 100 }}
                transition={{ duration: 0.24, ease: EASE_FLUID }}
                className={`absolute inset-y-0 left-0 w-full origin-left ${
                  isSelected ? 'bg-[#6366F1]/25' : 'bg-white/[0.05]'
                }`}
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 min-w-0 font-medium text-[#FAFAFA]">
                  {opt.emoji && <span className="shrink-0">{opt.emoji}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 tabular-nums text-[11px]">
                  {isSelected && (
                    <Check className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                  )}
                  <span className="text-[#A1A1AA]">{pct}%</span>
                  <span className="text-[#71717A]">({count})</span>
                </span>
              </div>
            </m.button>
          );
        })}
      </div>

      <p className="text-[11px] text-[#71717A] tabular-nums">
        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
        {poll.isExpired ? ' · Final results' : ' · Tap an option to vote'}
      </p>
    </div>
  );
}
