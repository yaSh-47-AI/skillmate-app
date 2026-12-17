import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, m, useIsPresent } from 'framer-motion';
import {
  DRAWER_TRANSITION,
  TOAST_DROP_TRANSITION,
  TRANSITION_BACKDROP,
  TRANSITION_VIEW,
} from '../lib/motion.js';
import { useOverlayBackDismiss } from '../lib/overlayStack.js';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  Lock,
  Menu,
  MessageSquare,
  Phone,
  PhoneOff,
  Pin,
  Radio,
  Search,
  Sparkles,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import { studioApi } from '../api/studio.js';
import { chatApi } from '../api/chat.js';
import { useAuth } from '../context/AuthContext.jsx';
import { speakTtsMessage, useSocket } from '../context/SocketContext.jsx';
import { useCall } from '../context/CallContext.jsx';
import { canPostInChannel, hasChannelPerm } from '../utils/chatHelpers.js';
import { Avatar } from '../components/ui/Avatar.jsx';
import { BottomSheet } from '../components/ui/BottomSheet.jsx';
import { NewChatPicker } from '../components/ui/NewChatPicker.jsx';
import { ImageLightbox } from '../components/feed/ImageLightbox.jsx';
import {
  ChannelTypeIcon,
  ServerChannelDrawer,
} from '../components/chat/ServerChannelDrawer.jsx';
import { CreateServerModal } from '../components/chat/CreateServerModal.jsx';
import { CreateChannelModal } from '../components/chat/CreateChannelModal.jsx';
import { FollowAnnouncementSheet } from '../components/chat/FollowAnnouncementSheet.jsx';
import { VoiceStageView } from '../components/chat/VoiceStageView.jsx';
import { ForumChannelView } from '../components/chat/ForumChannelView.jsx';
import {
  CreateThreadSheet,
  ThreadListSheet,
  ThreadSettingsSheet,
} from '../components/chat/ThreadSheets.jsx';
import { MessageBubble } from '../components/chat/MessageBubble.jsx';
import { MessageActionsSheet } from '../components/chat/MessageActionsSheet.jsx';
import { RichComposer } from '../components/chat/RichComposer.jsx';
import {
  EmojiReactionSheet,
  ReactionBreakdownSheet,
} from '../components/chat/ReactionSheets.jsx';
import {
  SavedRemindersSheet,
  SetReminderSheet,
} from '../components/chat/BookmarkReminderSheets.jsx';
import { StickerPickerSheet } from '../components/chat/StickerControls.jsx';
import { PollModal } from '../components/chat/PollModal.jsx';
import { PinsSheet } from '../components/chat/PinsSheet.jsx';
import { ChatSettingsSheet } from '../components/chat/ChatSettingsSheet.jsx';
import { ServerSettingsSheet } from '../components/chat/ServerSettingsSheet.jsx';
import { SearchSheet } from '../components/chat/SearchSheet.jsx';
import { ChannelSummaryModal } from '../components/chat/ChannelSummaryModal.jsx';
import { DiscoverCommunitiesView } from '../components/chat/DiscoverCommunitiesView.jsx';

