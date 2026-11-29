import { Preferences } from '@capacitor/preferences';
import { API_BASE_URL } from '../config/env.js';

export const TOKEN_STORAGE_KEY = 'skillmate_v2_token';

let inMemoryToken = null;

export class ApiError extends Error {
  constructor(message, status, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken() {
  if (inMemoryToken) return inMemoryToken;
  try {
    const val = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (val) inMemoryToken = val;
    return val;
  } catch {
    return null;
  }
}

export async function hydrateStoredToken() {
  const local = getStoredToken();
  if (local) return local;
  try {
    const { value } = await Preferences.get({ key: TOKEN_STORAGE_KEY });
    if (value) {
      inMemoryToken = value;
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, value);
      } catch {
        // Ignore localStorage quota errors
      }
      return value;
    }
  } catch {
    // Preferences unavailable on web fallback
  }
  return null;
}

export async function setStoredToken(token) {
  inMemoryToken = token || null;
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }

  try {
    if (token) {
      await Preferences.set({ key: TOKEN_STORAGE_KEY, value: token });
    } else {
      await Preferences.remove({ key: TOKEN_STORAGE_KEY });
    }
  } catch {
    // Ignore Preferences errors in non-native browsers
  }
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token = getStoredToken(), headers = {} } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: requestHeaders,
    body:
      body !== undefined
        ? isFormData
          ? body
          : JSON.stringify(body)
        : undefined,
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const message =
      payload?.details?.[0]?.message ||
      payload?.error ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status, payload?.code, payload?.details);
  }

  return payload;
}
