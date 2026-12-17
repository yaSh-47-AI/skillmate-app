import { useMemo, useState, useId } from 'react';
import { m } from 'framer-motion';
import { PRESS_TAP, SPRING_PILL } from '../../lib/motion.js';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Compass,
  Hash,
  LogOut,
  Megaphone,
  MessageSquare,
  MessageSquareText,
  Plus,
  Radio,
  Search,
  Settings,
  SlidersHorizontal,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';
import { resolveMediaUrl } from '../../config/env.js';
import { CHANNEL_CATEGORIES, hasChannelPerm } from '../../utils/chatHelpers.js';

export function ChannelTypeIcon({ type, className = 'h-4 w-4' }) {
  switch (type) {
    case 'announcement':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'forum':
      return <MessageSquareText className={className} aria-hidden="true" />;
    case 'voice':
      return <Volume2 className={className} aria-hidden="true" />;
    case 'stage':
      return <Radio className={className} aria-hidden="true" />;
    default:
      return <Hash className={className} aria-hidden="true" />;
  }
}

function getServerInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ServerChannelDrawer({
  mode = 'dms', // 'dms' | 'server' | 'discover'
  servers = [],
  activeServerId,
  serverDetail,
  serverLoading,
  activeChannelId,
  conversations = [],
  inboxLoading,
  activeConversationId,
  unreadChannelIds = {},
  voiceCounts = {},
  connectedVoiceChannelId,
  connected,
  onSelectDmsMode,
  onSelectDiscoverMode,
  onSelectServer,
  onSelectChannel,
  onSelectConversation,
  onOpenCreateServer,
  onOpenCreateChannel,
  onOpenServerSettings,
  onOpenServerSearch,
  onOpenNewDm,
  onOpenBookmarks,
  onOpenChatSettings,
  onJoinServer,
  onLeaveServer,
  onNavigateCircles,
  onCloseDrawer,
  showCloseButton = false,
}) {
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState('all');
  const [collapsedCats, setCollapsedCats] = useState({});
  const filterLayoutId = useId();

  const filteredConversations = useMemo(() => {
    const q = inboxSearch.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (inboxFilter === 'dm' && conv.type !== 'dm') return false;
      if (inboxFilter === 'circle' && conv.type !== 'circle') return false;
      if (!q) return true;
      const hay = `${conv.title} ${conv.topic || ''} ${
        conv.lastMessage?.body || ''
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [conversations, inboxSearch, inboxFilter]);

  const totalDmUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + Number(c.unreadCount || 0), 0),
    [conversations]
  );

  const groupedChannels = useMemo(() => {
    const list = serverDetail?.channels || [];
    return CHANNEL_CATEGORIES.map((cat) => ({
      ...cat,
      channels: list.filter((ch) => cat.types.includes(ch.type)),
    })).filter((cat) => cat.channels.length > 0);
  }, [serverDetail?.channels]);

  const canManageChannels = hasChannelPerm(serverDetail, 'manage_channels');
  const canOpenSettings =
    serverDetail?.isOwner ||
    hasChannelPerm(serverDetail, 'manage_channels') ||
    hasChannelPerm(serverDetail, 'manage_messages');

  const toggleCategory = (key) => {
    setCollapsedCats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex h-full w-full bg-[#09090B] text-[#FAFAFA] min-w-0 overflow-hidden">
      {/* Left Server Switcher Rail */}
      <aside
        aria-label="Communities and DMs"
        className="w-[68px] shrink-0 bg-[#09090B] border-r border-white/[0.08] flex flex-col items-center py-3 gap-2.5 overflow-y-auto no-scrollbar"
      >
        {/* DMs & Circles Pill */}
        <button
          type="button"
          onClick={onSelectDmsMode}
          aria-label="Direct Messages and Circles"
          className={`relative h-12 w-12 rounded-2xl flex items-center justify-center transition duration-150 active:scale-95 cursor-pointer ${
            mode === 'dms'
              ? 'bg-[#6366F1] text-white rounded-xl'
              : 'bg-[#121215] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA]'
          }`}
        >
          {mode === 'dms' && (
            <span
              className="absolute -left-[10px] h-7 w-1 rounded-r-full bg-[#FAFAFA]"
              aria-hidden="true"
            />
          )}
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
          {totalDmUnread > 0 && (
            <span className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#10B981] text-[#09090B] text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-[#09090B]">
              {totalDmUnread > 99 ? '99+' : totalDmUnread}
            </span>
          )}
        </button>

        <div className="w-7 h-px bg-white/[0.08]" aria-hidden="true" />

        {/* Server Icons */}
        {servers.map((srv) => {
          const isSelected = mode === 'server' && activeServerId === srv.id;
          const iconSrc = resolveMediaUrl(srv.iconUrl);
          return (
            <button
              key={srv.id}
              type="button"
              onClick={() => onSelectServer(srv.id)}
              aria-label={srv.name}
              title={srv.name}
              className={`relative h-12 w-12 flex items-center justify-center font-semibold text-sm transition duration-150 active:scale-95 cursor-pointer ${
                isSelected
                  ? 'rounded-xl bg-[#6366F1] text-white'
                  : 'rounded-full bg-[#121215] border border-white/[0.08] text-[#FAFAFA] hover:rounded-2xl'
              }`}
            >
              {isSelected && (
                <span
                  className="absolute -left-[10px] h-7 w-1 rounded-r-full bg-[#FAFAFA]"
                  aria-hidden="true"
                />
              )}
              {iconSrc ? (
                <img
                  src={iconSrc}
                  alt={srv.name}
                  className="h-full w-full object-cover rounded-[inherit]"
                />
              ) : (
                <span>{getServerInitials(srv.name)}</span>
              )}
            </button>
          );
        })}

        {/* Create Server */}
        <button
          type="button"
          onClick={onOpenCreateServer}
          aria-label="Create a Server"
          title="Create a Server"
          className="h-12 w-12 rounded-full bg-[#121215] border border-dashed border-white/[0.16] text-[#10B981] hover:bg-[#10B981]/15 hover:border-[#10B981]/50 flex items-center justify-center active:scale-95 transition duration-150 cursor-pointer"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Discover Communities */}
        <button
          type="button"
          onClick={onSelectDiscoverMode}
          aria-label="Discover Communities"
          title="Discover Communities"
          className={`relative h-12 w-12 rounded-full flex items-center justify-center active:scale-95 transition duration-150 cursor-pointer ${
            mode === 'discover'
              ? 'bg-[#10B981] text-[#09090B] rounded-xl'
              : 'bg-[#121215] border border-white/[0.08] text-[#10B981] hover:bg-[#10B981]/15'
          }`}
        >
          {mode === 'discover' && (
            <span
              className="absolute -left-[10px] h-7 w-1 rounded-r-full bg-[#FAFAFA]"
              aria-hidden="true"
            />
          )}
          <Compass className="h-5 w-5" aria-hidden="true" />
        </button>
      </aside>

      {/* Right Channel / DM Panel */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#121215]/70">
        {mode === 'dms' ? (
          <>
            <div className="px-3.5 pt-3 pb-2.5 border-b border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-base font-semibold tracking-tight text-[#FAFAFA] truncate">
                    Direct Messages
                  </h2>
                  <span
                    title={connected ? 'Real-time connected' : 'Reconnecting'}
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      connected ? 'bg-[#10B981]' : 'bg-[#71717A]'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenBookmarks}
                    aria-label="Saved and Reminders"
                    title="Saved & Reminders"
                    className="h-8 w-8 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenChatSettings}
                    aria-label="Chat settings"
                    title="Chat settings"
                    className="h-8 w-8 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNewDm}
                    aria-label="Start new direct message"
                    className="h-8 px-2.5 rounded-full bg-[#6366F1] text-white text-xs font-semibold inline-flex items-center gap-1 active:scale-95 transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>DM</span>
                  </button>
                  {showCloseButton && (
                    <button
                      type="button"
                      onClick={onCloseDrawer}
                      aria-label="Close drawer"
                      className="h-8 w-8 rounded-full text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-full bg-[#09090B] border border-white/[0.08] focus-within:border-[#6366F1]/70 px-3 min-h-[38px] transition-colors">
                <Search className="h-3.5 w-3.5 text-[#71717A] shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="Find a DM or circle…"
                  aria-label="Search conversations"
                  className="flex-1 min-w-0 bg-transparent text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
                />
                {inboxSearch && (
                  <button
                    type="button"
                    onClick={() => setInboxSearch('')}
                    aria-label="Clear search"
                    className="text-[#71717A] hover:text-[#FAFAFA] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'dm', label: 'DMs' },
                  { id: 'circle', label: 'Circles' },
                ].map((item) => {
                  const selected = inboxFilter === item.id;
                  return (
                    <m.button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      whileTap={PRESS_TAP}
                      onClick={() => setInboxFilter(item.id)}
                      className={`relative min-h-[28px] px-3 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                        selected ? 'text-white' : 'bg-[#18181B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {selected && (
                        <m.span
                          layoutId={`${filterLayoutId}-inbox`}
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
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {inboxLoading ? (
                <div className="space-y-2 p-1">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#18181B]/60"
                    >
                      <div className="h-9 w-9 rounded-full skeleton-shimmer shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                        <div className="h-2.5 w-3/4 rounded skeleton-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-5 text-center space-y-2.5">
                  <p className="text-xs font-medium text-[#FAFAFA]">
                    No conversations yet
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">
                    Start a DM or join a Topic Circle or Community Server.
                  </p>
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onOpenNewDm}
                      className="px-3 py-1.5 rounded-full bg-[#6366F1] text-white text-xs font-semibold active:scale-95 transition cursor-pointer"
                    >
                      New DM
                    </button>
                    <button
                      type="button"
                      onClick={onNavigateCircles}
                      className="px-3 py-1.5 rounded-full bg-[#18181B] border border-white/[0.08] text-xs font-medium text-[#FAFAFA] active:scale-95 transition cursor-pointer"
                    >
                      Circles
                    </button>
                  </div>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isActive = conv.id === activeConversationId;
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl text-left active:scale-[0.99] transition duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-[#6366F1]/18 border border-[#6366F1]/35'
                          : 'hover:bg-white/[0.04] border border-transparent'
                      }`}
                    >
                      {conv.type === 'circle' ? (
                        <div className="h-9 w-9 rounded-xl bg-[#18181B] border border-white/[0.09] text-[#818CF8] flex items-center justify-center shrink-0">
                          <Users className="h-4 w-4" aria-hidden="true" />
                        </div>
                      ) : (
                        <Avatar
                          name={conv.title}
                          src={conv.peer?.avatarUrl}
                          online={conv.peer?.isOnline}
                          size="sm"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                            {conv.title}
                          </p>
                          <span className="text-[10px] text-[#71717A] tabular-nums shrink-0">
                            {formatRelativeTime(conv.lastActivityAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1.5 mt-0.5">
                          <p className="text-[11px] text-[#A1A1AA] truncate">
                            {conv.lastMessage
                              ? conv.type === 'circle'
                                ? `${conv.lastMessage.senderName.split(' ')[0]}: ${conv.lastMessage.body}`
                                : conv.lastMessage.body
                              : conv.type === 'circle'
                              ? `${conv.topic} circle`
                              : 'Say hello to start swapping'}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-[#10B981] text-[#09090B] text-[10px] font-bold tabular-nums shrink-0">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </>
        ) : mode === 'discover' ? (
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">
                Discover Hub
              </h2>
              {showCloseButton && (
                <button
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close drawer"
                  className="h-8 w-8 rounded-full text-[#A1A1AA] flex items-center justify-center cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Browse public student communities, inspect live channel previews, and join servers that match your learning goals.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenBookmarks}
                className="flex-1 min-h-[36px] rounded-xl bg-[#18181B] border border-white/[0.08] text-xs font-medium text-[#FAFAFA] flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                <span>Saved</span>
              </button>
              <button
                type="button"
                onClick={onOpenCreateServer}
                className="flex-1 min-h-[36px] rounded-xl bg-[#6366F1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Server</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Server Header */}
            <div className="px-3.5 pt-3 pb-2.5 border-b border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA] truncate">
                    {serverDetail?.server?.name || 'Loading server…'}
                  </h2>
                  {serverDetail?.server && (
                    <p className="text-[11px] text-[#71717A] truncate tabular-nums">
                      {serverDetail.members?.length ?? serverDetail.server.memberCount ?? 1}{' '}
                      members
                      {serverDetail.server.isDiscoverable ? ' · Public' : ''}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {serverDetail?.isMember && (
                    <button
                      type="button"
                      onClick={onOpenServerSearch}
                      aria-label="Search server messages"
                      title="Search server (Ctrl+Shift+F)"
                      className="h-8 w-8 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenBookmarks}
                    aria-label="Saved and Reminders"
                    title="Saved & Reminders"
                    className="h-8 w-8 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {canOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenServerSettings}
                      aria-label="Server Settings and AutoMod"
                      title="Server Settings & AutoMod"
                      className="h-8 w-8 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {showCloseButton && (
                    <button
                      type="button"
                      onClick={onCloseDrawer}
                      aria-label="Close drawer"
                      className="h-8 w-8 rounded-full text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {serverDetail && !serverDetail.isMember && (
                <button
                  type="button"
                  onClick={() => onJoinServer(serverDetail.server.id)}
                  className="w-full min-h-[34px] rounded-full bg-[#6366F1] text-white text-xs font-semibold active:scale-[0.98] transition cursor-pointer"
                >
                  Join {serverDetail.server.name}
                </button>
              )}

              {canManageChannels && (
                <button
                  type="button"
                  onClick={onOpenCreateChannel}
                  className="w-full min-h-[34px] rounded-xl bg-[#18181B] border border-white/[0.08] text-xs font-medium text-[#FAFAFA] flex items-center justify-center gap-1.5 active:scale-[0.98] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                  <span>Create Channel</span>
                </button>
              )}
            </div>

            {/* Channel Categories */}
            <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
              {serverLoading ? (
                <div className="space-y-2 p-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-8 rounded-lg skeleton-shimmer"
                    />
                  ))}
                </div>
              ) : groupedChannels.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs text-[#A1A1AA]">No channels available.</p>
                </div>
              ) : (
                groupedChannels.map((cat) => {
                  const isCollapsed = Boolean(collapsedCats[cat.key]);
                  return (
                    <div key={cat.key} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => toggleCategory(cat.key)}
                        aria-expanded={!isCollapsed}
                        className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#A1A1AA] cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          {isCollapsed ? (
                            <ChevronRight className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{cat.label}</span>
                        </span>
                        <span className="tabular-nums text-[10px]">
                          {cat.channels.length}
                        </span>
                      </button>

                      {!isCollapsed && (
                        <ul className="space-y-0.5">
                          {cat.channels.map((ch) => {
                            const isSelected = ch.id === activeChannelId;
                            const hasUnread = Boolean(unreadChannelIds[ch.id]);
                            const vCount =
                              voiceCounts[ch.id] ??
                              (connectedVoiceChannelId === ch.id ? 1 : 0);

                            return (
                              <li key={ch.id}>
                                <button
                                  type="button"
                                  onClick={() => onSelectChannel(ch)}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs active:scale-[0.98] transition duration-150 cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#6366F1]/20 text-[#FAFAFA] font-semibold border border-[#6366F1]/35'
                                      : hasUnread
                                      ? 'text-[#FAFAFA] font-semibold hover:bg-white/[0.05] border border-transparent'
                                      : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.04] border border-transparent'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <ChannelTypeIcon
                                      type={ch.type}
                                      className={`h-4 w-4 shrink-0 ${
                                        isSelected
                                          ? 'text-[#818CF8]'
                                          : ch.type === 'voice' || ch.type === 'stage'
                                          ? 'text-[#10B981]'
                                          : 'text-[#71717A]'
                                      }`}
                                    />
                                    <span className="truncate">{ch.name}</span>
                                  </span>

                                  <span className="flex items-center gap-1.5 shrink-0">
                                    {vCount > 0 && (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#10B981] tabular-nums">
                                        {vCount}
                                      </span>
                                    )}
                                    {hasUnread && !isSelected && (
                                      <span
                                        className="h-2 w-2 rounded-full bg-[#6366F1]"
                                        aria-label="Unread messages"
                                      />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Leave / Chat Settings */}
            <div className="px-3 py-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onOpenChatSettings}
                className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Chat Settings</span>
              </button>
              {serverDetail?.isMember && !serverDetail?.isOwner && (
                <button
                  type="button"
                  onClick={() => onLeaveServer(serverDetail.server.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#F87171] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Leave</span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
