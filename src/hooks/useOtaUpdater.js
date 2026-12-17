import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { APP_BUNDLE_VERSION, OTA_VERSION_URL } from '../config/env.js';

function compareSemver(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function useOtaUpdater() {
  const [availableUpdate, setAvailableUpdate] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const dismissedVersionRef = useRef(null);
  const checkingRef = useRef(false);

  const checkForUpdate = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    try {
      const response = await fetch(`${OTA_VERSION_URL}?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!data?.version || !data?.url) return;

      if (
        compareSemver(data.version, APP_BUNDLE_VERSION) > 0 &&
        dismissedVersionRef.current !== data.version
      ) {
        const normalizedChecksum =
          typeof data.checksum === 'string' ? data.checksum.trim().toLowerCase() : '';
        setAvailableUpdate({
          version: String(data.version),
          url: String(data.url),
          checksum: normalizedChecksum,
          changelog:
            data.changelog || 'Performance improvements and the latest SkillMate features.',
        });
      }
    } catch {
      // Silent fail when offline or release not yet published
    } finally {
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      CapacitorUpdater.notifyAppReady().catch(() => {});
    }

    checkForUpdate();

    let stateListener = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          checkForUpdate();
        }
      }).then((handle) => {
        stateListener = handle;
      });
    }

    return () => {
      stateListener?.remove();
    };
  }, [checkForUpdate]);

  const dismissForSession = useCallback(() => {
    if (availableUpdate?.version) {
      dismissedVersionRef.current = availableUpdate.version;
    }
    setAvailableUpdate(null);
    setError('');
  }, [availableUpdate]);

  const applyUpdateNow = useCallback(async () => {
    if (!availableUpdate || downloading) return;
    if (
      Capacitor.isNativePlatform() &&
      !/^[0-9a-f]{64}$/.test(availableUpdate.checksum || '')
    ) {
      setError(
        'Update package is missing a valid SHA-256 verification checksum. Please try again shortly.'
      );
      return;
    }

    setDownloading(true);
    setProgress(5);
    setError('');

    let downloadListener = null;
    try {
      if (!Capacitor.isNativePlatform()) {
        setProgress(100);
        setTimeout(() => window.location.reload(), 300);
        return;
      }

      downloadListener = await CapacitorUpdater.addListener(
        'download',
        (info) => {
          if (typeof info?.percent === 'number') {
            setProgress(Math.max(5, Math.min(99, Math.round(info.percent))));
          }
        }
      );

      const bundle = await CapacitorUpdater.download({
        url: availableUpdate.url,
        version: availableUpdate.version,
        checksum: availableUpdate.checksum,
      });

      setProgress(100);
      await CapacitorUpdater.set(bundle);
    } catch (err) {
      setError(err?.message || 'Could not download update. Please try again.');
      setDownloading(false);
    } finally {
      downloadListener?.remove?.();
    }
  }, [availableUpdate, downloading]);

  return {
    availableUpdate,
    downloading,
    progress,
    error,
    dismissForSession,
    applyUpdateNow,
  };
}
