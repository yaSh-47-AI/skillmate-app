import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { ExternalLink, FileText, Hash, Search, User, X } from 'lucide-react';
import { PRESS_TAP, SPRING_PILL } from '../../lib/motion.js';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { Avatar } from '../ui/Avatar.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';

export function SearchSheet({
  open,
  onClose,
  scope = 'channel', // 'server' | 'channel' | 'thread' | 'conversation'
  serverId = null,
  channelId = null,
  threadId = null,
  conversationId = null,
  serverMembers = [],
  serverChannels = [],
  onJumpToMessage,
}) {
  const [activeScope, setActiveScope] = useState(scope);
  const [queryText, setQueryText] = useState('');
  const [hasFile, setHasFile] = useState(false);
  const [senderId, setSenderId] = useState('');
  const [filterChannelId, setFilterChannelId] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const scopeLayoutId = useId();

  useEffect(() => {
    if (open) setActiveScope(scope);
  }, [open, scope]);

  const availableScopes = useMemo(() => {
    if (conversationId && !serverId && !channelId) return [];
    const list = [];
    if (threadId) list.push({ id: 'thread', label: 'This Thread' });
    if (channelId) list.push({ id: 'channel', label: 'This Channel' });
    if (serverId) list.push({ id: 'server', label: 'Entire Server' });
    return list;
  }, [threadId, channelId, serverId, conversationId]);

  const runSearch = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    setSearched(true);

    // Parse optional inline syntax: from:username, has:file, in:channelName
    let cleanQ = queryText;
    let resolvedSender = senderId;
    let resolvedHasFile = hasFile;
    let resolvedChannel = filterChannelId;

    const fromMatch = cleanQ.match(/(?:^|\s)from:([^\s]+)/i);
    if (fromMatch) {
      const handle = fromMatch[1].replace(/^@/, '').toLowerCase();
      const foundMember = serverMembers.find(
        (m) =>
          m.username?.toLowerCase() === handle ||
          m.fullName?.toLowerCase().includes(handle)
      );
      if (foundMember) resolvedSender = foundMember.userId;
      cleanQ = cleanQ.replace(fromMatch[0], ' ').trim();
    }

    if (/(?:^|\s)has:file\b/i.test(cleanQ)) {
      resolvedHasFile = true;
      cleanQ = cleanQ.replace(/(?:^|\s)has:file\b/gi, ' ').trim();
    }

    const inMatch = cleanQ.match(/(?:^|\s)in:([^\s]+)/i);
    if (inMatch && activeScope === 'server') {
      const chName = inMatch[1].replace(/^#/, '').toLowerCase();
      const foundCh = serverChannels.find((c) => c.name?.toLowerCase() === chName);
      if (foundCh) resolvedChannel = foundCh.id;
      cleanQ = cleanQ.replace(inMatch[0], ' ').trim();
    }

    try {
      const params = {
        q: cleanQ,
        senderId: resolvedSender || undefined,
        hasFile: resolvedHasFile,
        channelId: activeScope === 'server' ? resolvedChannel || undefined : undefined,
        limit: 40,
      };
      const res =
        activeScope === 'server' && serverId
          ? await chatApi.searchServer(serverId, params)
          : activeScope === 'thread' && threadId
          ? await chatApi.searchThread(threadId, params)
          : activeScope === 'conversation' && conversationId
          ? await chatApi.searchConversation(conversationId, params)
          : channelId
          ? await chatApi.searchChannel(channelId, params)
          : { results: [] };

      setResults(res.results || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [
    open,
    queryText,
    senderId,
    hasFile,
    filterChannelId,
    activeScope,
    serverId,
    channelId,
    threadId,
    conversationId,
    serverMembers,
    serverChannels,
  ]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(runSearch, 240);
    return () => clearTimeout(timer);
  }, [open, runSearch]);

  const scopeTitle =
    activeScope === 'server'
      ? 'Search Entire Server'
      : activeScope === 'thread'
      ? 'Search Thread'
      : activeScope === 'conversation'
      ? 'Search Chat'
      : 'Search Channel';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={scopeTitle}
      subtitle="Supports from:username, has:file, and in:channel filters"
    >
      <div className="space-y-3">
        {availableScopes.length > 1 && (
          <div
            role="tablist"
            aria-label="Search scope"
            className="inline-flex items-center rounded-full bg-[#09090B] border border-white/[0.08] p-1"
          >
            {availableScopes.map((item) => {
              const selected = activeScope === item.id;
              return (
                <m.button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  whileTap={PRESS_TAP}
                  onClick={() => setActiveScope(item.id)}
                  className={`relative px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                    selected ? 'text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  {selected && (
                    <m.span
                      layoutId={`${scopeLayoutId}-scope`}
                      transition={SPRING_PILL}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#6366F1]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </m.button>
              );
            })}
          </div>
        )}
        <div className="flex items-center gap-2 rounded-full bg-[#09090B] border border-white/[0.08] focus-within:border-[#6366F1]/70 px-3.5 min-h-[44px]">
          <Search className="h-4 w-4 text-[#818CF8] shrink-0" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search messages… (e.g. react has:file)"
            aria-label="Search messages"
            className="flex-1 min-w-0 bg-transparent text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => setQueryText('')}
              aria-label="Clear search"
              className="text-[#71717A] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHasFile((prev) => !prev)}
            aria-pressed={hasFile}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold border cursor-pointer ${
              hasFile
                ? 'bg-[#6366F1] border-[#6366F1] text-white'
                : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
            }`}
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            <span>has:file</span>
          </button>

          {serverMembers.length > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-[#09090B] border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
              <User className="h-3 w-3 text-[#818CF8]" aria-hidden="true" />
              <span>from:</span>
              <select
                value={senderId}
                onChange={(e) => setSenderId(e.target.value)}
                aria-label="Filter by sender"
                className="bg-transparent text-[#FAFAFA] focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#121215]">
                  Anyone
                </option>
                {serverMembers.map((m) => (
                  <option key={m.userId} value={m.userId} className="bg-[#121215]">
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeScope === 'server' && serverChannels.length > 0 && (
            <div className="inline-flex items-center gap-1 rounded-full bg-[#09090B] border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#A1A1AA]">
              <Hash className="h-3 w-3 text-[#818CF8]" aria-hidden="true" />
              <span>in:</span>
              <select
                value={filterChannelId}
                onChange={(e) => setFilterChannelId(e.target.value)}
                aria-label="Filter by channel"
                className="bg-transparent text-[#FAFAFA] focus:outline-none cursor-pointer"
              >
                <option value="" className="bg-[#121215]">
                  All channels
                </option>
                {serverChannels.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#121215]">
                    #{c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Results */}
        {loading ? (
          <p className="text-xs text-[#A1A1AA] py-6 text-center">Searching…</p>
        ) : searched && results.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-6 text-center">
            No matching messages found.
          </p>
        ) : (
          <ul className="space-y-2">
            {results.map((msg) => (
              <li key={msg.id}>
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onJumpToMessage?.(msg);
                  }}
                  className="w-full text-left rounded-xl bg-[#09090B] border border-white/[0.08] hover:border-[#6366F1]/50 p-3 space-y-1.5 active:scale-[0.99] transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={msg.senderName} src={msg.senderAvatar} size="sm" />
                      <span className="text-xs font-semibold text-[#FAFAFA] truncate">
                        {msg.senderName}
                      </span>
                      <span className="text-[10px] text-[#71717A] tabular-nums">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#818CF8] shrink-0">
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span>Jump</span>
                    </span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] line-clamp-2">
                    {msg.content ||
                      msg.body ||
                      (msg.attachments?.length
                        ? `[${msg.attachments.length} attachment(s)]`
                        : 'Message')}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}
