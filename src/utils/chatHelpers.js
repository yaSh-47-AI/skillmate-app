export const CHANNEL_CATEGORIES = [
  { key: 'text', label: 'Text Channels', types: ['text'] },
  { key: 'announcement', label: 'Announcements', types: ['announcement'] },
  { key: 'forum', label: 'Forums', types: ['forum'] },
  { key: 'voice', label: 'Voice & Stage', types: ['voice', 'stage'] },
];

export const AUTO_ARCHIVE_OPTIONS = [
  { minutes: 60, label: '1 hour' },
  { minutes: 1440, label: '24 hours' },
  { minutes: 4320, label: '3 days' },
  { minutes: 10080, label: '7 days' },
];

export const THREAD_NOTIFY_OPTIONS = [
  { id: 'all', label: 'All messages' },
  { id: 'mentions', label: 'Mentions only' },
  { id: 'mute', label: 'Muted' },
];

export const QUICK_EMOJIS = ['👍', '❤️', '🔥', '😂', '🚀', '💯'];

export const FULL_EMOJIS = [
  '👍', '❤️', '🔥', '😂', '🚀', '💯', '🎉', '🙌',
  '👀', '🤔', '💡', '✨', '⚡', '👏', '🤯', '🥳',
  '😎', '🤝', '💻', '📚', '✅', '❌', '💜', '🙏',
];

export function formatBytes(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getAutoArchiveLabel(minutes) {
  const found = AUTO_ARCHIVE_OPTIONS.find((o) => o.minutes === Number(minutes));
  return found ? found.label : '24 hours';
}

export function hasChannelPerm(serverDetail, key) {
  if (!serverDetail) return false;
  if (serverDetail.isOwner) return true;
  return Boolean(serverDetail.permissions?.[key]);
}

export function canPostInChannel(serverDetail, channel) {
  if (!channel) return true;
  if (!serverDetail?.isMember) return false;
  if (serverDetail.isOwner) return true;
  const perms = serverDetail.permissions || {};
  if (channel.type === 'announcement') {
    return Boolean(perms.create_announcements || perms.manage_channels);
  }
  if (channel.type === 'forum') {
    return false;
  }
  return perms.send_messages !== false;
}
