import { Phone, PhoneIncoming, PhoneMissed, PhoneOff, Video, VideoOff } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters.js';

function formatHumanDuration(durationSec = 0) {
  const sec = Math.max(0, Math.round(Number(durationSec) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}m ${rem}s`;
}

export function CallEventBubble({ message, currentUserId, canCallBack = false, onCallBack }) {
  const meta = message?.metadata || {};
  const callType = meta.callType === 'video' ? 'video' : 'voice';
  const status = meta.status || 'ended';
  const durationSec = Number(meta.durationSec || 0);
  const isVideo = callType === 'video';
  const isMissedOrDeclined =
    status === 'missed' || status === 'declined' || status === 'busy';

  let label = message.body || (isVideo ? 'Video call' : 'Voice call');
  if (!message.body) {
    if (status === 'ended') {
      label = `${isVideo ? 'Video' : 'Voice'} call · ${formatHumanDuration(durationSec)}`;
    } else if (status === 'missed') {
      label = `Missed ${isVideo ? 'video' : 'voice'} call`;
    } else if (status === 'declined') {
      label = `${isVideo ? 'Video' : 'Voice'} call declined`;
    } else if (status === 'busy') {
      label = `${isVideo ? 'Video' : 'Voice'} call · Busy`;
    }
  }

  let Icon = isVideo ? Video : Phone;
  let iconWrapClass = 'bg-[#10B981]/15 text-[#10B981]';
  let subtitle = meta.callerId === currentUserId ? 'Outgoing' : 'Incoming';

  if (status === 'missed') {
    Icon = isVideo ? VideoOff : PhoneMissed;
    iconWrapClass = 'bg-[#F87171]/15 text-[#F87171]';
    subtitle = meta.callerId === currentUserId ? 'No answer' : 'Missed';
  } else if (status === 'declined' || status === 'busy') {
    Icon = isVideo ? VideoOff : PhoneOff;
    iconWrapClass = 'bg-[#F59E0B]/15 text-[#FBBF24]';
    subtitle = status === 'busy' ? 'Busy' : 'Declined';
  } else if (meta.callerId && meta.callerId !== currentUserId) {
    Icon = isVideo ? Video : PhoneIncoming;
  }

  return (
    <div id={`msg-${message.id}`} className="py-1.5 px-2">
      <div className="rounded-2xl bg-[#121215] border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-9 w-9 rounded-xl ${iconWrapClass} flex items-center justify-center shrink-0`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p
              className={`text-xs font-semibold truncate ${
                isMissedOrDeclined ? 'text-[#FCA5A5]' : 'text-[#FAFAFA]'
              }`}
            >
              {label}
            </p>
            <p className="text-[11px] text-[#71717A] tabular-nums">
              {subtitle} · {formatRelativeTime(message.createdAt)}
            </p>
          </div>
        </div>

        {canCallBack && (
          <button
            type="button"
            onClick={() => onCallBack?.(callType)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#6366F1]/18 hover:bg-[#6366F1]/28 border border-[#6366F1]/40 px-3 py-1.5 text-[11px] font-semibold text-[#A5B4FC] active:scale-95 transition cursor-pointer"
          >
            {isVideo ? (
              <Video className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Phone className="h-3 w-3" aria-hidden="true" />
            )}
            <span>Call back</span>
          </button>
        )}
      </div>
    </div>
  );
}
