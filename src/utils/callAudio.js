/**
 * Synthesizes subtle ringback, incoming ringtone, and call-end audio cues
 * using Web Audio API so zero external MP3 assets are needed.
 */

let audioCtx = null;
let ringTimer = null;
let activeStoppers = [];

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function scheduleTone({
  ctx,
  freq,
  startOffsetSec = 0,
  durationSec = 0.2,
  gainPeak = 0.08,
  type = 'sine',
}) {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);

  const stopNow = () => {
    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      osc.stop();
      osc.disconnect();
      gain.disconnect();
    } catch {
      // Oscillator may already have stopped cleanly
    }
  };
  activeStoppers.push(stopNow);
}

export function stopAllCallTones() {
  if (ringTimer) {
    clearInterval(ringTimer);
    ringTimer = null;
  }
  const toStop = activeStoppers;
  activeStoppers = [];
  toStop.forEach((fn) => fn());

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // Ignore restricted WebView vibration errors
  }
}

export function startIncomingRingtone() {
  stopAllCallTones();

  const playCycle = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'running') {
        activeStoppers = [];
        // Warm melodic Indigo-era cadence (C5 -> E5 -> G5)
        scheduleTone({ ctx, freq: 523.25, startOffsetSec: 0, durationSec: 0.22, gainPeak: 0.09, type: 'triangle' });
        scheduleTone({ ctx, freq: 659.25, startOffsetSec: 0.19, durationSec: 0.24, gainPeak: 0.095, type: 'triangle' });
        scheduleTone({ ctx, freq: 783.99, startOffsetSec: 0.4, durationSec: 0.32, gainPeak: 0.08, type: 'sine' });
        // Echo softly
        scheduleTone({ ctx, freq: 659.25, startOffsetSec: 0.88, durationSec: 0.22, gainPeak: 0.06, type: 'sine' });
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([220, 140, 220]);
      }
    } catch {
      // Non-fatal in backgrounded/restricted WebViews
    }
  };

  playCycle();
  ringTimer = setInterval(playCycle, 2600);
}

export function startRingbackTone() {
  stopAllCallTones();

  const playCycle = () => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      activeStoppers = [];
      scheduleTone({ ctx, freq: 440, startOffsetSec: 0, durationSec: 0.85, gainPeak: 0.04, type: 'sine' });
      scheduleTone({ ctx, freq: 480, startOffsetSec: 0, durationSec: 0.85, gainPeak: 0.035, type: 'sine' });
    } catch {
      // Non-fatal
    }
  };

  playCycle();
  ringTimer = setInterval(playCycle, 3100);
}

export function playCallEndCue() {
  stopAllCallTones();
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone({ ctx, freq: 440, startOffsetSec: 0, durationSec: 0.09, gainPeak: 0.05, type: 'sine' });
    scheduleTone({ ctx, freq: 329.63, startOffsetSec: 0.1, durationSec: 0.14, gainPeak: 0.05, type: 'sine' });
  } catch {
    // Non-fatal
  }
}

export function formatCallTimer(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(rem)}`;
  return `${pad(mins)}:${pad(rem)}`;
}
