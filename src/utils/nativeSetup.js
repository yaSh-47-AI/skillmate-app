import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SocialLogin } from '@capgo/capacitor-social-login';
import { GOOGLE_WEB_CLIENT_ID } from '../config/env.js';

let socialInitialized = false;

export async function configureNativeChrome() {
  if (!socialInitialized) {
    socialInitialized = true;
    try {
      await SocialLogin.initialize({
        google: {
          webClientId: GOOGLE_WEB_CLIENT_ID,
        },
      });
    } catch {
      // Ignore on unsupported web environments
    }
  }

  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#09090B' });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch {
    // Ignore on platforms where StatusBar is unsupported
  }
}
