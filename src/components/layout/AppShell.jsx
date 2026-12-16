import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Compass, Flame, Home, MessageSquare, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Avatar } from '../ui/Avatar.jsx';

const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/feed', label: 'Feed', icon: Flame },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/circles', label: 'Circles', icon: Users },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
];

export function AppShell() {
  const { user } = useAuth();
  const { unreadTotal, connected } = useSocket();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const inChatThread =
    location.pathname === '/messages' &&
    Boolean(
      searchParams.get('conversation') ||
        searchParams.get('peer') ||
        searchParams.get('circle') ||
        searchParams.get('channel') ||
        searchParams.get('thread')
    );

  return (
    <div className="min-h-dvh flex flex-col bg-[#09090B] text-[#FAFAFA]">
      {/* Safe-area aware sticky top header */}
      {!inChatThread && (
        <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[#09090B]/85 backdrop-blur-xl border-b border-white/[0.08]">
          <div className="h-14 px-4 flex items-center justify-between gap-3 max-w-2xl mx-auto">
            <Link
              to="/"
              className="flex items-center gap-2.5 active:scale-[0.98] transition-transform"
            >
              <div className="h-8 w-8 rounded-xl bg-[#6366F1] text-white flex items-center justify-center font-bold text-xs select-none">
                SM
              </div>
              <span className="text-base font-semibold tracking-tight text-[#FAFAFA]">
                SkillMate
              </span>
              <span
                title={connected ? 'Live sync active' : 'Connecting'}
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  connected ? 'bg-[#10B981]' : 'bg-[#71717A]'
                }`}
              />
            </Link>

            <Link
              to="/profile"
              aria-label="Open profile"
              className="flex items-center gap-2 rounded-full p-0.5 border border-white/[0.08] bg-[#121215] active:scale-95 transition-transform"
            >
              <Avatar
                name={user?.fullName}
                src={user?.avatarUrl}
                online={connected}
                size="sm"
              />
            </Link>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main
        className={
          inChatThread
            ? 'flex-1 min-w-0'
            : 'flex-1 min-w-0 w-full max-w-2xl mx-auto px-4 pt-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))]'
        }
      >
        <Outlet />
      </main>

      {/* Sleek Frosted-Glass Bottom Tab Bar */}
      {!inChatThread && (
        <nav
          aria-label="Primary navigation"
          className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] bg-[#09090B]/90 backdrop-blur-xl border-t border-white/[0.08]"
        >
          <div className="h-16 max-w-2xl mx-auto grid grid-cols-5 px-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isMessages = tab.to === '/messages';
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium active:scale-[0.94] transition duration-150 ${
                      isActive ? 'text-[#818CF8]' : 'text-[#71717A]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="relative">
                        <Icon
                          className={`h-5 w-5 ${
                            isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'
                          }`}
                          aria-hidden="true"
                        />
                        {isMessages && unreadTotal > 0 && (
                          <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#10B981] text-[#09090B] text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {unreadTotal > 99 ? '99+' : unreadTotal}
                          </span>
                        )}
                      </div>
                      <span className={isActive ? 'font-semibold' : ''}>
                        {tab.label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
