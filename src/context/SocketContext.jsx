import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { io } from 'socket.io-client';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { useAuth } from './AuthContext.jsx';
import { studioApi } from '../api/studio.js';
import { chatApi } from '../api/chat.js';
import { SOCKET_BASE_URL } from '../config/env.js';

const SocketContext = createContext(null);
const CHAT_PREFS_KEY = 'skillmate_chat_prefs_v1';

const DEFAULT_PREFS = {
  ttsEnabled: true,
  reactionNotificationsEnabled: true,
};

export function speakTtsMessage(senderName, text) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const clean = String(text || '').trim();
  if (!clean) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      senderName ? `${senderName} says ${clean}` : clean
    );
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted WebViews
  }
}

export function SocketProvider({ children }) {
  const { token, isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [dueReminders, setDueReminders] = useState([]);
  const [chatPrefs, setChatPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem(CHAT_PREFS_KEY);
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });
  const socketRef = useRef(null);

  useEffect(() => {
    Preferences.get({ key: CHAT_PREFS_KEY })
      .then(({ value }) => {
        if (!value) return;
        const parsed = JSON.parse(value);
        setChatPrefs((prev) => ({ ...prev, ...parsed }));
      })
      .catch(() => {});
  }, []);

  const updateChatPrefs = useCallback((patch) => {
    setChatPrefs((prev) => {
      const next = { ...prev, ...patch };
      const serialized = JSON.stringify(next);
      try {
        localStorage.setItem(CHAT_PREFS_KEY, serialized);
      } catch {
        // Ignore storage errors
      }
      Preferences.set({ key: CHAT_PREFS_KEY, value: serialized }).catch(() => {});
      return next;
    });
  }, []);

  const dismissReminder = useCallback((bookmarkId) => {
    setDueReminders((prev) => prev.filter((r) => r.bookmarkId !== bookmarkId));
  }, []);

  const pushDueReminder = useCallback((item) => {
    if (!item) return;
    const normalized = {
      bookmarkId: item.bookmarkId || item.id,
      messageId: item.messageId || item.message_id,
      reminderAt: item.reminderAt || item.reminder_at,
      note: item.note || '',
      messagePreview: item.messagePreview || item.message_preview || 'Bookmarked message',
      channelId: item.channelId || item.channel_id || null,
      threadId: item.threadId || item.thread_id || null,
      conversationId: item.conversationId || item.conversation_id || null,
    };
    setDueReminders((prev) => {
      if (prev.some((r) => r.bookmarkId === normalized.bookmarkId)) return prev;
      return [normalized, ...prev];
    });
  }, []);

  const pollDueReminders = useCallback(async () => {
    if (!isAuthenticated || !user?.onboardingCompleted) return;
    try {
      const res = await chatApi.checkReminders();
      if (Array.isArray(res?.triggered)) {
        res.triggered.forEach(pushDueReminder);
      }
    } catch {
      // Non-fatal
    }
  }, [isAuthenticated, user?.onboardingCompleted, pushDueReminder]);

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated || !user?.onboardingCompleted) {
      setUnreadTotal(0);
      return;
    }
    try {
      const data = await studioApi.getConversations();
      const total = (data.conversations || []).reduce(
        (sum, conv) => sum + Number(conv.unreadCount || 0),
        0
      );
      setUnreadTotal(total);
    } catch {
      // Non-fatal background unread badge sync
    }
  }, [isAuthenticated, user?.onboardingCompleted]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setConnected(false);
      setUnreadTotal(0);
      setDueReminders([]);
      return;
    }

    const instance = io(SOCKET_BASE_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = instance;
    setSocket(instance);

    instance.on('connect', () => {
      setConnected(true);
      refreshUnreadCount();
      pollDueReminders();
    });

    instance.on('disconnect', () => {
      setConnected(false);
    });

    instance.on('inbox:update', () => {
      refreshUnreadCount();
    });

    instance.on('bookmark:reminder', (payload) => {
      pushDueReminder(payload);
    });

    refreshUnreadCount();
    pollDueReminders();

    const reminderInterval = setInterval(pollDueReminders, 60_000);
    let appListener = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          pollDueReminders();
          refreshUnreadCount();
        }
      }).then((h) => {
        appListener = h;
      });
    }

    return () => {
      clearInterval(reminderInterval);
      appListener?.remove();
      instance.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [
    isAuthenticated,
    token,
    refreshUnreadCount,
    pollDueReminders,
    pushDueReminder,
  ]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        unreadTotal,
        setUnreadTotal,
        refreshUnreadCount,
        chatPrefs,
        updateChatPrefs,
        dueReminders,
        dismissReminder,
        pollDueReminders,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside a SocketProvider');
  }
  return ctx;
}