export function MessagesPage() {
  const { user } = useAuth();
  const { socket, connected, refreshUnreadCount, chatPrefs } = useSocket();
  const { startCall, callState } = useCall();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeConversationId = searchParams.get('conversation') || '';
  const peerParam = searchParams.get('peer') || '';
  const circleParam = searchParams.get('circle') || '';
  const activeServerParam = searchParams.get('server') || '';
  const activeChannelId = searchParams.get('channel') || '';
  const activeThreadId = searchParams.get('thread') || '';
  const jumpParam = searchParams.get('jump') || '';
  const discoverView = searchParams.get('view') === 'discover';

  const hasActiveRoom = Boolean(
    activeConversationId || activeChannelId || activeThreadId
  );

  // Drawer & Mode state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [railMode, setRailMode] = useState(() =>
    discoverView ? 'discover' : activeServerParam || activeChannelId ? 'server' : 'dms'
  );
  const swipeStartRef = useRef(null);

  // DM & Circle Conversations
  const [conversations, setConversations] = useState([]);
  const [inboxLoading, setInboxLoading] = useState(true);
  const [newChatOpen, setNewChatOpen] = useState(false);

  // Servers & Channels
  const [servers, setServers] = useState([]);
  const [activeServerId, setActiveServerId] = useState(activeServerParam);
  const [serverDetail, setServerDetail] = useState(null);
  const [serverLoading, setServerLoading] = useState(false);
  const [unreadChannelIds, setUnreadChannelIds] = useState({});

  // Stickers
  const [stickers, setStickers] = useState([]);
  const [stickerPickerOpen, setStickerPickerOpen] = useState(false);

  // Threads
  const [activeThread, setActiveThread] = useState(null);
  const [createThreadOpen, setCreateThreadOpen] = useState(false);
  const [threadParentMsg, setThreadParentMsg] = useState(null);
  const [threadListOpen, setThreadListOpen] = useState(false);
  const [threadSettingsOpen, setThreadSettingsOpen] = useState(false);

  // Modals & Sheets (Phase 1 + Phase 2)
  const [createServerOpen, setCreateServerOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [followSheetOpen, setFollowSheetOpen] = useState(false);
  const [pinsOpen, setPinsOpen] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);
  const [serverSettingsOpen, setServerSettingsOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [searchState, setSearchState] = useState({ open: false, scope: 'channel' });
  const [lightboxImage, setLightboxImage] = useState(null);

  // Per-Message interactive sheets
  const [actionsState, setActionsState] = useState({ message: null, onStartEdit: null });
  const [reactionPickerState, setReactionPickerState] = useState({
    open: false,
    message: null,
    initialSuper: false,
  });
  const [reactionBreakdownState, setReactionBreakdownState] = useState({
    open: false,
    message: null,
    bucketKey: '',
  });
  const [reminderTargetMsg, setReminderTargetMsg] = useState(null);

  // Voice / Stage live state
  const [voiceParticipantsByChannel, setVoiceParticipantsByChannel] = useState({});
  const [connectedVoiceChannelId, setConnectedVoiceChannelId] = useState('');
  const [unreadVoiceChat, setUnreadVoiceChat] = useState({});

  // Active Room Messages
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [highlightedMsgId, setHighlightedMsgId] = useState(jumpParam);

  // Typing indicators
  const [typingUsers, setTypingUsers] = useState({});
  const typingTimerRef = useRef(null);
  const isTypingSelfRef = useRef(false);
  const messagesEndRef = useRef(null);
  const liveMessageIdsRef = useRef(new Set());

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 3000);
    return () => clearTimeout(t);
  }, [toastMsg]);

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

  const loadServers = useCallback(async () => {
    try {
      const data = await chatApi.listServers();
      setServers(data.servers || []);
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    loadConversations();
    loadServers();
  }, [loadConversations, loadServers]);

  const loadServerDetail = useCallback(
    async (srvId) => {
      if (!srvId) {
        setServerDetail(null);
        return;
      }
      setServerLoading(true);
      try {
        const detail = await chatApi.getServer(srvId);
        setServerDetail(detail);
        socket?.emit('server:join', { serverId: srvId });
      } catch (err) {
        setError(err.message || 'Could not load server.');
      } finally {
        setServerLoading(false);
      }
    },
    [socket]
  );

  useEffect(() => {
    if (activeServerId) {
      loadServerDetail(activeServerId);
    }
  }, [activeServerId, loadServerDetail]);

  // Load Stickers (global + active server)
  useEffect(() => {
    chatApi
      .listStickers({ serverId: activeServerId || null })
      .then((res) => setStickers(res.stickers || []))
      .catch(() => {});
  }, [activeServerId]);

  useEffect(() => {
    if (activeServerParam && activeServerParam !== activeServerId) {
      setActiveServerId(activeServerParam);
      setRailMode('server');
    }
  }, [activeServerParam, activeServerId]);

  // Keyboard shortcuts: Ctrl/Cmd+F for room search, Ctrl/Cmd+Shift+F for server search
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = String(e.key || '').toLowerCase();
      if (key !== 'f') return;

      if (e.shiftKey) {
        if (!activeServerId) return;
        e.preventDefault();
        setSearchState({ open: true, scope: 'server' });
        return;
      }

      const roomScope = activeThreadId
        ? 'thread'
        : activeChannelId
        ? 'channel'
        : activeConversationId
        ? 'conversation'
        : activeServerId
        ? 'server'
        : null;
      if (!roomScope) return;
      e.preventDefault();
      setSearchState({ open: true, scope: roomScope });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeServerId, activeChannelId, activeThreadId, activeConversationId]);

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
        setRailMode('dms');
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

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const activeChannel = useMemo(() => {
    const list = serverDetail?.channels || [];
    if (activeChannelId) return list.find((c) => c.id === activeChannelId) || null;
    if (activeThread?.channelId) {
      return list.find((c) => c.id === activeThread.channelId) || null;
    }
    return null;
  }, [serverDetail?.channels, activeChannelId, activeThread?.channelId]);

  const markConversationRead = useCallback(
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

  // Load room messages
  useEffect(() => {
    liveMessageIdsRef.current.clear();
    if (!hasActiveRoom) {
      setMessages([]);
      setHasMore(false);
      setActiveThread(null);
      return;
    }

    let active = true;
    setMessagesLoading(true);
    setError('');
    setTypingUsers({});

    const loadRoom = async () => {
      try {
        if (activeThreadId) {
          socket?.emit('thread:join', { threadId: activeThreadId });
          const res = await chatApi.getThread(activeThreadId, { limit: 50 });
          if (!active) return;
          setActiveThread(res.thread || null);
          setMessages(res.messages || []);
          setHasMore(Boolean(res.hasMore));
        } else if (activeChannelId) {
          setActiveThread(null);
          setUnreadChannelIds((prev) => ({ ...prev, [activeChannelId]: false }));
          socket?.emit('channel:join', { channelId: activeChannelId }, (ack) => {
            if (ack?.ok && Array.isArray(ack.voiceParticipants)) {
              setVoiceParticipantsByChannel((prev) => ({
                ...prev,
                [activeChannelId]: ack.voiceParticipants,
              }));
            }
          });
          const [msgRes, voiceRes] = await Promise.all([
            chatApi.getChannelMessages(activeChannelId, { limit: 50 }),
            chatApi.getChannelVoiceState(activeChannelId).catch(() => null),
          ]);
          if (!active) return;
          setMessages(msgRes.messages || []);
          setHasMore(Boolean(msgRes.hasMore));
          if (voiceRes?.participants) {
            setVoiceParticipantsByChannel((prev) => ({
              ...prev,
              [activeChannelId]: voiceRes.participants,
            }));
          }
        } else if (activeConversationId) {
          setActiveThread(null);
          socket?.emit('conversation:join', { conversationId: activeConversationId });
          const [legacyRes, hydratedRes] = await Promise.all([
            studioApi.getMessages(activeConversationId, { limit: 40 }),
            chatApi
              .searchConversation(activeConversationId, { limit: 80 })
              .catch(() => null),
          ]);
          if (!active) return;
          const hydratedMap = new Map(
            (hydratedRes?.results || []).map((m) => [m.id, m])
          );
          const merged = (legacyRes.messages || []).map((m) =>
            hydratedMap.get(m.id) ? { ...m, ...hydratedMap.get(m.id) } : m
          );
          setMessages(merged);
          setHasMore(Boolean(legacyRes.hasMore));
          markConversationRead(activeConversationId);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load messages.');
      } finally {
        if (active) setMessagesLoading(false);
      }
    };

    loadRoom();

    return () => {
      active = false;
      if (activeThreadId) socket?.emit('thread:leave', { threadId: activeThreadId });
      if (activeChannelId && activeChannelId !== connectedVoiceChannelId) {
        socket?.emit('channel:leave', { channelId: activeChannelId });
      }
    };
  }, [
    hasActiveRoom,
    activeThreadId,
    activeChannelId,
    activeConversationId,
    connectedVoiceChannelId,
    socket,
    markConversationRead,
  ]);

  const scrollToMessage = useCallback((messageId) => {
    if (!messageId) return;
    setHighlightedMsgId(messageId);
    setTimeout(() => {
      const el = document.getElementById(`msg-${messageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    setTimeout(() => {
      setHighlightedMsgId((cur) => (cur === messageId ? '' : cur));
    }, 2200);
  }, []);

  useEffect(() => {
    if (!hasActiveRoom || messagesLoading) return;
    if (jumpParam) {
      scrollToMessage(jumpParam);
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, hasActiveRoom, messagesLoading, jumpParam, scrollToMessage]);

  // Real-time Socket.io listeners
  useEffect(() => {
    if (!socket) return;

    const handleIncomingTts = (message) => {
      if (
        message?.isTts &&
        message.senderId !== user?.id &&
        chatPrefs?.ttsEnabled
      ) {
        speakTtsMessage(message.senderName, message.content || message.body);
      }
    };

    const handleConvMessage = ({ message }) => {
      if (!message) return;
      if (message.conversationId === activeConversationId) {
        liveMessageIdsRef.current.add(message.id);
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
        handleIncomingTts(message);
        if (message.senderId !== user?.id) {
          markConversationRead(activeConversationId);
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
            body:
              message.content ||
              message.body ||
              (message.sticker ? `[Sticker: ${message.sticker.name}]` : 'Attachment'),
            senderId: message.senderId,
            senderName: message.senderName,
            createdAt: message.createdAt,
          },
          lastActivityAt: message.createdAt,
          unreadCount:
            isCurrent || isMine ? 0 : Number(target.unreadCount || 0) + 1,
        };
        return [updated, ...prev.filter((c) => c.id !== message.conversationId)];
      });
    };

    const handleChannelMessage = ({ message }) => {
      if (!message) return;
      if (message.channelId === activeChannelId && !activeThreadId) {
        liveMessageIdsRef.current.add(message.id);
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
        handleIncomingTts(message);
      } else if (message.channelId) {
        setUnreadChannelIds((prev) => ({ ...prev, [message.channelId]: true }));
        if (message.channelId === connectedVoiceChannelId) {
          setUnreadVoiceChat((prev) => ({
            ...prev,
            [message.channelId]: (prev[message.channelId] || 0) + 1,
          }));
        }
      }
    };

    const handleThreadMessage = ({ message }) => {
      if (!message) return;
      if (message.threadId === activeThreadId) {
        liveMessageIdsRef.current.add(message.id);
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
        handleIncomingTts(message);
      }
    };

    const handleMessageUpdated = ({ message }) => {
      if (!message) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...m, ...message } : m))
      );
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    };

    const handleReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          if (
            chatPrefs?.reactionNotificationsEnabled &&
            m.senderId === user?.id &&
            Array.isArray(reactions)
          ) {
            const oldCount = (m.reactions || []).reduce((s, r) => s + r.count, 0);
            const newCount = reactions.reduce((s, r) => s + r.count, 0);
            if (newCount > oldCount) {
              const latest = reactions[reactions.length - 1];
              setToastMsg(
                `Someone reacted ${latest?.emoji || ''} to your message`
              );
            }
          }
          return { ...m, reactions: reactions || [] };
        })
      );
      setReactionBreakdownState((prev) =>
        prev.open && prev.message?.id === messageId
          ? { ...prev, message: { ...prev.message, reactions: reactions || [] } }
          : prev
      );
    };

    const handlePollUpdated = ({ messageId, poll }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, poll } : m))
      );
    };

    const handlePinChange = ({ message }) => {
      if (!message) return;
      setMessages((prev) =>
        prev.map((m) => (m.id === message.id ? { ...m, ...message } : m))
      );
    };

    const handleVoiceState = ({ channelId, participants }) => {
      if (!channelId) return;
      setVoiceParticipantsByChannel((prev) => ({
        ...prev,
        [channelId]: participants || [],
      }));
      const amIn = (participants || []).some((p) => p.userId === user?.id);
      if (!amIn && connectedVoiceChannelId === channelId) {
        setConnectedVoiceChannelId('');
      }
    };

    const handleChannelCreated = ({ channel }) => {
      if (!channel) return;
      setServerDetail((prev) => {
        if (!prev || prev.server.id !== channel.serverId) return prev;
        if (prev.channels.some((c) => c.id === channel.id)) return prev;
        return { ...prev, channels: [...prev.channels, channel] };
      });
    };

    const handleChannelUpdated = ({ channel }) => {
      if (!channel) return;
      setServerDetail((prev) => {
        if (!prev || prev.server.id !== channel.serverId) return prev;
        return {
          ...prev,
          channels: prev.channels.map((c) => (c.id === channel.id ? channel : c)),
        };
      });
    };

    const handleThreadUpdated = ({ thread }) => {
      if (thread && thread.id === activeThreadId) {
        setActiveThread(thread);
      }
    };

    const handleTyping = ({ conversationId, channelId, threadId, userId, fullName, isTyping }) => {
      if (userId === user?.id) return;
      const matches =
        (activeThreadId && threadId === activeThreadId) ||
        (!activeThreadId && activeChannelId && channelId === activeChannelId) ||
        (activeConversationId && conversationId === activeConversationId);
      if (!matches) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (isTyping) next[userId] = fullName || 'Someone';
        else delete next[userId];
        return next;
      });
    };

    const handlePresence = ({ userId, isOnline, lastSeenAt }) => {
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

    socket.on('message:new', handleConvMessage);
    socket.on('channel:message:new', handleChannelMessage);
    socket.on('thread:message:new', handleThreadMessage);
    socket.on('message:updated', handleMessageUpdated);
    socket.on('message:deleted', handleMessageDeleted);
    socket.on('reaction:updated', handleReactionUpdated);
    socket.on('poll:updated', handlePollUpdated);
    socket.on('message:pinned', handlePinChange);
    socket.on('message:unpinned', handlePinChange);
    socket.on('voice:state', handleVoiceState);
    socket.on('channel:created', handleChannelCreated);
    socket.on('channel:updated', handleChannelUpdated);
    socket.on('thread:updated', handleThreadUpdated);
    socket.on('typing:update', handleTyping);
    socket.on('channel:typing:update', handleTyping);
    socket.on('thread:typing:update', handleTyping);
    socket.on('presence:update', handlePresence);

    return () => {
      socket.off('message:new', handleConvMessage);
      socket.off('channel:message:new', handleChannelMessage);
      socket.off('thread:message:new', handleThreadMessage);
      socket.off('message:updated', handleMessageUpdated);
      socket.off('message:deleted', handleMessageDeleted);
      socket.off('reaction:updated', handleReactionUpdated);
      socket.off('poll:updated', handlePollUpdated);
      socket.off('message:pinned', handlePinChange);
      socket.off('message:unpinned', handlePinChange);
      socket.off('voice:state', handleVoiceState);
      socket.off('channel:created', handleChannelCreated);
      socket.off('channel:updated', handleChannelUpdated);
      socket.off('thread:updated', handleThreadUpdated);
      socket.off('typing:update', handleTyping);
      socket.off('channel:typing:update', handleTyping);
      socket.off('thread:typing:update', handleTyping);
      socket.off('presence:update', handlePresence);
    };
  }, [
    socket,
    user?.id,
    chatPrefs?.ttsEnabled,
    chatPrefs?.reactionNotificationsEnabled,
    activeConversationId,
    activeChannelId,
    activeThreadId,
    connectedVoiceChannelId,
    markConversationRead,
    loadConversations,
  ]);

  const stopTypingNow = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (!isTypingSelfRef.current || !socket) return;
    if (activeThreadId) socket.emit('thread:typing:stop', { threadId: activeThreadId });
    else if (activeChannelId) socket.emit('channel:typing:stop', { channelId: activeChannelId });
    else if (activeConversationId) socket.emit('typing:stop', { conversationId: activeConversationId });
    isTypingSelfRef.current = false;
  }, [socket, activeThreadId, activeChannelId, activeConversationId]);

  useEffect(() => {
    return () => stopTypingNow();
  }, [stopTypingNow]);

  const handleDraftChange = (e) => {
    const val = e.target.value;
    setDraft(val);
    if (!socket) return;

    if (val.trim()) {
      if (!isTypingSelfRef.current) {
        if (activeThreadId) socket.emit('thread:typing:start', { threadId: activeThreadId });
        else if (activeChannelId) socket.emit('channel:typing:start', { channelId: activeChannelId });
        else if (activeConversationId) socket.emit('typing:start', { conversationId: activeConversationId });
        isTypingSelfRef.current = true;
      }
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(stopTypingNow, 2200);
    } else {
      stopTypingNow();
    }
  };

  const handleSendRichPayload = async ({
    content = '',
    isTts = false,
    attachments = [],
    stickerId = null,
    clearDraft = true,
  }) => {
    if (!hasActiveRoom || sending) return;
    stopTypingNow();
    setSending(true);
    const prevDraft = draft;
    if (clearDraft) setDraft('');
    setError('');

    const payload = { content, isTts, attachments, stickerId };

    try {
      if (activeThreadId) {
        if (socket && connected) {
          await new Promise((resolve, reject) => {
            socket.emit(
              'thread:message:send',
              { threadId: activeThreadId, ...payload },
              (ack) => (ack?.ok ? resolve(ack.message) : reject(new Error(ack?.error || 'Failed to send')))
            );
          });
        } else {
          const res = await chatApi.sendThreadMessage(activeThreadId, payload);
          if (res?.message) {
            liveMessageIdsRef.current.add(res.message.id);
            setMessages((prev) => [...prev, res.message]);
          }
        }
      } else if (activeChannelId) {
        if (socket && connected) {
          await new Promise((resolve, reject) => {
            socket.emit(
              'channel:message:send',
              { channelId: activeChannelId, ...payload },
              (ack) => (ack?.ok ? resolve(ack.message) : reject(new Error(ack?.error || 'Failed to send')))
            );
          });
        } else {
          const res = await chatApi.sendChannelMessage(activeChannelId, payload);
          if (res?.message) {
            liveMessageIdsRef.current.add(res.message.id);
            setMessages((prev) => [...prev, res.message]);
          }
        }
      } else if (activeConversationId) {
        const res = await chatApi.sendConversationRichMessage(activeConversationId, payload);
        if (res?.message) {
          liveMessageIdsRef.current.add(res.message.id);
          setMessages((prev) =>
            prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
          );
        }
      }
    } catch (err) {
      if (clearDraft) setDraft(prevDraft);
      setError(err.message || 'Message failed to send.');
    } finally {
      setSending(false);
    }
  };

  // Message Interaction Handlers
  const handleToggleReaction = async (messageId, emoji, isSuper = false, alreadyMine = false) => {
    setError('');
    try {
      const res = alreadyMine
        ? await chatApi.removeReaction(messageId, { emoji, isSuper })
        : await chatApi.addReaction(messageId, { emoji, isSuper });
      if (res?.reactions) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, reactions: res.reactions } : m
          )
        );
      }
    } catch (err) {
      setError(err.message || 'Could not update reaction.');
    }
  };

  const handleRemoveReaction = async (messageId, { emoji, isSuper, targetUserId }) => {
    try {
      const res = await chatApi.removeReaction(messageId, {
        emoji,
        isSuper,
        targetUserId,
      });
      if (res?.reactions) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, reactions: res.reactions } : m
          )
        );
        setReactionBreakdownState((prev) =>
          prev.open && prev.message?.id === messageId
            ? { ...prev, message: { ...prev.message, reactions: res.reactions } }
            : prev
        );
      }
    } catch (err) {
      setError(err.message || 'Could not remove reaction.');
    }
  };

  const handleSuppressEmbed = async (messageId) => {
    try {
      const res = await chatApi.editMessage(messageId, { suppressEmbeds: true });
      if (res?.message) {
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, ...res.message } : m))
        );
      }
    } catch (err) {
      setError(err.message || 'Could not suppress embed.');
    }
  };

  const handleSaveEdit = async (messageId, content) => {
    const res = await chatApi.editMessage(messageId, { content });
    if (res?.message) {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, ...res.message } : m))
      );
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      await chatApi.deleteMessage(messageId);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (err) {
      setError(err.message || 'Could not delete message.');
    }
  };

  const handleTogglePin = async (message) => {
    try {
      const res = message.isPinned
        ? await chatApi.unpinMessage(message.id)
        : await chatApi.pinMessage(message.id);
      if (res?.message) {
        setMessages((prev) =>
          prev.map((m) => (m.id === message.id ? { ...m, ...res.message } : m))
        );
        setToastMsg(message.isPinned ? 'Message unpinned' : 'Message pinned');
      }
    } catch (err) {
      setError(err.message || 'Could not update pin status.');
    }
  };

  // Voice & Stage Actions
  const handleJoinVoice = (chId) => {
    if (!socket || !chId) return;
    socket.emit('join_voice', { channelId: chId }, (ack) => {
      if (ack?.ok) {
        setConnectedVoiceChannelId(chId);
        setVoiceParticipantsByChannel((prev) => ({
          ...prev,
          [chId]: ack.participants || [],
        }));
      } else {
        setError(ack?.error || 'Could not join voice room.');
      }
    });
  };

  const handleLeaveVoice = (chId) => {
    if (!socket || !chId) return;
    socket.emit('leave_voice', { channelId: chId }, (ack) => {
      if (ack?.ok) {
        setConnectedVoiceChannelId('');
        setVoiceParticipantsByChannel((prev) => ({
          ...prev,
          [chId]: ack.participants || [],
        }));
      }
    });
  };

  const handleJumpToSearchOrBookmarkMsg = (msg) => {
    if (!msg) return;
    if (msg.threadId) {
      setSearchParams({
        ...(activeServerId ? { server: activeServerId } : {}),
        ...(msg.channelId ? { channel: msg.channelId } : {}),
        thread: msg.threadId,
        jump: msg.id,
      });
    } else if (msg.channelId) {
      setSearchParams({
        ...(activeServerId ? { server: activeServerId } : {}),
        channel: msg.channelId,
        jump: msg.id,
      });
    } else if (msg.conversationId || msg.dmRoomId) {
      setSearchParams({
        conversation: msg.conversationId || msg.dmRoomId,
        jump: msg.id,
      });
    }
    scrollToMessage(msg.id);
  };

  const selectServer = (serverId) => {
    setActiveServerId(serverId);
    setRailMode('server');
  };

  const selectChannel = (channel) => {
    setDrawerOpen(false);
    setSearchParams({
      server: channel.serverId || activeServerId,
      channel: channel.id,
    });
  };

  const selectThread = (thread) => {
    setDrawerOpen(false);
    setSearchParams({
      server: activeServerId,
      channel: thread.channelId || activeChannelId,
      thread: thread.id,
    });
  };

  const selectConversation = (convId) => {
    setDrawerOpen(false);
    setRailMode('dms');
    setSearchParams({ conversation: convId });
  };

  const handleJoinServer = async (srvId) => {
    try {
      const detail = await chatApi.joinServer(srvId);
      setServerDetail(detail);
      await loadServers();
    } catch (err) {
      setError(err.message || 'Could not join server.');
    }
  };

  const handleLeaveServer = async (srvId) => {
    try {
      await chatApi.leaveServer(srvId);
      setServerDetail(null);
      setActiveServerId('');
      setRailMode('dms');
      setSearchParams({});
      await loadServers();
    } catch (err) {
      setError(err.message || 'Could not leave server.');
    }
  };

  const voiceCounts = useMemo(() => {
    const map = {};
    for (const [cid, list] of Object.entries(voiceParticipantsByChannel)) {
      if (Array.isArray(list) && list.length > 0) map[cid] = list.length;
    }
    return map;
  }, [voiceParticipantsByChannel]);

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    swipeStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!swipeStartRef.current || !hasActiveRoom) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeStartRef.current.x;
    const dy = Math.abs(t.clientY - swipeStartRef.current.y);
    const startX = swipeStartRef.current.x;
    swipeStartRef.current = null;
    if (dy > 60) return;
    if (!drawerOpen && startX < 48 && dx > 55) {
      setDrawerOpen(true);
    } else if (drawerOpen && dx < -55) {
      setDrawerOpen(false);
    }
  };

  const canModerateMessages = activeChannelId
    ? hasChannelPerm(serverDetail, 'manage_messages')
    : false;
  const canPinMessages = activeConversationId
    ? true
    : hasChannelPerm(serverDetail, 'pin_messages') || canModerateMessages;

  const canPost = activeThreadId
    ? !activeThread?.isLocked || hasChannelPerm(serverDetail, 'manage_threads')
    : activeChannelId
    ? canPostInChannel(serverDetail, activeChannel)
    : true;

  const isVoiceOrStage =
    !activeThreadId &&
    (activeChannel?.type === 'voice' || activeChannel?.type === 'stage');
  const isForum = !activeThreadId && activeChannel?.type === 'forum';
  const isAnnouncement = !activeThreadId && activeChannel?.type === 'announcement';
  const typingList = Object.values(typingUsers);

  const renderMessageStreamAndComposer = () => (
    <>
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1 max-w-2xl w-full mx-auto">
        {hasMore && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={async () => {
                const oldest = messages[0]?.createdAt;
                if (!oldest) return;
                const res = activeThreadId
                  ? await chatApi.getThread(activeThreadId, { before: oldest, limit: 50 })
                  : activeChannelId
                  ? await chatApi.getChannelMessages(activeChannelId, { before: oldest, limit: 50 })
                  : await studioApi.getMessages(activeConversationId, { before: oldest, limit: 40 });
                setMessages((prev) => [...(res.messages || []), ...prev]);
                setHasMore(Boolean(res.hasMore));
              }}
              className="rounded-full bg-[#121215] border border-white/[0.08] px-3.5 py-1.5 text-xs text-[#A1A1AA] cursor-pointer"
            >
              Load earlier messages
            </button>
          </div>
        )}

        {messagesLoading ? (
          <div className="space-y-3 p-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#FAFAFA]">
              No messages here yet
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Send a message, voice clip, sticker, or poll below.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              currentUserId={user?.id}
              canModerate={canModerateMessages}
              canPin={canPinMessages}
              canCallBack={Boolean(
                activeConversationId &&
                  activeConversation?.type === 'dm' &&
                  activeConversation?.peer
              )}
              isHighlighted={highlightedMsgId === msg.id}
              isLiveNew={liveMessageIdsRef.current.has(msg.id)}
              onOpenActions={(targetMsg, startEditFn) =>
                setActionsState({ message: targetMsg, onStartEdit: startEditFn })
              }
              onOpenReactionPicker={(targetMsg) =>
                setReactionPickerState({
                  open: true,
                  message: targetMsg,
                  initialSuper: false,
                })
              }
              onToggleReaction={handleToggleReaction}
              onOpenReactionBreakdown={(targetMsg, bucketKey) =>
                setReactionBreakdownState({
                  open: true,
                  message: targetMsg,
                  bucketKey,
                })
              }
              onSuppressEmbed={handleSuppressEmbed}
              onImageClick={setLightboxImage}
              onPollUpdated={(messageId, poll) => {
                setMessages((prev) =>
                  prev.map((m) => (m.id === messageId ? { ...m, poll } : m))
                );
              }}
              onSaveEdit={handleSaveEdit}
              onCallBack={(type) => {
                if (activeConversationId && activeConversation?.peer) {
                  startCall({
                    dmRoomId: activeConversationId,
                    peer: activeConversation.peer,
                    callType: type,
                  });
                }
              }}
              onError={setError}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {typingList.length > 0 && (
        <div className="px-4 pb-1 text-xs text-[#10B981] max-w-2xl w-full mx-auto">
          {typingList.length === 1
            ? `${typingList[0]} is typing…`
            : `${typingList.length} people are typing…`}
        </div>
      )}

      {canPost ? (
        <RichComposer
          placeholder={
            activeThread
              ? `Reply in ${activeThread.title}…`
              : activeChannel
              ? `Message #${activeChannel.name}… (/tts, links)`
              : 'Message… (/tts, voice, stickers, polls)'
          }
          stickers={stickers}
          draft={draft}
          onDraftChange={handleDraftChange}
          onSendPayload={handleSendRichPayload}
          onOpenStickerPicker={() => setStickerPickerOpen(true)}
          onOpenPollModal={() => setPollOpen(true)}
          onError={setError}
          sending={sending}
        />
      ) : (
        <div className="shrink-0 bg-[#121215] border-t border-white/[0.08] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-center text-xs text-[#A1A1AA]">
          {activeThread?.isLocked
            ? 'This thread is locked.'
            : isAnnouncement
            ? 'Only announcers can post here. Tap Follow to cross-post updates.'
            : 'Read-only preview. Join server to participate.'}
        </div>
      )}
    </>
  );

  const drawerProps = {
    mode: railMode,
    servers,
    activeServerId,
    serverDetail,
    serverLoading,
    activeChannelId,
    conversations,
    inboxLoading,
    activeConversationId,
    unreadChannelIds,
    voiceCounts,
    connectedVoiceChannelId,
    connected,
    onSelectDmsMode: () => setRailMode('dms'),
    onSelectDiscoverMode: () => {
      setRailMode('discover');
      setDrawerOpen(false);
      setSearchParams({ view: 'discover' });
    },
    onSelectServer: selectServer,
    onSelectChannel: selectChannel,
    onSelectConversation: selectConversation,
    onOpenCreateServer: () => setCreateServerOpen(true),
    onOpenCreateChannel: () => setCreateChannelOpen(true),
    onOpenServerSettings: () => setServerSettingsOpen(true),
    onOpenServerSearch: () => setSearchState({ open: true, scope: 'server' }),
    onOpenNewDm: () => setNewChatOpen(true),
    onOpenBookmarks: () => setBookmarksOpen(true),
    onOpenChatSettings: () => setChatSettingsOpen(true),
    onJoinServer: handleJoinServer,
    onLeaveServer: handleLeaveServer,
    onNavigateCircles: () => navigate('/circles'),
    onCloseDrawer: () => setDrawerOpen(false),
  };

  const sharedModals = (
    <>
      <CreateServerModal
        open={createServerOpen}
        onClose={() => setCreateServerOpen(false)}
        onCreated={async (res) => {
          await loadServers();
          if (res?.server?.id) {
            selectServer(res.server.id);
            if (res.defaultChannel?.id) {
              setSearchParams({
                server: res.server.id,
                channel: res.defaultChannel.id,
              });
            }
          }
        }}
      />

      <CreateChannelModal
        open={createChannelOpen}
        onClose={() => setCreateChannelOpen(false)}
        serverId={activeServerId}
        onCreated={(ch) => {
          loadServerDetail(activeServerId);
          if (ch?.id) selectChannel(ch);
        }}
      />

      <FollowAnnouncementSheet
        open={followSheetOpen}
        onClose={() => setFollowSheetOpen(false)}
        sourceChannel={activeChannel}
        servers={servers}
      />

      <ThreadListSheet
        open={threadListOpen}
        onClose={() => setThreadListOpen(false)}
        channel={activeChannel}
        canCreate={serverDetail?.isMember}
        onSelectThread={selectThread}
        onOpenCreateThread={() => {
          setThreadParentMsg(null);
          setCreateThreadOpen(true);
        }}
      />

      <CreateThreadSheet
        open={createThreadOpen}
        onClose={() => {
          setCreateThreadOpen(false);
          setThreadParentMsg(null);
        }}
        channelId={activeChannelId}
        parentMessage={threadParentMsg}
        serverMembers={serverDetail?.members || []}
        onCreated={(res) => {
          if (res?.thread) selectThread(res.thread);
        }}
      />

      <ThreadSettingsSheet
        open={threadSettingsOpen}
        onClose={() => setThreadSettingsOpen(false)}
        thread={activeThread}
        canModerate={hasChannelPerm(serverDetail, 'manage_threads')}
        isCreator={activeThread?.createdBy === user?.id}
        onUpdated={(th) => setActiveThread(th)}
        onDeleted={() =>
          setSearchParams({ server: activeServerId, channel: activeChannelId })
        }
      />

      <MessageActionsSheet
        open={Boolean(actionsState.message)}
        onClose={() => setActionsState({ message: null, onStartEdit: null })}
        message={actionsState.message}
        currentUserId={user?.id}
        canPin={canPinMessages}
        canModerate={canModerateMessages}
        canBranchThread={Boolean(activeChannelId && !activeThreadId && serverDetail?.isMember)}
        onToggleReaction={handleToggleReaction}
        onOpenFullReactions={(msg, isSuper) =>
          setReactionPickerState({ open: true, message: msg, initialSuper: isSuper })
        }
        onBranchThread={(msg) => {
          setThreadParentMsg(msg);
          setCreateThreadOpen(true);
        }}
        onTogglePin={handleTogglePin}
        onOpenBookmarkReminder={(msg) => setReminderTargetMsg(msg)}
        onSuppressEmbed={handleSuppressEmbed}
        onStartEdit={() => actionsState.onStartEdit?.()}
        onDeleteMessage={handleDeleteMessage}
      />

      <EmojiReactionSheet
        open={reactionPickerState.open}
        onClose={() =>
          setReactionPickerState({ open: false, message: null, initialSuper: false })
        }
        initialSuper={reactionPickerState.initialSuper}
        onSelectEmoji={(emoji, isSuper) => {
          if (reactionPickerState.message) {
            handleToggleReaction(reactionPickerState.message.id, emoji, isSuper, false);
          }
        }}
      />

      <ReactionBreakdownSheet
        open={reactionBreakdownState.open}
        onClose={() =>
          setReactionBreakdownState({ open: false, message: null, bucketKey: '' })
        }
        message={reactionBreakdownState.message}
        initialBucketKey={reactionBreakdownState.bucketKey}
        canModerate={canModerateMessages}
        currentUserId={user?.id}
        onRemoveReaction={handleRemoveReaction}
      />

      <SetReminderSheet
        open={Boolean(reminderTargetMsg)}
        onClose={() => setReminderTargetMsg(null)}
        message={reminderTargetMsg}
        onSaved={(_bm, msgId) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, isBookmarked: true } : m))
          );
          setToastMsg('Saved to Bookmarks & Reminders');
        }}
      />

      <SavedRemindersSheet
        open={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        onJumpToMessage={handleJumpToSearchOrBookmarkMsg}
        onRemoved={(msgId) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, isBookmarked: false } : m))
          );
        }}
      />

      <PinsSheet
        open={pinsOpen}
        onClose={() => setPinsOpen(false)}
        channelId={activeThreadId ? null : activeChannelId || null}
        threadId={activeThreadId || null}
        conversationId={activeConversationId || null}
        canPin={canPinMessages}
        onJumpToMessage={handleJumpToSearchOrBookmarkMsg}
        onUnpinned={(msgId) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, isPinned: false } : m))
          );
        }}
      />

      <StickerPickerSheet
        open={stickerPickerOpen}
        onClose={() => setStickerPickerOpen(false)}
        stickers={stickers}
        serverName={serverDetail?.server?.name}
        onSelectSticker={(st) =>
          handleSendRichPayload({ stickerId: st.id, clearDraft: false })
        }
      />

      <PollModal
        open={pollOpen}
        onClose={() => setPollOpen(false)}
        channelId={activeThreadId ? null : activeChannelId || null}
        threadId={activeThreadId || null}
        conversationId={activeConversationId || null}
        onCreated={(msg) => {
          if (msg) {
            liveMessageIdsRef.current.add(msg.id);
            setMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
            );
          }
        }}
      />

      <ChatSettingsSheet
        open={chatSettingsOpen}
        onClose={() => setChatSettingsOpen(false)}
      />

      <ServerSettingsSheet
        open={serverSettingsOpen}
        onClose={() => setServerSettingsOpen(false)}
        serverDetail={serverDetail}
        onServerUpdated={() => {
          loadServerDetail(activeServerId);
          loadServers();
        }}
        onServerDeleted={() => {
          setServerDetail(null);
          setActiveServerId('');
          setRailMode('dms');
          setSearchParams({});
          loadServers();
        }}
        onStickersChanged={() => {
          chatApi
            .listStickers({ serverId: activeServerId || null })
            .then((res) => setStickers(res.stickers || []))
            .catch(() => {});
        }}
      />

      <SearchSheet
        open={searchState.open}
        onClose={() => setSearchState((prev) => ({ ...prev, open: false }))}
        scope={searchState.scope}
        serverId={activeServerId || null}
        channelId={activeChannelId || null}
        threadId={activeThreadId || null}
        conversationId={activeConversationId || null}
        serverMembers={serverDetail?.members || []}
        serverChannels={serverDetail?.channels || []}
        onJumpToMessage={handleJumpToSearchOrBookmarkMsg}
      />

      <ChannelSummaryModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        channel={activeChannel}
      />

      <BottomSheet
        open={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        title="New 1-on-1 Chat"
        subtitle="Select a peer to start messaging"
      >
        <NewChatPicker
          onSelectConversation={(conv) => {
            setNewChatOpen(false);
            setConversations((prev) =>
              prev.some((c) => c.id === conv.id) ? prev : [conv, ...prev]
            );
            selectConversation(conv.id);
          }}
        />
      </BottomSheet>

      <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </>
  );

  if (!hasActiveRoom && (railMode === 'discover' || discoverView)) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setRailMode('dms');
              setSearchParams({});
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#121215] border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-[#FAFAFA] active:scale-95 transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Inbox &amp; Servers</span>
          </button>
        </div>

        <DiscoverCommunitiesView
          onCreateServer={() => setCreateServerOpen(true)}
          onJoinedServer={async (detail) => {
            await loadServers();
            if (detail?.server?.id) {
              selectServer(detail.server.id);
              const firstCh = detail.channels?.[0];
              if (firstCh) {
                setSearchParams({ server: detail.server.id, channel: firstCh.id });
              } else {
                setSearchParams({ server: detail.server.id });
              }
            }
          }}
          onOpenServer={async (srv) => {
            selectServer(srv.id);
            const detail = await chatApi.getServer(srv.id).catch(() => null);
            const firstCh = detail?.channels?.[0];
            if (firstCh) {
              setSearchParams({ server: srv.id, channel: firstCh.id });
            } else {
              setSearchParams({});
            }
          }}
        />
        {sharedModals}
      </div>
    );
  }

  if (!hasActiveRoom) {
    return (
      <div className="-mx-4 -mt-4 h-[calc(100dvh-3.5rem-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] min-h-[420px] flex flex-col">
        <ServerChannelDrawer {...drawerProps} showCloseButton={false} />
        {sharedModals}
      </div>
    );
  }

  return (
    <div
      className="h-dvh flex flex-col bg-[#09090B] min-w-0 relative"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Room Header */}
      <header className="shrink-0 pt-[env(safe-area-inset-top)] surface-frosted border-x-0 border-t-0">
        <div className="h-14 px-3 flex items-center justify-between gap-2 max-w-2xl mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (activeThreadId && activeChannelId) {
                  setSearchParams({
                    server: activeServerId,
                    channel: activeChannelId,
                  });
                } else {
                  setDrawerOpen(true);
                }
              }}
              aria-label={activeThreadId ? 'Back to channel' : 'Open servers and channels'}
              className="h-9 w-9 rounded-full flex items-center justify-center text-[#A1A1AA] hover:text-[#FAFAFA] active:scale-95 transition cursor-pointer shrink-0"
            >
              {activeThreadId ? (
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            {activeConversationId ? (
              activeConversation?.type === 'circle' ? (
                <div className="h-8 w-8 rounded-xl bg-[#18181B] border border-white/[0.08] text-[#818CF8] flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
              ) : (
                <Avatar
                  name={activeConversation?.title || 'Chat'}
                  src={activeConversation?.peer?.avatarUrl}
                  online={activeConversation?.peer?.isOnline}
                  size="sm"
                />
              )
            ) : activeChannel ? (
              <div className="h-8 w-8 rounded-xl bg-[#18181B] border border-white/[0.08] text-[#818CF8] flex items-center justify-center shrink-0">
                <ChannelTypeIcon type={activeChannel.type} className="h-4 w-4" />
              </div>
            ) : null}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-semibold text-[#FAFAFA] truncate">
                  {activeThread
                    ? activeThread.title
                    : activeChannel
                    ? activeChannel.name
                    : activeConversation?.title || 'Chat'}
                </h1>
                {activeThread?.isPrivate && (
                  <Lock className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
                )}
                {isAnnouncement && (
                  <span className="rounded-full bg-[#6366F1]/15 border border-[#6366F1]/30 px-2 py-0.5 text-[10px] font-semibold text-[#818CF8]">
                    Broadcast
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#71717A] truncate">
                {activeThread
                  ? `Thread in #${activeChannel?.name || 'channel'}`
                  : activeChannel
                  ? activeChannel.topic || serverDetail?.server?.name || 'Channel'
                  : activeConversation?.type === 'circle'
                  ? `${activeConversation.topic} · ${activeConversation.memberCount} members`
                  : activeConversation?.peer?.isOnline
                  ? 'Online now'
                  : 'Direct message'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {activeConversationId &&
              activeConversation?.type === 'dm' &&
              activeConversation?.peer && (
                <>
                  <button
                    type="button"
                    disabled={callState !== 'idle'}
                    onClick={() =>
                      startCall({
                        dmRoomId: activeConversationId,
                        peer: activeConversation.peer,
                        callType: 'voice',
                      })
                    }
                    aria-label={`Start voice call with ${activeConversation.peer.fullName || 'peer'}`}
                    title="Voice Call"
                    className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#10B981] hover:bg-[#10B981]/15 hover:border-[#10B981]/40 flex items-center justify-center active:scale-95 transition cursor-pointer disabled:opacity-40"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={callState !== 'idle'}
                    onClick={() =>
                      startCall({
                        dmRoomId: activeConversationId,
                        peer: activeConversation.peer,
                        callType: 'video',
                      })
                    }
                    aria-label={`Start video call with ${activeConversation.peer.fullName || 'peer'}`}
                    title="Video Call"
                    className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#818CF8] hover:bg-[#6366F1]/20 hover:border-[#6366F1]/45 flex items-center justify-center active:scale-95 transition cursor-pointer disabled:opacity-40"
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}

            {isAnnouncement && (
              <button
                type="button"
                onClick={() => setFollowSheetOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#6366F1] text-white px-2.5 py-1.5 text-xs font-semibold active:scale-95 transition cursor-pointer"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Follow</span>
              </button>
            )}

            {activeChannelId && !activeThreadId && !isForum && (
              <button
                type="button"
                onClick={() => setSummaryOpen(true)}
                aria-label="Summarize channel"
                title="Catch Me Up (Summarize)"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#6366F1]/15 border border-[#6366F1]/35 text-[#818CF8] hover:bg-[#6366F1]/25 flex items-center justify-center active:scale-95 transition cursor-pointer"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setSearchState({
                  open: true,
                  scope: activeThreadId
                    ? 'thread'
                    : activeChannelId
                    ? 'channel'
                    : 'conversation',
                })
              }
              aria-label="Search messages"
              title="Search messages (Ctrl+F)"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {!isForum && (
              <button
                type="button"
                onClick={() => setPinsOpen(true)}
                aria-label="Pinned messages"
                title="Pinned Messages"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
              >
                <Pin className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setBookmarksOpen(true)}
              aria-label="Saved bookmarks and reminders"
              title="Saved & Reminders"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </button>

            {activeChannelId && !activeThreadId && activeChannel?.type !== 'forum' && (
              <button
                type="button"
                onClick={() => setThreadListOpen(true)}
                aria-label="Channel threads"
                title="Threads"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {activeThreadId && (
              <button
                type="button"
                onClick={() => setThreadSettingsOpen(true)}
                aria-label="Thread notifications and settings"
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center active:scale-95 transition cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSearchParams({})}
              aria-label="All channels and DMs"
              className={`${
                activeConversation?.type === 'dm' ? 'hidden sm:inline-flex' : 'inline-flex'
              } items-center h-8 sm:h-9 px-2.5 rounded-full bg-[#18181B] border border-white/[0.08] text-[11px] font-medium text-[#A1A1AA] active:scale-95 transition cursor-pointer`}
            >
              Inbox
            </button>
          </div>
        </div>
      </header>

      {/* Persistent Voice Connected Mini-Bar */}
      {connectedVoiceChannelId && connectedVoiceChannelId !== activeChannelId && (
        <div className="bg-[#10B981]/12 border-b border-[#10B981]/25 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() =>
              setSearchParams({ server: activeServerId, channel: connectedVoiceChannelId })
            }
            className="flex items-center gap-2 text-[#10B981] font-semibold truncate cursor-pointer"
          >
            {activeChannel?.type === 'stage' ? (
              <Radio className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">Voice Connected · Tap to return</span>
          </button>
          <button
            type="button"
            onClick={() => handleLeaveVoice(connectedVoiceChannelId)}
            aria-label="Disconnect voice"
            className="h-7 w-7 rounded-full bg-[#EF4444]/20 text-[#F87171] flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mx-4 mt-2.5 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-2 text-xs text-[#F87171]"
        >
          {error}
        </div>
      )}

      <AnimatePresence>
        {toastMsg && (
          <m.div
            key="room-toast"
            role="status"
            aria-live="polite"
            variants={TOAST_DROP_TRANSITION}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed top-[calc(4.25rem+env(safe-area-inset-top))] right-4 z-50 rounded-full surface-frosted border-[#6366F1]/40 px-3.5 py-1.5 text-xs font-medium text-[#FAFAFA] shadow-xl pointer-events-none"
          >
            {toastMsg}
          </m.div>
        )}
      </AnimatePresence>

      <m.div
        key={activeThreadId || activeChannelId || activeConversationId || 'room'}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={TRANSITION_VIEW}
        className="flex-1 min-h-0 flex flex-col"
      >
        {isVoiceOrStage ? (
          <VoiceStageView
            channel={activeChannel}
            serverDetail={serverDetail}
            currentUserId={user?.id}
            participants={voiceParticipantsByChannel[activeChannelId] || []}
            isConnectedToThisRoom={connectedVoiceChannelId === activeChannelId}
            unreadLiveChatCount={unreadVoiceChat[activeChannelId] || 0}
            onJoin={() => handleJoinVoice(activeChannelId)}
            onLeave={() => handleLeaveVoice(activeChannelId)}
            onToggleMute={(mVal) => socket?.emit('voice:mute', { channelId: activeChannelId, muted: mVal })}
            onToggleDeafen={(dVal) => socket?.emit('voice:mute', { channelId: activeChannelId, deafened: dVal })}
            onToggleHand={(rVal) => socket?.emit('raise_hand', { channelId: activeChannelId, raised: rVal })}
            onPromoteSpeaker={(uid, spk) =>
              socket?.emit('voice:promote_speaker', {
                channelId: activeChannelId,
                targetUserId: uid,
                isSpeaker: spk,
              })
            }
            renderLiveChat={() => {
              if (unreadVoiceChat[activeChannelId]) {
                setUnreadVoiceChat((prev) => ({ ...prev, [activeChannelId]: 0 }));
              }
              return renderMessageStreamAndComposer();
            }}
          />
        ) : isForum ? (
          <ForumChannelView
            channel={activeChannel}
            serverDetail={serverDetail}
            onSelectThread={selectThread}
          />
        ) : (
          renderMessageStreamAndComposer()
        )}
      </m.div>

      {/* Slide-Over Swipeable Server & Channel Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <SlideOverDrawerLayer
            key="server-channel-drawer"
            drawerProps={drawerProps}
            onClose={() => setDrawerOpen(false)}
          />
        )}
      </AnimatePresence>

      {sharedModals}
    </div>
  );
}

function SlideOverDrawerLayer({ drawerProps, onClose }) {
  const isPresent = useIsPresent();
  useOverlayBackDismiss(true, onClose);

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label="Servers and Channels"
        variants={DRAWER_TRANSITION}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 w-[88%] max-w-sm h-full bg-[#09090B] border-r border-white/[0.1] shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      >
        <ServerChannelDrawer {...drawerProps} showCloseButton />
      </m.div>
      <m.button
        type="button"
        aria-label="Close drawer"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: TRANSITION_BACKDROP }}
        exit={{ opacity: 0, transition: TRANSITION_BACKDROP }}
        className="flex-1 bg-black/62 backdrop-blur-xs cursor-pointer"
      />
    </div>
  );
}
