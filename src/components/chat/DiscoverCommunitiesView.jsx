import { useCallback, useEffect, useState } from 'react';
import { Compass, Hash, Plus, Search, Users, X } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import { resolveMediaUrl } from '../../config/env.js';
import { Card } from '../ui/Card.jsx';
import { Button } from '../ui/Button.jsx';

export function DiscoverCommunitiesView({
  onJoinedServer,
  onOpenServer,
  onCreateServer,
}) {
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 220);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await chatApi.listDiscoverableServers(debouncedQ);
      setServers(res.servers || []);
    } catch (err) {
      setError(err.message || 'Could not load discoverable communities.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ]);

  useEffect(() => {
    load();
  }, [load]);

  const handleJoin = async (srv) => {
    setBusyId(srv.id);
    setError('');
    try {
      const detail = await chatApi.joinServer(srv.id);
      setServers((prev) =>
        prev.map((item) =>
          item.id === srv.id
            ? { ...item, isMember: true, memberCount: (item.memberCount || 0) + 1 }
            : item
        )
      );
      onJoinedServer?.(detail);
    } catch (err) {
      setError(err.message || 'Could not join community.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-[#FAFAFA] flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            <span>Discover Communities</span>
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Explore opt-in student servers with public channel previews.
          </p>
        </div>
        {onCreateServer && (
          <Button size="sm" variant="primary" onClick={onCreateServer}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-full bg-[#121215] border border-white/[0.08] focus-within:border-[#6366F1]/70 px-3.5 min-h-[44px]">
        <Search className="h-4 w-4 text-[#A1A1AA] shrink-0" aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search public communities…"
          aria-label="Search discoverable servers"
          className="flex-1 min-w-0 bg-transparent text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ('')}
            aria-label="Clear search"
            className="text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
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
          {[1, 2].map((i) => (
            <Card key={i} className="p-4 space-y-3 animate-pulse">
              <div className="h-5 w-1/2 rounded bg-white/[0.06]" />
              <div className="h-3 w-3/4 rounded bg-white/[0.04]" />
            </Card>
          ))}
        </div>
      ) : servers.length === 0 ? (
        <Card className="p-8 text-center space-y-2.5">
          <Compass className="h-8 w-8 text-[#10B981] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#FAFAFA]">
            No public communities found
          </p>
          <p className="text-xs text-[#A1A1AA]">
            Launch your own discoverable server to start a community.
          </p>
        </Card>
      ) : (
        <div className="space-y-3.5">
          {servers.map((srv) => {
            const iconSrc = resolveMediaUrl(srv.iconUrl);
            return (
              <Card key={srv.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-11 w-11 rounded-2xl bg-[#6366F1]/18 border border-[#6366F1]/35 text-[#818CF8] flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                      {iconSrc ? (
                        <img
                          src={iconSrc}
                          alt={srv.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        srv.name.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#FAFAFA] truncate">
                        {srv.name}
                      </h3>
                      <p className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] tabular-nums">
                        <Users className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                        <span>{srv.memberCount ?? 1} members</span>
                      </p>
                    </div>
                  </div>

                  {srv.isMember ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => onOpenServer?.(srv)}
                    >
                      Open
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={busyId === srv.id}
                      onClick={() => handleJoin(srv)}
                    >
                      Join
                    </Button>
                  )}
                </div>

                {srv.description && (
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    {srv.description}
                  </p>
                )}

                {srv.discoverableChannels?.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                      Featured Public Channels
                    </p>
                    {srv.discoverableChannels.slice(0, 2).map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-xl bg-[#09090B] border border-white/[0.08] p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#818CF8]">
                            <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{ch.name}</span>
                          </span>
                          <span className="text-[10px] text-[#71717A] uppercase">
                            {ch.type}
                          </span>
                        </div>
                        {ch.recentMessages?.length > 0 ? (
                          <div className="space-y-1">
                            {ch.recentMessages.slice(-2).map((msg) => (
                              <p
                                key={msg.id}
                                className="text-[11px] text-[#A1A1AA] truncate"
                              >
                                <span className="font-semibold text-[#FAFAFA]">
                                  {msg.sender?.fullName || 'Member'}:
                                </span>{' '}
                                {msg.content}{' '}
                                <span className="text-[#71717A]">
                                  · {formatRelativeTime(msg.createdAt)}
                                </span>
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#71717A]">
                            {ch.topic || 'Public preview channel'}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
