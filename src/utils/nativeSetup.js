import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export async function configureNativeChrome() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#09090B' });
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch {
    // Ignore on platforms where StatusBar is unsupported
  }
}
