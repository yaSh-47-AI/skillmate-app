import { useEffect, useState } from 'react';
import { AlertCircle, Check, Megaphone } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Button } from '../ui/Button.jsx';

export function FollowAnnouncementSheet({
  open,
  onClose,
  sourceChannel,
  servers = [],
}) {
  const [followers, setFollowers] = useState([]);
  const [manageableTargets, setManageableTargets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !sourceChannel?.id) return;
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      chatApi.listChannelFollowers(sourceChannel.id),
      Promise.all(
        servers.map((s) =>
          chatApi.getServer(s.id).catch(() => null)
        )
      ),
    ])
      .then(([folRes, serverDetails]) => {
        if (!active) return;
        setFollowers(folRes.followers || []);
        const targets = [];
        for (const detail of serverDetails) {
          if (!detail) continue;
          const canManage =
            detail.isOwner || Boolean(detail.permissions?.manage_channels);
          if (!canManage) continue;
          for (const ch of detail.channels || []) {
            if (ch.id === sourceChannel.id || ch.type === 'forum') continue;
            targets.push({
              channelId: ch.id,
              channelName: ch.name,
              channelType: ch.type,
              serverId: detail.server.id,
              serverName: detail.server.name,
            });
          }
        }
        setManageableTargets(targets);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load channel targets.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, sourceChannel?.id, servers]);

  const followedIds = new Set(followers.map((f) => f.target_channel_id));

  const toggleFollow = async (targetChannelId) => {
    if (!sourceChannel?.id) return;
    setBusyId(targetChannelId);
    setError('');
    try {
      if (followedIds.has(targetChannelId)) {
        await chatApi.unfollowAnnouncementChannel(sourceChannel.id, targetChannelId);
        setFollowers((prev) =>
          prev.filter((f) => f.target_channel_id !== targetChannelId)
        );
      } else {
        await chatApi.followAnnouncementChannel(sourceChannel.id, targetChannelId);
        const refreshed = await chatApi.listChannelFollowers(sourceChannel.id);
        setFollowers(refreshed.followers || []);
      }
    } catch (err) {
      setError(err.message || 'Could not update channel subscription.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Follow #${sourceChannel?.name || 'announcements'}`}
      subtitle="Cross-post new announcements into a channel you manage"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl bg-[#6366F1]/10 border border-[#6366F1]/25 px-3.5 py-3 text-xs text-[#A1A1AA]">
          <Megaphone className="h-4 w-4 text-[#818CF8] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Whenever moderators publish an update here, it is automatically cross-posted to your followed channels.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="text-xs text-[#A1A1AA] py-4 text-center">
            Loading your manageable channels…
          </p>
        ) : manageableTargets.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-4 text-center">
            You need Manage Channels permission in another channel (or create a new server) to follow announcements.
          </p>
        ) : (
          <ul className="space-y-2">
            {manageableTargets.map((target) => {
              const isFollowed = followedIds.has(target.channelId);
              const isBusy = busyId === target.channelId;
              return (
                <li
                  key={target.channelId}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                      #{target.channelName}
                    </p>
                    <p className="text-[11px] text-[#71717A] truncate">
                      {target.serverName} · {target.channelType}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={isFollowed ? 'secondary' : 'primary'}
                    loading={isBusy}
                    onClick={() => toggleFollow(target.channelId)}
                  >
                    {isFollowed ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                        <span>Following</span>
                      </>
                    ) : (
                      <span>Follow</span>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}
