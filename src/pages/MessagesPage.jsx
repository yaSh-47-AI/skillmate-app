import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { studioApi } from '../api/studio.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { formatRelativeTime } from '../utils/formatters.js';
import { Avatar } from '../components/ui/Avatar.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { NewChatPicker } from '../components/ui/NewChatPicker.jsx';

export function MessagesPage() {
  const { user } = useAuth();
  const { socket, connected, refreshUnreadCount } = useSocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeConversationId = searchParams.get('conversation') || '';
  const peerParam = searchParams.get('peer') || '';
  const circleParam = searchParams.get('circle') || '';

  const [conversations, setConversations] = useState([]);
  const [inboxLoading, setInboxLoading] = useState(true);
  const [inboxSearch, setInboxSearch] = useState('');
  const [inboxFilter, setInboxFilter] = useState('all');

  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const [typingMap, setTypingMap] = useState({});
  const typingTimerRef = useRef(null);
  const isTypingSelfRef = useRef(false);
  const messagesEndRef = useRef(null);

  const [newChatOpen, setNewChatOpen] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const data = await studioApi.getConversations();
      setConversations(data.conversations || []);
    } catch (err) {
      setError(err.message || 'Could not load conversations.');
    } finally {
      setInboxLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!peerParam && !circleParam) return;
    let active = true;

    const resolveDeepLink = async () => {
      try {
        const res = peerParam
          ? await studioApi.openDm(peerParam)
          : await studioApi.openCircleChat(circleParam);
        if (!active || !res?.conversation) return;

        setConversations((prev) => {
          const exists = prev.some((c) => c.id === res.conversation.id);
          return exists ? prev : [res.conversation, ...prev];
        });
        setSearchParams({ conversation: res.conversation.id }, { replace: true });
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to open conversation.');
        setSearchParams({}, { replace: true });
      }
    };

    resolveDeepLink();
    return () => {
      active = false;
    };
  }, [peerParam, circleParam, setSearchParams]);

  const markRead = useCallback(
    async (convId) => {
      if (!convId) return;
      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
      );
      try {
        await studioApi.markConversationRead(convId);
        socket?.emit('conversation:read', { conversationId: convId });
        refreshUnreadCount();
      } catch {
        // Non-fatal
      }
    },
    [socket, refreshUnreadCount]
  );

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      setHasMore(false);
      return;
    }

    let active = true;
    setMessagesLoading(true);
    setError('');

    socket?.emit('conversation:join', { conversationId: activeConversationId });

    studioApi
      .getMessages(activeConversationId, { limit: 40 })
      .then((res) => {
        if (!active) return;
        setMessages(res.messages || []);
        setHasMore(Boolean(res.hasMore));
        markRead(activeConversationId);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load messages.');
      })
      .finally(() => {
        if (active) setMessagesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeConversationId, socket, markRead]);

  useEffect(() => {
    if (!activeConversationId || messagesLoading) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, activeConversationId, messagesLoading]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = ({ message }) => {
      if (!message) return;

      if (message.conversationId === activeConversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
        if (message.senderId !== user?.id) {
          markRead(activeConversationId);
        }
      }

      setConversations((prev) => {
        const idx = prev.findIndex((c) => c.id === message.conversationId);
        if (idx === -1) {
          loadConversations();
          return prev;
        }
        const target = prev[idx];
        const isCurrent = message.conversationId === activeConversationId;
        const isMine = message.senderId === user?.id;
        const updated = {
          ...target,
          lastMessage: {
            id: message.id,
            body: message.body,
            senderId: message.senderId,
            senderName: message.senderName,
            createdAt: message.createdAt,
          },
          lastActivityAt: message.createdAt,
          unreadCount:
            isCurrent || isMine ? 0 : Number(target.unreadCount || 0) + 1,
        };
        const rest = prev.filter((c) => c.id !== message.conversationId);
        return [updated, ...rest];
      });
    };

    const handleTypingUpdate = ({ conversationId, userId, fullName, isTyping }) => {
      if (!conversationId || userId === user?.id) return;
      setTypingMap((prev) => {
        const current = { ...(prev[conversationId] || {}) };
        if (isTyping) {
          current[userId] = fullName || 'Someone';
        } else {
          delete current[userId];
        }
        return { ...prev, [conversationId]: current };
      });
    };

    const handlePresenceUpdate = ({ userId, isOnline, lastSeenAt }) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.peer?.id === userId
            ? {
                ...conv,
                peer: {
                  ...conv.peer,
                  isOnline,
                  lastSeenAt: lastSeenAt || conv.peer.lastSeenAt,
                },
              }
            : conv
        )
      );
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:update', handleTypingUpdate);
    socket.on('presence:update', handlePresenceUpdate);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('typing:update', handleTypingUpdate);
      socket.off('presence:update', handlePresenceUpdate);
    };
  }, [socket, activeConversationId, user?.id, markRead, loadConversations]);

  const stopTypingNow = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingSelfRef.current && activeConversationId && socket) {
      socket.emit('typing:stop', { conversationId: activeConversationId });
      isTypingSelfRef.current = false;
    }
  }, [activeConversationId, socket]);

  useEffect(() => {
    return () => stopTypingNow();
  }, [stopTypingNow]);

  const handleDraftChange = (e) => {
    const nextVal = e.target.value;
    setDraft(nextVal);

    if (!activeConversationId || !socket) return;
    if (nextVal.trim()) {
      if (!isTypingSelfRef.current) {
        socket.emit('typing:start', { conversationId: activeConversationId });
        isTypingSelfRef.current = true;
      }
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        stopTypingNow();
      }, 2200);
    } else {
      stopTypingNow();
    }
  };

  const handleLoadOlder = async () => {
    if (!activeConversationId || messages.length === 0 || !hasMore) return;
    const oldest = messages[0].createdAt;
    try {
      const res = await studioApi.getMessages(activeConversationId, {
        before: oldest,
        limit: 40,
      });
      setMessages((prev) => [...(res.messages || []), ...prev]);
      setHasMore(Boolean(res.hasMore));
    } catch (err) {
      setError(err.message || 'Could not load older messages.');
    }
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeConversationId || sending) return;

    stopTypingNow();
    setSending(true);
    setDraft('');
    setError('');

    const sendViaRestFallback = async () => {
      const res = await studioApi.sendMessageRest(activeConversationId, body);
      if (res?.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
      }
    };

    try {
      if (socket && connected) {
        await new Promise((resolve, reject) => {
          socket.emit(
            'message:send',
            { conversationId: activeConversationId, body },
            (ack) => {
              if (ack?.ok) resolve(ack.message);
              else reject(new Error(ack?.error || 'Failed to send message'));
            }
          );
        });
      } else {
        await sendViaRestFallback();
      }
    } catch (err) {
      setDraft(body);
      setError(err.message || 'Message failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleComposerKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (event.nativeEvent?.isComposing || event.keyCode === 229) {
        return;
      }
      event.currentTarget.form?.requestSubmit();
    }
  };

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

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

  const activeTypingNames = useMemo(() => {
    const map = typingMap[activeConversationId] || {};
    return Object.values(map);
  }, [typingMap, activeConversationId]);

  const openThread = (conversationId) => {
    setSearchParams({ conversation: conversationId });
  };

  const handleSelectNewChat = (conv) => {
    setNewChatOpen(false);
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === conv.id);
      return exists ? prev : [conv, ...prev];
    });
    setSearchParams({ conversation: conv.id });
  };

  if (activeConversationId) {
    return (
      <div className="h-dvh flex flex-col bg-[#09090B] min-w-0">
        {/* Safe-area aware sticky chat header */}
        <header className="shrink-0 pt-[env(safe-area-inset-top)] bg-[#09090B]/85 backdrop-blur-xl border-b border-white/[0.08]">
          <div className="h-14 px-3 flex items-center justify-between gap-3 max-w-2xl mx-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSearchParams({})}
                aria-label="Back to messages"
                className="h-9 w-9 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-[#FAFAFA] active:scale-95 transition duration-150 cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>

              {activeConversation?.type === 'circle' ? (
                <div className="h-9 w-9 rounded-xl bg-[#18181B] border border-white/[0.09] text-[#818CF8] flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
              ) : (
                <Avatar
                  name={activeConversation?.title || 'Chat'}
                  src={activeConversation?.peer?.avatarUrl}
                  online={activeConversation?.peer?.isOnline}
                  size="sm"
                />
              )}

              <div className="min-w-0">
                <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA] truncate">
                  {activeConversation?.title || 'Loading thread…'}
                </h2>
                <p className="text-[11px] text-[#A1A1AA] truncate">
                  {activeConversation?.type === 'circle'
                    ? `${activeConversation.topic} · ${activeConversation.memberCount} members`
                    : activeConversation?.peer?.isOnline
                    ? 'Online now'
                    : activeConversation?.peer?.college || 'Direct message'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mx-4 mt-3 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-2 text-xs text-[#F87171]"
          >
            {error}
          </div>
        )}

        {/* Message List */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2.5 max-w-2xl w-full mx-auto">
          {hasMore && (
            <div className="flex justify-center pb-2">
              <button
                type="button"
                onClick={handleLoadOlder}
                className="rounded-full bg-[#121215] border border-white/[0.08] px-3.5 py-1.5 text-xs text-[#A1A1AA] active:scale-95 transition cursor-pointer"
              >
                Load earlier messages
              </button>
            </div>
          )}

          {messagesLoading ? (
            <div className="space-y-3 py-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`flex ${idx % 2 === 0 ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="h-11 w-48 rounded-2xl bg-[#121215] animate-pulse" />
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center space-y-1">
              <p className="text-sm font-medium text-[#FAFAFA]">
                Start the conversation
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Say hello or propose a time for your next skill-swap session.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.senderId === user?.id;
              const timeLabel = new Date(msg.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMine ? 'items-end' : 'items-start'
                  }`}
                >
                  {!isMine && activeConversation?.type === 'circle' && (
                    <span className="text-[11px] text-[#A1A1AA] mb-1 px-1">
                      {msg.senderName}
                    </span>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words ${
                      isMine
                        ? 'bg-[#6366F1] text-white rounded-br-sm'
                        : 'bg-[#18181B] text-[#FAFAFA] border border-white/[0.08] rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.body}</p>
                    <p
                      className={`text-[10px] mt-1 tabular-nums text-right ${
                        isMine ? 'text-white/70' : 'text-[#71717A]'
                      }`}
                    >
                      {timeLabel}
                    </p>
                  </div>
                </div>
              );
            })
          )}

          <div ref={messagesEndRef} />
        </div>

        {activeTypingNames.length > 0 && (
          <div className="px-4 pb-1.5 text-xs text-[#10B981] max-w-2xl w-full mx-auto">
            {activeTypingNames.length === 1
              ? `${activeTypingNames[0]} is typing…`
              : `${activeTypingNames.length} people are typing…`}
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="shrink-0 bg-[#09090B]/85 backdrop-blur-xl border-t border-white/[0.08] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
        >
          <label htmlFor="chat-composer" className="visually-hidden">
            Write a message
          </label>
          <div className="flex items-end gap-2 max-w-2xl mx-auto">
            <textarea
              id="chat-composer"
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={handleDraftChange}
              onKeyDown={handleComposerKeyDown}
              placeholder="Write a message…"
              className="studio-input flex-1 min-w-0 min-h-[44px] max-h-32 rounded-2xl bg-[#121215] border border-white/[0.08] focus:border-[#6366F1]/80 px-3.5 py-2.5 text-[15px] text-[#FAFAFA] placeholder:text-[#71717A] resize-none leading-snug transition-colors"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="h-11 w-11 shrink-0 rounded-full bg-[#6366F1] text-white hover:bg-[#4F46E5] active:scale-95 transition duration-150 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowUp className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">
            Messages
          </h1>
          <span
            title={connected ? 'Real-time connected' : 'Reconnecting'}
            className={`h-2 w-2 rounded-full shrink-0 ${
              connected ? 'bg-[#10B981]' : 'bg-[#71717A]'
            }`}
          />
        </div>
        <button
          type="button"
          onClick={() => setNewChatOpen(true)}
          aria-label="Start new 1-on-1 chat"
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-[#6366F1] text-white active:scale-[0.98] transition duration-150 text-xs font-semibold cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New</span>
        </button>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center gap-2 rounded-full bg-[#121215] border border-white/[0.08] focus-within:border-[#6366F1]/70 px-3 min-h-[42px] transition-colors">
          <Search className="h-3.5 w-3.5 text-[#A1A1AA] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={inboxSearch}
            onChange={(e) => setInboxSearch(e.target.value)}
            placeholder="Search chats & circles…"
            aria-label="Search conversations"
            className="flex-1 min-w-0 bg-transparent text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
          />
          {inboxSearch && (
            <button
              type="button"
              onClick={() => setInboxSearch('')}
              aria-label="Clear inbox search"
              className="text-[#A1A1AA] hover:text-[#FAFAFA] cursor-pointer"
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
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={inboxFilter === item.id}
              onClick={() => setInboxFilter(item.id)}
              className={`min-h-[32px] px-3.5 rounded-full text-xs font-medium active:scale-[0.98] transition duration-150 cursor-pointer ${
                inboxFilter === item.id
                  ? 'bg-[#6366F1] text-white font-semibold'
                  : 'bg-[#18181B] text-[#A1A1AA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {inboxLoading ? (
        <div className="space-y-2 py-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-3 rounded-xl bg-[#121215] border border-white/[0.08]"
            >
              <div className="h-10 w-10 rounded-full bg-white/[0.06] animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/2 rounded bg-white/[0.06] animate-pulse" />
                <div className="h-3 w-3/4 rounded bg-white/[0.04] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="rounded-2xl bg-[#121215] border border-white/[0.08] p-6 text-center space-y-2.5 mt-2">
          <p className="text-sm font-medium text-[#FAFAFA]">
            No conversations yet
          </p>
          <p className="text-xs text-[#A1A1AA]">
            Start a 1-on-1 chat with a peer or join a Topic Circle channel.
          </p>
          <div className="pt-1 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setNewChatOpen(true)}
              className="min-h-[36px] px-3.5 rounded-full bg-[#6366F1] text-white active:scale-[0.98] transition duration-150 text-xs font-semibold cursor-pointer"
            >
              Start a DM
            </button>
            <button
              type="button"
              onClick={() => navigate('/circles')}
              className="min-h-[36px] px-3.5 rounded-full bg-[#18181B] border border-white/[0.09] text-xs font-medium text-[#FAFAFA] active:scale-[0.98] transition duration-150 cursor-pointer"
            >
              Circles
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {filteredConversations.map((conv) => (
            <li key={conv.id}>
              <button
                type="button"
                onClick={() => openThread(conv.id)}
                className="w-full flex items-center gap-3 p-3 rounded-xl text-left bg-[#121215] border border-white/[0.08] active:scale-[0.99] transition duration-150 cursor-pointer"
              >
                {conv.type === 'circle' ? (
                  <div className="h-10 w-10 rounded-xl bg-[#18181B] border border-white/[0.09] text-[#818CF8] flex items-center justify-center shrink-0">
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </div>
                ) : (
                  <Avatar
                    name={conv.title}
                    src={conv.peer?.avatarUrl}
                    online={conv.peer?.isOnline}
                    size="md"
                  />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#FAFAFA] truncate">
                      {conv.title}
                    </p>
                    <span className="text-[11px] text-[#71717A] tabular-nums shrink-0">
                      {formatRelativeTime(conv.lastActivityAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {conv.lastMessage
                        ? conv.type === 'circle'
                          ? `${conv.lastMessage.senderName.split(' ')[0]}: ${conv.lastMessage.body}`
                          : conv.lastMessage.body
                        : conv.type === 'circle'
                        ? `${conv.topic} circle`
                        : 'Say hello to start swapping'}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[#10B981] text-[#09090B] text-[10px] font-bold tabular-nums shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <BottomSheet
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="New 1-on-1 Chat"
        subtitle="Select a peer to start messaging"
      >
        <NewChatPicker onSelectConversation={handleSelectNewChat} />
      </BottomSheet>
    </div>
  );
}
