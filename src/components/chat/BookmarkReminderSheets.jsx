import { useEffect, useState } from 'react';
import { AlertCircle, BellRing, Bookmark, Clock, ExternalLink, Trash2 } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Button } from '../ui/Button.jsx';

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function SetReminderSheet({ open, onClose, message, onSaved }) {
  const [preset, setPreset] = useState('none'); // 'none' | '15m' | '1h' | 'tomorrow' | 'custom'
  const [customDate, setCustomDate] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 2 * 3600 * 1000))
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPreset('none');
      setNote('');
      setError('');
    }
  }, [open, message?.id]);

  if (!message) return null;

  const computeReminderIso = () => {
    const now = Date.now();
    if (preset === 'none') return null;
    if (preset === '15m') return new Date(now + 15 * 60 * 1000).toISOString();
    if (preset === '1h') return new Date(now + 60 * 60 * 1000).toISOString();
    if (preset === 'tomorrow') {
      const d = new Date(now + 24 * 60 * 60 * 1000);
      d.setHours(9, 0, 0, 0);
      return d.toISOString();
    }
    if (preset === 'custom') {
      const parsed = new Date(customDate);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error('Pick a valid date and time.');
      }
      return parsed.toISOString();
    }
    return null;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const reminderAt = computeReminderIso();
      const res = await chatApi.upsertBookmark({
        messageId: message.id,
        reminderAt,
        note: note.trim(),
      });
      onSaved?.(res.bookmark, message.id);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not save bookmark.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Bookmark & Reminder"
      subtitle={`From ${message.senderName}`}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 text-xs text-[#A1A1AA] line-clamp-3">
          {message.content || message.body || 'Attachment / Poll message'}
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[#A1A1AA] block">
            Remind me
          </span>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'none', label: 'Save without reminder' },
              { id: '15m', label: 'In 15 minutes' },
              { id: '1h', label: 'In 1 hour' },
              { id: 'tomorrow', label: 'Tomorrow 9:00 AM' },
              { id: 'custom', label: 'Custom time…' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold border text-left cursor-pointer ${
                  preset === item.id
                    ? 'bg-[#6366F1]/20 border-[#6366F1]/50 text-[#FAFAFA]'
                    : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                } ${item.id === 'custom' ? 'col-span-2' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {preset === 'custom' && (
          <div className="space-y-1.5">
            <label
              htmlFor="custom-reminder-dt"
              className="text-xs font-semibold text-[#A1A1AA] block"
            >
              Custom date &amp; time
            </label>
            <input
              id="custom-reminder-dt"
              type="datetime-local"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="studio-input w-full min-h-[44px] rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 text-sm text-[#FAFAFA]"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="bookmark-note"
            className="text-xs font-semibold text-[#A1A1AA] block"
          >
            Personal note (optional)
          </label>
          <input
            id="bookmark-note"
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Follow up with Maya about the API"
            className="studio-input w-full min-h-[42px] rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" loading={saving}>
            {preset === 'none' ? 'Save Bookmark' : 'Save Reminder'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}

export function SavedRemindersSheet({ open, onClose, onJumpToMessage, onRemoved }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await chatApi.listBookmarks();
      setBookmarks(res.bookmarks || []);
    } catch {
      setBookmarks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  const handleDelete = async (bm) => {
    try {
      await chatApi.deleteBookmark(bm.id);
      setBookmarks((prev) => prev.filter((item) => item.id !== bm.id));
      onRemoved?.(bm.messageId);
    } catch {
      // Non-fatal
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Saved & Reminders"
      subtitle="Bookmarked messages and scheduled reminders"
    >
      {loading ? (
        <p className="text-xs text-[#A1A1AA] py-6 text-center">Loading saved items…</p>
      ) : bookmarks.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <Bookmark className="h-7 w-7 text-[#818CF8] mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-[#FAFAFA]">No bookmarks yet</p>
          <p className="text-xs text-[#A1A1AA]">
            Long-press any message to bookmark it or set a reminder.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {bookmarks.map((bm) => {
            const msg = bm.message;
            return (
              <li
                key={bm.id}
                className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                      {msg?.senderName || 'Saved Message'}
                    </p>
                    <p className="text-[11px] text-[#71717A] tabular-nums">
                      Saved {formatRelativeTime(bm.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {msg && (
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
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(bm)}
                      aria-label="Remove bookmark"
                      className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {msg && (
                  <p className="text-xs text-[#A1A1AA] line-clamp-3">
                    {msg.content || msg.body || 'Attachment / Poll'}
                  </p>
                )}

                {bm.note && (
                  <p className="text-[11px] text-[#FAFAFA]/90 bg-[#121215] rounded-lg px-2.5 py-1.5 border border-white/[0.06]">
                    Note: {bm.note}
                  </p>
                )}

                {bm.reminderAt && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#10B981]">
                    {bm.reminderSent ? (
                      <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {bm.reminderSent ? 'Reminder triggered · ' : 'Reminder: '}
                      {new Date(bm.reminderAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </BottomSheet>
  );
}
