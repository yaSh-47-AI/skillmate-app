import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Users } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';

export function ChannelSummaryModal({ open, onClose, channel }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !channel?.id) return;
    let active = true;
    setLoading(true);
    setError('');
    chatApi
      .getChannelSummary(channel.id, 80)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not generate channel summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, channel?.id]);

  const bulletPoints = data?.summary
    ? data.summary
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Catch Me Up · #${channel?.name || 'channel'}`}
      subtitle="Smart recap of recent activity, topics, and decisions"
    >
      {loading ? (
        <div className="py-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#818CF8]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Summarizing recent messages…</span>
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3.5 w-full rounded skeleton-shimmer" />
            <div className="h-3.5 w-2/3 rounded skeleton-shimmer" />
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-3 text-xs text-[#F87171] flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : data ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2.5 py-0.5 font-semibold text-[#818CF8]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{data.mode === 'gemini' ? 'AI Summary' : 'Channel Digest'}</span>
            </span>
            <span className="text-[#71717A] tabular-nums">
              {data.messageCount} messages analyzed
            </span>
          </div>

          <div className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3.5 space-y-2">
            <h3 className="text-xs font-semibold text-[#FAFAFA]">Recap</h3>
            <ul className="space-y-1.5 text-xs text-[#A1A1AA] list-disc pl-4 leading-relaxed">
              {bulletPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>

          {data.decisions?.length > 0 && (
            <div className="rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 p-3.5 space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#10B981]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Decisions &amp; Action Notes</span>
              </h3>
              <ul className="space-y-1 text-xs text-[#FAFAFA]/90 list-disc pl-4">
                {data.decisions.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>
          )}

          {data.topics?.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#A1A1AA]">Key Topics</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.topics.map((topic) => (
                  <span
                    key={topic}
                    className="rounded-full bg-[#18181B] border border-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#818CF8]"
                  >
                    #{topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          {data.participants?.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Most Active Participants</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.participants.slice(0, 6).map((p) => (
                  <span
                    key={p.id || p.fullName}
                    className="rounded-full bg-[#09090B] border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#FAFAFA] tabular-nums"
                  >
                    {p.fullName} · {p.messageCount}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </BottomSheet>
  );
}
