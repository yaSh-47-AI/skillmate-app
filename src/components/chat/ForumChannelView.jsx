import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { PRESS_TAP, SPRING_PILL } from '../../lib/motion.js';
import {
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  LayoutList,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { Avatar } from '../ui/Avatar.jsx';
import { Button } from '../ui/Button.jsx';
import { CreateThreadSheet } from './ThreadSheets.jsx';

export function ForumChannelView({
  channel,
  serverDetail,
  onSelectThread,
}) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [sort, setSort] = useState('active');
  const [showArchived, setShowArchived] = useState(false);
  const [layout, setLayout] = useState(channel?.forumLayout || 'list');
  const [guidelinesOpen, setGuidelinesOpen] = useState(Boolean(channel?.guidelines));
  const [createOpen, setCreateOpen] = useState(false);
  const layoutToggleId = useId();

  useEffect(() => {
    setLayout(channel?.forumLayout || 'list');
    setGuidelinesOpen(Boolean(channel?.guidelines));
  }, [channel?.id, channel?.forumLayout, channel?.guidelines]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 200);
    return () => clearTimeout(t);
  }, [q]);

  const loadForumPosts = useCallback(async () => {
    if (!channel?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await chatApi.listChannelThreads(channel.id, {
        q: debouncedQ,
        tag: activeTag,
        archived: showArchived ? 'all' : 'false',
        sort,
      });
      setThreads(res.threads || []);
    } catch (err) {
      setError(err.message || 'Could not load forum posts.');
    } finally {
      setLoading(false);
    }
  }, [channel?.id, debouncedQ, activeTag, showArchived, sort]);

  useEffect(() => {
    loadForumPosts();
  }, [loadForumPosts]);

  const availableTags = useMemo(() => {
    const set = new Set();
    for (const th of threads) {
      for (const t of th.tags || []) {
        set.add(t);
      }
    }
    if (activeTag) set.add(activeTag);
    return Array.from(set);
  }, [threads, activeTag]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {/* Collapsible Posting Guidelines */}
      {channel?.guidelines && (
        <div className="rounded-2xl bg-[#121215] border border-white/[0.08] overflow-hidden">
          <button
            type="button"
            onClick={() => setGuidelinesOpen((prev) => !prev)}
            aria-expanded={guidelinesOpen}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-[#818CF8]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Posting Guidelines</span>
            </span>
            {guidelinesOpen ? (
              <ChevronDown className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
            )}
          </button>
          {guidelinesOpen && (
            <div className="px-4 pb-3.5 text-xs text-[#A1A1AA] leading-relaxed border-t border-white/[0.06] pt-2.5 whitespace-pre-wrap">
              {channel.guidelines}
            </div>
          )}
        </div>
      )}

      {/* Search + Controls Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-full bg-[#121215] border border-white/[0.08] focus-within:border-[#6366F1]/70 px-3.5 min-h-[42px]">
            <Search className="h-4 w-4 text-[#71717A] shrink-0" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search forum posts…"
              aria-label="Search forum posts"
              className="flex-1 min-w-0 bg-transparent text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label="Clear search"
                className="text-[#71717A] hover:text-[#FAFAFA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {serverDetail?.isMember && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => setCreateOpen(true)}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Post</span>
            </Button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort forum posts"
              className="rounded-full bg-[#121215] border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] cursor-pointer"
            >
              <option value="active">Recently active</option>
              <option value="newest">Newest</option>
            </select>

            <button
              type="button"
              onClick={() => setShowArchived((prev) => !prev)}
              aria-pressed={showArchived}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                showArchived
                  ? 'bg-[#6366F1]/15 border-[#6366F1]/35 text-[#818CF8]'
                  : 'bg-[#121215] border-white/[0.08] text-[#A1A1AA]'
              }`}
            >
              Archived
            </button>
          </div>

          {/* List / Gallery Toggle */}
          <div
            role="group"
            aria-label="Forum layout"
            className="inline-flex items-center rounded-full bg-[#121215] border border-white/[0.08] p-0.5"
          >
            {[
              { id: 'list', label: 'List', Icon: LayoutList },
              { id: 'gallery', label: 'Gallery', Icon: LayoutGrid },
            ].map(({ id, label, Icon }) => {
              const selected = layout === id;
              return (
                <m.button
                  key={id}
                  type="button"
                  whileTap={PRESS_TAP}
                  onClick={() => setLayout(id)}
                  aria-label={`${label} layout`}
                  aria-pressed={selected}
                  className={`relative h-7 px-2.5 rounded-full flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    selected ? 'text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {selected && (
                    <m.span
                      layoutId={`${layoutToggleId}-forum`}
                      transition={SPRING_PILL}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#6366F1]"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </m.button>
              );
            })}
          </div>
        </div>

        {/* Filterable Tag Chips */}
        {availableTags.length > 0 && (
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setActiveTag('')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                activeTag === ''
                  ? 'bg-[#6366F1] text-white'
                  : 'bg-[#121215] border border-white/[0.08] text-[#A1A1AA]'
              }`}
            >
              All tags
            </button>
            {availableTags.map((tag) => {
              const selected = activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(selected ? '' : tag)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                    selected
                      ? 'bg-[#6366F1] text-white'
                      : 'bg-[#121215] border border-white/[0.08] text-[#FAFAFA]'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-2.5 text-xs text-[#F87171]"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-[#121215] border border-white/[0.08] p-4 space-y-2.5"
            >
              <div className="h-4 w-2/3 rounded skeleton-shimmer" />
              <div className="h-3 w-1/3 rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      ) : threads.length === 0 ? (
        <div className="rounded-2xl bg-[#121215] border border-white/[0.08] p-8 text-center space-y-2.5">
          <p className="text-sm font-semibold text-[#FAFAFA]">No forum posts yet</p>
          <p className="text-xs text-[#A1A1AA]">
            Start a structured discussion or share a project for critique.
          </p>
          {serverDetail?.isMember && (
            <Button size="sm" variant="primary" onClick={() => setCreateOpen(true)}>
              Create first post
            </Button>
          )}
        </div>
      ) : (
        <div
          className={
            layout === 'gallery'
              ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
              : 'space-y-2.5'
          }
        >
          {threads.map((th) => (
            <button
              key={th.id}
              type="button"
              onClick={() => onSelectThread?.(th)}
              className="w-full text-left rounded-2xl bg-[#121215] border border-white/[0.08] border-t-white/[0.12] p-4 space-y-2.5 active:scale-[0.99] transition duration-150 cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#FAFAFA] leading-snug line-clamp-2">
                    {th.title}
                  </h3>
                  <div className="flex items-center gap-1 shrink-0">
                    {th.isPrivate && (
                      <Lock className="h-3.5 w-3.5 text-[#F59E0B]" aria-label="Private" />
                    )}
                    {th.isArchived && (
                      <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] text-[#A1A1AA]">
                        Archived
                      </span>
                    )}
                  </div>
                </div>

                {th.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {th.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#6366F1]/14 border border-[#6366F1]/25 px-2 py-0.5 text-[10px] font-semibold text-[#818CF8]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-[11px] text-[#A1A1AA]">
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar
                    name={th.author?.fullName}
                    src={th.author?.avatarUrl}
                    size="sm"
                    className="[&>div]:h-5 [&>div]:w-5 [&>div]:text-[9px] [&>img]:h-5 [&>img]:w-5"
                  />
                  <span className="truncate">{th.author?.fullName || 'Member'}</span>
                  <span className="text-[#71717A] tabular-nums shrink-0">
                    · {formatRelativeTime(th.lastActivityAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {channel?.defaultReactionEmoji && (
                    <span className="rounded-full bg-[#18181B] border border-white/[0.08] px-2 py-0.5 text-[11px]">
                      {channel.defaultReactionEmoji}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <MessageSquare className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
                    <span>{th.messageCount ?? 0}</span>
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <CreateThreadSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        channelId={channel?.id}
        serverMembers={serverDetail?.members || []}
        isForumPost
        onCreated={(res) => {
          loadForumPosts();
          if (res?.thread) onSelectThread?.(res.thread);
        }}
      />
    </div>
  );
}
