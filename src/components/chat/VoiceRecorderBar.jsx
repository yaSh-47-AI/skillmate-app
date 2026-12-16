import { useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { formatDuration } from '../../utils/chatHelpers.js';

function pickSupportedAudioMime() {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  if (typeof MediaRecorder === 'undefined') return '';
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export function VoiceRecorderBar({ onCancel, onSendVoice }) {
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [swipeDx, setSwipeDx] = useState(0);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const startTimeRef = useRef(Date.now());
  const touchStartXRef = useRef(null);
  const canceledRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timer = null;

    async function startRecording() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone recording is not supported on this device.');
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const mimeType = pickSupportedAudioMime();
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        recorderRef.current = recorder;
        chunksRef.current = [];
        startTimeRef.current = Date.now();

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };

        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (canceledRef.current || chunksRef.current.length === 0) return;
          const actualMime = recorder.mimeType || mimeType || 'audio/webm';
          const cleanMime = actualMime.split(';')[0];
          const ext = cleanMime.includes('mp4')
            ? 'm4a'
            : cleanMime.includes('ogg')
            ? 'ogg'
            : 'webm';
          const blob = new Blob(chunksRef.current, { type: cleanMime });
          const file = new File([blob], `voice-${Date.now()}.${ext}`, {
            type: cleanMime,
          });
          const elapsed = Math.max(
            1,
            Math.round((Date.now() - startTimeRef.current) / 1000)
          );
          onSendVoice?.(file, elapsed);
        };

        recorder.start(250);
        timer = setInterval(() => {
          setSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 500);
      } catch (err) {
        if (active) {
          setError(err?.message || 'Microphone access denied.');
        }
      }
    }

    startRecording();

    return () => {
      active = false;
      if (timer) clearInterval(timer);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        canceledRef.current = true;
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleCancel = () => {
    canceledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    onCancel?.();
  };

  const handleStopAndSend = () => {
    canceledRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      onCancel?.();
    }
  };

  if (error) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F87171]/10 border border-[#F87171]/30 px-3.5 py-2.5 text-xs text-[#F87171]">
        <span className="truncate">{error}</span>
        <button
          type="button"
          onClick={onCancel}
          className="font-semibold underline shrink-0 cursor-pointer"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-2xl bg-[#121215] border border-[#6366F1]/40 px-3.5 py-2 transition-transform"
      style={{ transform: swipeDx < 0 ? `translateX(${Math.max(swipeDx, -80)}px)` : undefined }}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0].clientX;
      }}
      onTouchMove={(e) => {
        if (touchStartXRef.current === null) return;
        const dx = e.touches[0].clientX - touchStartXRef.current;
        if (dx < 0) setSwipeDx(dx);
        if (dx < -72) {
          touchStartXRef.current = null;
          handleCancel();
        }
      }}
      onTouchEnd={() => {
        touchStartXRef.current = null;
        setSwipeDx(0);
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E] animate-pulse shrink-0" />
        <span className="text-xs font-semibold text-[#FAFAFA] tabular-nums">
          {formatDuration(seconds)}
        </span>
        <span className="text-[11px] text-[#71717A] truncate">
          Swipe left or tap trash to cancel
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Discard recording"
          className="h-9 w-9 rounded-full bg-[#18181B] border border-white/[0.08] text-[#F87171] flex items-center justify-center active:scale-95 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleStopAndSend}
          aria-label="Send voice message"
          className="h-9 px-3.5 rounded-full bg-[#6366F1] text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Send</span>
        </button>
      </div>
    </div>
  );
}
