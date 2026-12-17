import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, domLayout, LazyMotion, m, MotionConfig, useIsPresent } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { BellRing, ExternalLink, X } from 'lucide-react';
import { TOAST_DROP_TRANSITION } from './lib/motion.js';
import { dismissTopOverlay } from './lib/overlayStack.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { SocketProvider, useSocket } from './context/SocketContext.jsx';
import { CallProvider, useCall } from './context/CallContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { IncomingCallOverlay } from './components/calls/IncomingCallOverlay.jsx';
import { ActiveCallScreen } from './components/calls/ActiveCallScreen.jsx';
import { MinimizedCallBar } from './components/calls/MinimizedCallBar.jsx';
import { CallToast } from './components/calls/CallToast.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { OnboardingPage } from './pages/OnboardingPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { FeedPage } from './pages/FeedPage.jsx';
import { DiscoverPage } from './pages/DiscoverPage.jsx';
import { CirclesPage } from './pages/CirclesPage.jsx';
import { MessagesPage } from './pages/MessagesPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { UpdateModal } from './components/ota/UpdateModal.jsx';
import { useOtaUpdater } from './hooks/useOtaUpdater.js';
import { configureNativeChrome } from './utils/nativeSetup.js';

function LoadingScreen() {
  return (
    <div className="min-h-dvh bg-[#09090B] flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#6366F1] text-white flex items-center justify-center font-bold text-sm">
          SM
        </div>
        <p className="text-xs text-[#A1A1AA]">Loading SkillMate…</p>
      </div>
    </div>
  );
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (isAuthenticated) {
    return <Navigate to={user?.onboardingCompleted ? '/' : '/onboarding'} replace />;
  }
  return children;
}

function ProtectedRoute({ children, requireOnboarded = true }) {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (requireOnboarded && !user?.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

function ReminderToastCard({ reminder, onJump, onDismiss }) {
  const isPresent = useIsPresent();

  return (
    <m.div
      role="status"
      aria-live="assertive"
      variants={TOAST_DROP_TRANSITION}
      initial="initial"
      animate="animate"
      exit="exit"
      className={`fixed top-[calc(0.75rem+env(safe-area-inset-top))] inset-x-3 mx-auto max-w-md z-[80] rounded-2xl surface-frosted border-[#6366F1]/45 p-3.5 shadow-2xl flex items-start gap-3 ${
        isPresent ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div className="h-9 w-9 rounded-xl bg-[#6366F1]/20 text-[#818CF8] flex items-center justify-center shrink-0">
        <BellRing className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs font-semibold text-[#FAFAFA]">
          Saved Message Reminder
        </p>
        <p className="text-xs text-[#A1A1AA] line-clamp-2">
          {reminder.note || reminder.messagePreview}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onJump}
            className="inline-flex items-center gap-1 rounded-full bg-[#6366F1] text-white px-2.5 py-1 text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            <span>Open</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="text-[11px] text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss reminder"
        className="text-[#71717A] hover:text-white cursor-pointer"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </m.div>
  );
}

function GlobalReminderToast() {
  const { dueReminders, dismissReminder } = useSocket();
  const navigate = useNavigate();
  const topReminder = dueReminders?.[0];

  const handleJump = () => {
    if (!topReminder) return;
    const params = new URLSearchParams();
    if (topReminder.threadId) {
      if (topReminder.channelId) params.set('channel', topReminder.channelId);
      params.set('thread', topReminder.threadId);
    } else if (topReminder.channelId) {
      params.set('channel', topReminder.channelId);
    } else if (topReminder.conversationId) {
      params.set('conversation', topReminder.conversationId);
    }
    params.set('jump', topReminder.messageId);
    dismissReminder(topReminder.bookmarkId);
    navigate(`/messages?${params.toString()}`);
  };

  return (
    <AnimatePresence>
      {topReminder && (
        <ReminderToastCard
          key={topReminder.bookmarkId || topReminder.messageId}
          reminder={topReminder}
          onJump={handleJump}
          onDismiss={() => dismissReminder(topReminder.bookmarkId)}
        />
      )}
    </AnimatePresence>
  );
}

function NativeLifecycleHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const { callState, isMinimized, minimizeCall } = useCall();

  useEffect(() => {
    configureNativeChrome();
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let listener = null;
    CapApp.addListener('backButton', () => {
      if (dismissTopOverlay()) {
        return;
      }

      const openDialog = document.querySelector('dialog[open]');
      if (openDialog) {
        openDialog.close();
        return;
      }

      if (
        (callState === 'active' || callState === 'connecting' || callState === 'outgoing') &&
        !isMinimized
      ) {
        minimizeCall();
        return;
      }

      const isRootRoute =
        (location.pathname === '/' || location.pathname === '/auth') &&
        !location.search;

      if (!isRootRoute) {
        navigate(-1);
      } else {
        CapApp.minimizeApp();
      }
    }).then((handle) => {
      listener = handle;
    });

    return () => {
      listener?.remove();
    };
  }, [navigate, location.pathname, location.search, callState, isMinimized, minimizeCall]);

  return null;
}

export function App() {
  const ota = useOtaUpdater();

  return (
    <LazyMotion features={domLayout} strict>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <SocketProvider>
            <CallProvider>
              <BrowserRouter>
                <NativeLifecycleHandler />
                <GlobalReminderToast />
                <CallToast />
                <MinimizedCallBar />
                <ActiveCallScreen />
                <IncomingCallOverlay />
                <Routes>
                  <Route
                    path="/auth"
                    element={
                      <PublicOnlyRoute>
                        <AuthPage />
                      </PublicOnlyRoute>
                    }
                  />
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute requireOnboarded={false}>
                        <OnboardingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    element={
                      <ProtectedRoute>
                        <AppShell />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<HomePage />} />
                    <Route path="/feed" element={<FeedPage />} />
                    <Route path="/discover" element={<DiscoverPage />} />
                    <Route path="/circles" element={<CirclesPage />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/u/:username" element={<ProfilePage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>

                <UpdateModal
                  update={ota.availableUpdate}
                  downloading={ota.downloading}
                  progress={ota.progress}
                  error={ota.error}
                  onUpdateNow={ota.applyUpdateNow}
                  onUpdateLater={ota.dismissForSession}
                />
              </BrowserRouter>
            </CallProvider>
          </SocketProvider>
        </AuthProvider>
      </MotionConfig>
    </LazyMotion>
  );
}

export default App;
