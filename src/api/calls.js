import { apiRequest } from './client.js';

export const callsApi = {
  /**
   * Fetches a short-lived LiveKit room token for an active 1-on-1 DM call.
   * @param {{ dmRoomId: string, roomName: string }} payload
   */
  getCallToken({ dmRoomId, roomName }) {
    return apiRequest('/calls/token', {
      method: 'POST',
      body: { dmRoomId, roomName },
    });
  },

  /**
   * Loads call log history for a DM conversation.
   * @param {string} dmRoomId
   * @param {number} limit
   */
  getCallHistory(dmRoomId, limit = 30) {
    return apiRequest(`/calls/history/${dmRoomId}?limit=${limit}`);
  },
};
