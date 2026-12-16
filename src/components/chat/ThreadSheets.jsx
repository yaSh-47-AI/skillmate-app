import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Bell,
  Lock,
  MessageSquare,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import {
  AUTO_ARCHIVE_OPTIONS,
  THREAD_NOTIFY_OPTIONS,
  getAutoArchiveLabel,
} from '../../utils/chatHelpers.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';

export function CreateThreadSheet({
  open,
  onClose,
  channelId,
  parentMessage = null,
  serverMembers = [],
  isForumPost = false,
  onCreated,
}) {
  const [title, setTitle] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [autoArchiveMinutes, setAutoArchiveMinutes] = useState(1440);
  const [tagsDraft, setTagsDraft] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      if (parentMessage && !title) {
        const preview = (parentMessage.content || parentMessage.body || '').slice(0, 50);
        setTitle(preview ? `Thread: ${preview}` : 'New Thread');
      }
    }
  }, [open, parentMessage]);

  const toggleMember = (uid) => {
    setSelectedMemberIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!channelId) return;
    setError('');
    setSubmitting(true);
    try {
      const tags = tagsDraft
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      const res = await chatApi.createThread(channelId, {
        title: title.trim(),
        parentMessageId: parentMessage?.id || null,
        isPrivate: isForumPost ? false : isPrivate,
        autoArchiveMinutes: Number(autoArchiveMinutes),
        tags,
        memberIds: isPrivate ? selectedMemberIds : [],
        initialContent: initialContent.trim() || undefined,
      });
      setTitle('');
      setInitialContent('');
      setTagsDraft('');
      setIsPrivate(false);
      setSelectedMemberIds([]);
      onCreated?.(res);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not create thread.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isForumPost ? 'New Forum Post' : 'Create Thread'}
      subtitle={
        parentMessage
          ? `Branching from ${parentMessage.senderName}'s message`
          : 'Focused side conversation with configurable auto-archive'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="thread-title"
          label={isForumPost ? 'Post title' : 'Thread name'}
          placeholder={
            isForumPost ? 'Feedback on my React portfolio' : 'Debugging the socket sync'
          }
          required
          minLength={1}
          maxLength={180}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="thread-initial-msg"
            className="text-xs font-semibold tracking-wide text-[#A1A1AA]"
          >
            {isForumPost ? 'Post body' : 'First message (optional)'}
          </label>
          <textarea
            id="thread-initial-msg"
            rows={3}
            maxLength={4000}
            required={isForumPost}
            value={initialContent}
            onChange={(e) => setInitialContent(e.target.value)}
            placeholder="Kick off the thread…"
            className="studio-input w-full rounded-xl bg-[#09090B] border border-white/[0.08] focus:border-[#6366F1]/80 px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] resize-none"
          />
        </div>

        <Input
          id="thread-tags"
          label="Tags (comma-separated, optional)"
          placeholder="react, help, showcase"
          value={tagsDraft}
          onChange={(e) => setTagsDraft(e.target.value)}
        />

        <div className="space-y-1.5">
          <span className="text-xs font-semibold tracking-wide text-[#A1A1AA] block">
            Auto-hide after inactivity
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {AUTO_ARCHIVE_OPTIONS.map((opt) => (
              <button
                key={opt.minutes}
                type="button"
                onClick={() => setAutoArchiveMinutes(opt.minutes)}
                className={`min-h-[36px] rounded-xl text-xs font-semibold border active:scale-95 transition cursor-pointer ${
                  autoArchiveMinutes === opt.minutes
                    ? 'bg-[#6366F1] border-[#6366F1] text-white'
                    : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {!isForumPost && (
          <div className="space-y-2.5">
            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-2.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[#FAFAFA]">
                  Private Thread
                </p>
                <p className="text-[11px] text-[#71717A]">
                  Only invited members and moderators can view
                </p>
              </div>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="h-4 w-4 accent-[#6366F1]"
              />
            </label>

            {isPrivate && serverMembers.length > 0 && (
              <div className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 space-y-2 max-h-36 overflow-y-auto">
                <p className="text-[11px] font-semibold text-[#A1A1AA]">
                  Invite members
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {serverMembers.map((m) => {
                    const checked = selectedMemberIds.includes(m.userId);
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => toggleMember(m.userId)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer ${
                          checked
                            ? 'bg-[#6366F1]/20 border-[#6366F1]/40 text-[#818CF8]'
                            : 'bg-[#121215] border-white/[0.08] text-[#A1A1AA]'
                        }`}
                      >
                        {m.fullName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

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
          <Button type="submit" variant="primary" size="md" loading={submitting}>
            {isForumPost ? 'Publish Post' : 'Create Thread'}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}

export function ThreadListSheet({
  open,
  onClose,
  channel,
  canCreate = true,
  onSelectThread,
  onOpenCreateThread,
}) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  const loadThreads = useCallback(async () => {
    if (!channel?.id) return;
    setLoading(true);
    try {
      const res = await chatApi.listChannelThreads(channel.id, {
        archived: showArchived ? 'all' : 'false',
      });
      setThreads(res.threads || []);
    } catch {
      setThreads([]);
    } finally {
      setLoading(false);
    }
  }, [channel?.id, showArchived]);

  useEffect(() => {
    if (open) loadThreads();
  }, [open, loadThreads]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Threads in #${channel?.name || 'channel'}`}
      subtitle="Active and archived side threads"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium border cursor-pointer ${
              showArchived
                ? 'bg-[#6366F1]/15 border-[#6366F1]/35 text-[#818CF8]'
                : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            {showArchived ? 'Showing archived' : 'Include archived'}
          </button>
          {canCreate && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                onClose?.();
                onOpenCreateThread?.();
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Thread</span>
            </Button>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-[#A1A1AA] py-4 text-center">Loading threads…</p>
        ) : threads.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-4 text-center">
            No threads yet. Long-press any message to branch a thread.
          </p>
        ) : (
          <ul className="space-y-2">
            {threads.map((th) => (
              <li key={th.id}>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onSelectThread?.(th);
                  }}
                  className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 text-left active:scale-[0.99] transition cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {th.isPrivate && (
                        <Lock className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
                      )}
                      <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                        {th.title}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#71717A] mt-0.5 truncate">
                      {th.author?.fullName || 'Member'} · Auto-hide{' '}
                      {getAutoArchiveLabel(th.autoArchiveMinutes)} ·{' '}
                      {formatRelativeTime(th.lastActivityAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA] tabular-nums shrink-0">
                    {th.isArchived && (
                      <Archive className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
                    )}
                    <MessageSquare className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                    <span>{th.messageCount ?? 0}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}

export function ThreadSettingsSheet({
  open,
  onClose,
  thread,
  canModerate = false,
  isCreator = false,
  onUpdated,
  onDeleted,
}) {
  const [notifPref, setNotifPref] = useState(thread?.myNotificationPref || 'all');
  const [autoArchive, setAutoArchive] = useState(thread?.autoArchiveMinutes || 1440);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (thread) {
      setNotifPref(thread.myNotificationPref || 'all');
      setAutoArchive(thread.autoArchiveMinutes || 1440);
      setError('');
    }
  }, [thread, open]);

  if (!thread) return null;

  const handleSaveNotif = async (pref) => {
    setNotifPref(pref);
    setBusy(true);
    setError('');
    try {
      await chatApi.joinThread(thread.id, pref);
      onUpdated?.({ ...thread, myNotificationPref: pref });
    } catch (err) {
      setError(err.message || 'Could not update thread notifications.');
    } finally {
      setBusy(false);
    }
  };

  const handlePatchThread = async (patch) => {
    setBusy(true);
    setError('');
    try {
      const res = await chatApi.updateThread(thread.id, patch);
      if (res?.thread) onUpdated?.(res.thread);
    } catch (err) {
      setError(err.message || 'Could not update thread.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    setError('');
    try {
      await chatApi.deleteThread(thread.id);
      onClose?.();
      onDeleted?.(thread.id);
    } catch (err) {
      setError(err.message || 'Could not delete thread.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Thread Preferences"
      subtitle={thread.title}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA]">
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Notification preference</span>
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {THREAD_NOTIFY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={busy}
                onClick={() => handleSaveNotif(opt.id)}
                className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                  notifPref === opt.id
                    ? 'bg-[#6366F1] border-[#6366F1] text-white'
                    : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {(canModerate || isCreator) && (
          <>
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#A1A1AA] block">
                Auto-hide inactivity timer
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {AUTO_ARCHIVE_OPTIONS.map((opt) => (
                  <button
                    key={opt.minutes}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setAutoArchive(opt.minutes);
                      handlePatchThread({ autoArchiveMinutes: opt.minutes });
                    }}
                    className={`min-h-[36px] rounded-xl text-xs font-semibold border cursor-pointer ${
                      autoArchive === opt.minutes
                        ? 'bg-[#6366F1]/20 border-[#6366F1]/45 text-[#818CF8]'
                        : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08]">
              {canModerate && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => handlePatchThread({ isLocked: !thread.isLocked })}
                >
                  {thread.isLocked ? (
                    <>
                      <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unlock</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Lock</span>
                    </>
                  )}
                </Button>
              )}

              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => handlePatchThread({ isArchived: !thread.isArchived })}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{thread.isArchived ? 'Unarchive' : 'Archive'}</span>
              </Button>

              <Button
                size="sm"
                variant="danger"
                disabled={busy}
                onClick={handleDelete}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </Button>
            </div>
          </>
        )}

        {error && (
          <p className="text-xs text-[#F87171]" role="alert">
            {error}
          </p>
        )}
      </div>
    </BottomSheet>
  );
}
