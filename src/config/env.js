export const BACKEND_ORIGIN = 'https://skillmate-v2.onrender.com';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || `${BACKEND_ORIGIN}/api`
).replace(/\/$/, '');

export const SOCKET_BASE_URL = (
  import.meta.env.VITE_SOCKET_URL || BACKEND_ORIGIN
).replace(/\/$/, '');

export const APP_BUNDLE_VERSION = '1.0.0';

export const OTA_VERSION_URL =
  'https://github.com/yaSh-47-AI/skillmate-app/releases/latest/download/version.json';

export const GOOGLE_WEB_CLIENT_ID =
  '624064954648-31038k3ra16c4544m00lusr9m1nqjh8f.apps.googleusercontent.com';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  return url.startsWith('/') ? `${BACKEND_ORIGIN}${url}` : `${BACKEND_ORIGIN}/${url}`;
}
