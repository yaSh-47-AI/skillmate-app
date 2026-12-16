import { apiRequest, getStoredToken } from './client.js';
import { API_BASE_URL } from '../config/env.js';

export const chatApi = {
  // ---------------------------------------------------------------------------
  // Servers, Roles, Members & AutoMod
  // ---------------------------------------------------------------------------
  listServers() {
    return apiRequest('/servers');
  },

  createServer(payload) {
    return apiRequest('/servers', { method: 'POST', body: payload });
  },

  getServer(serverId) {
    return apiRequest(`/servers/${serverId}`);
  },

  updateServer(serverId, payload) {
    return apiRequest(`/servers/${serverId}`, { method: 'PATCH', body: payload });
  },

  deleteServer(serverId) {
    return apiRequest(`/servers/${serverId}`, { method: 'DELETE' });
  },

  joinServer(serverId) {
    return apiRequest(`/servers/${serverId}/join`, { method: 'POST' });
  },

  leaveServer(serverId) {
    return apiRequest(`/servers/${serverId}/leave`, { method: 'DELETE' });
  },

  createRole(serverId, payload) {
    return apiRequest(`/servers/${serverId}/roles`, { method: 'POST', body: payload });
  },

  updateRole(serverId, roleId, payload) {
    return apiRequest(`/servers/${serverId}/roles/${roleId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteRole(serverId, roleId) {
    return apiRequest(`/servers/${serverId}/roles/${roleId}`, { method: 'DELETE' });
  },

  updateServerMember(serverId, userId, payload) {
    return apiRequest(`/servers/${serverId}/members/${userId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  listAutomodRules(serverId) {
    return apiRequest(`/servers/${serverId}/automod`);
  },

  createAutomodRule(serverId, payload) {
    return apiRequest(`/servers/${serverId}/automod`, { method: 'POST', body: payload });
  },

  updateAutomodRule(serverId, ruleId, payload) {
    return apiRequest(`/servers/${serverId}/automod/${ruleId}`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteAutomodRule(serverId, ruleId) {
    return apiRequest(`/servers/${serverId}/automod/${ruleId}`, {
      method: 'DELETE',
    });
  },

  listDiscoverableServers(q = '') {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return apiRequest(`/discover/servers${qs}`);
  },

  // ---------------------------------------------------------------------------
  // Channels & Announcement Followers
  // ---------------------------------------------------------------------------
  listChannels(serverId) {
    return apiRequest(`/servers/${serverId}/channels`);
  },

  createChannel(serverId, payload) {
    return apiRequest(`/servers/${serverId}/channels`, {
      method: 'POST',
      body: payload,
    });
  },

  updateChannel(channelId, payload) {
    return apiRequest(`/channels/${channelId}`, { method: 'PATCH', body: payload });
  },

  deleteChannel(channelId) {
    return apiRequest(`/channels/${channelId}`, { method: 'DELETE' });
  },

  followAnnouncementChannel(channelId, targetChannelId) {
    return apiRequest(`/channels/${channelId}/follow`, {
      method: 'POST',
      body: { targetChannelId },
    });
  },

  unfollowAnnouncementChannel(channelId, targetChannelId) {
    return apiRequest(
      `/channels/${channelId}/follow?targetChannelId=${encodeURIComponent(targetChannelId)}`,
      { method: 'DELETE', body: { targetChannelId } }
    );
  },

  listChannelFollowers(channelId) {
    return apiRequest(`/channels/${channelId}/followers`);
  },

  getChannelVoiceState(channelId) {
    return apiRequest(`/channels/${channelId}/voice-state`);
  },

  getChannelSummary(channelId, limit = 80) {
    return apiRequest(`/channels/${channelId}/summary?limit=${limit}`);
  },

  // ---------------------------------------------------------------------------
  // Threads & Forums
  // ---------------------------------------------------------------------------
  listChannelThreads(channelId, { q = '', tag = '', archived = 'false', sort = 'active' } = {}) {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (tag.trim()) params.set('tag', tag.trim());
    if (archived) params.set('archived', archived);
    if (sort) params.set('sort', sort);
    const qs = params.toString();
    return apiRequest(`/channels/${channelId}/threads${qs ? `?${qs}` : ''}`);
  },

  createThread(channelId, payload) {
    return apiRequest(`/channels/${channelId}/threads`, {
      method: 'POST',
      body: payload,
    });
  },

  getThread(threadId, { before, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set('before', before);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    return apiRequest(`/threads/${threadId}${qs ? `?${qs}` : ''}`);
  },

  updateThread(threadId, payload) {
    return apiRequest(`/threads/${threadId}`, { method: 'PATCH', body: payload });
  },

  deleteThread(threadId) {
    return apiRequest(`/threads/${threadId}`, { method: 'DELETE' });
  },

  joinThread(threadId, notificationPref = 'all') {
    return apiRequest(`/threads/${threadId}/join`, {
      method: 'POST',
      body: { notificationPref },
    });
  },

  leaveThread(threadId) {
    return apiRequest(`/threads/${threadId}/leave`, { method: 'DELETE' });
  },

  // ---------------------------------------------------------------------------
  // Messages (Channel, Thread, Conversation) & Uploads
  // ---------------------------------------------------------------------------
  getChannelMessages(channelId, { before, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set('before', before);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    return apiRequest(`/channels/${channelId}/messages${qs ? `?${qs}` : ''}`);
  },

  sendChannelMessage(channelId, payload) {
    return apiRequest(`/channels/${channelId}/messages`, {
      method: 'POST',
      body: payload,
    });
  },

  getThreadMessages(threadId, { before, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (before) params.set('before', before);
    if (limit) params.set('limit', String(limit));
    const qs = params.toString();
    return apiRequest(`/threads/${threadId}/messages${qs ? `?${qs}` : ''}`);
  },

  sendThreadMessage(threadId, payload) {
    return apiRequest(`/threads/${threadId}/messages`, {
      method: 'POST',
      body: payload,
    });
  },

  sendConversationRichMessage(conversationId, payload) {
    return apiRequest(`/conversations/${conversationId}/rich-messages`, {
      method: 'POST',
      body: payload,
    });
  },

  async uploadAttachments(files, { durationSec = null, onProgress } = {}) {
    const formData = new FormData();
    if (durationSec != null) {
      formData.append('durationSec', String(durationSec));
    }
    for (const file of files) {
      formData.append('files', file, file.name || 'attachment');
    }

    onProgress?.(20);
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/uploads`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    onProgress?.(85);
    const contentType = res.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
      ? await res.json()
      : null;

    if (!res.ok) {
      const msg =
        payload?.details?.[0]?.message ||
        payload?.error ||
        `Upload failed (${res.status})`;
      throw new Error(msg);
    }
    onProgress?.(100);
    return payload;
  },

  editMessage(messageId, payload) {
    return apiRequest(`/messages/${messageId}`, { method: 'PATCH', body: payload });
  },

  deleteMessage(messageId) {
    return apiRequest(`/messages/${messageId}`, { method: 'DELETE' });
  },

  // ---------------------------------------------------------------------------
  // Pins, Reactions, Bookmarks, Stickers, Polls, Search
  // ---------------------------------------------------------------------------
  getChannelPins(channelId) {
    return apiRequest(`/channels/${channelId}/pins`);
  },

  getThreadPins(threadId) {
    return apiRequest(`/threads/${threadId}/pins`);
  },

  getConversationPins(conversationId) {
    return apiRequest(`/conversations/${conversationId}/pins`);
  },

  pinMessage(messageId) {
    return apiRequest(`/messages/${messageId}/pins`, { method: 'POST' });
  },

  unpinMessage(messageId) {
    return apiRequest(`/messages/${messageId}/pins`, { method: 'DELETE' });
  },

  addReaction(messageId, { emoji, isSuper = false }) {
    return apiRequest(`/messages/${messageId}/reactions`, {
      method: 'POST',
      body: { emoji, isSuper },
    });
  },

  removeReaction(messageId, { emoji, isSuper = false, targetUserId } = {}) {
    const params = new URLSearchParams();
    params.set('emoji', emoji);
    params.set('isSuper', String(Boolean(isSuper)));
    if (targetUserId) params.set('targetUserId', targetUserId);
    return apiRequest(`/messages/${messageId}/reactions?${params.toString()}`, {
      method: 'DELETE',
    });
  },

  listBookmarks() {
    return apiRequest('/bookmarks');
  },

  upsertBookmark(payload) {
    return apiRequest('/bookmarks', { method: 'POST', body: payload });
  },

  deleteBookmark(idOrMessageId) {
    return apiRequest(`/bookmarks/${idOrMessageId}`, { method: 'DELETE' });
  },

  checkReminders() {
    return apiRequest('/bookmarks/check-reminders', { method: 'POST' });
  },

  listStickers({ serverId = null, q = '' } = {}) {
    const params = new URLSearchParams();
    if (serverId) params.set('serverId', serverId);
    if (q.trim()) params.set('q', q.trim());
    const qs = params.toString();
    return apiRequest(`/stickers${qs ? `?${qs}` : ''}`);
  },

  listServerStickers(serverId) {
    return apiRequest(`/servers/${serverId}/stickers`);
  },

  createServerSticker(serverId, payload) {
    return apiRequest(`/servers/${serverId}/stickers`, {
      method: 'POST',
      body: payload,
    });
  },

  deleteServerSticker(serverId, stickerId) {
    return apiRequest(`/servers/${serverId}/stickers/${stickerId}`, {
      method: 'DELETE',
    });
  },

  createPoll(payload) {
    return apiRequest('/polls', { method: 'POST', body: payload });
  },

  votePoll(pollId, optionIds) {
    return apiRequest(`/polls/${pollId}/vote`, {
      method: 'POST',
      body: { optionIds },
    });
  },

  searchServer(serverId, params = {}) {
    return apiRequest(`/servers/${serverId}/search${buildSearchQs(params)}`);
  },

  searchChannel(channelId, params = {}) {
    return apiRequest(`/channels/${channelId}/search${buildSearchQs(params)}`);
  },

  searchThread(threadId, params = {}) {
    return apiRequest(`/threads/${threadId}/search${buildSearchQs(params)}`);
  },

  searchConversation(conversationId, params = {}) {
    return apiRequest(`/conversations/${conversationId}/search${buildSearchQs(params)}`);
  },
};

function buildSearchQs({ q = '', senderId = '', hasFile = false, channelId = '', limit = 40, offset = 0 } = {}) {
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  if (senderId) params.set('senderId', senderId);
  if (hasFile) params.set('hasFile', 'true');
  if (channelId) params.set('channelId', channelId);
  if (limit) params.set('limit', String(limit));
  if (offset) params.set('offset', String(offset));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
