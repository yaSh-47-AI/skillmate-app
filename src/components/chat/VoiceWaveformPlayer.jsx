import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { resolveMediaUrl } from '../../config/env.js';
import { formatDuration } from '../../utils/chatHelpers.js';

function buildWaveformBars(seedStr = '', count = 26) {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= i * 37;
    hash = Math.imul(hash, 16777619);
    const val = Math.abs(hash % 100);
    bars.push(28 + Math.round((val / 100) * 72));
  }
  return bars;
}

export function VoiceWaveformPlayer({ attachment }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Number(attachment?.duration_sec || 0));

  const src = resolveMediaUrl(attachment?.url);
  const bars = useMemo(
    () => buildWaveformBars(attachment?.url || attachment?.name || 'voice'),
    [attachment?.url, attachment?.name]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const handleSeek = (barIdx) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const ratio = (barIdx + 1) / bars.length;
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="mt-1.5 flex items-center gap-3 rounded-2xl bg-[#121215] border border-white/[0.1] px-3 py-2.5 max-w-xs">
      <audio ref={audioRef} src={src} preload="metadata" />

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        className="h-9 w-9 rounded-full bg-[#6366F1] text-white flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
      >
        {playing ? (
          <Pause className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4 ml-0.5" aria-hidden="true" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <div
          className="flex items-center gap-[2px] h-7"
          role="slider"
          aria-label="Audio playback progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
        >
          {bars.map((heightPct, idx) => {
            const filled = idx / bars.length <= progressRatio;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSeek(idx)}
                aria-label={`Seek to ${Math.round(((idx + 1) / bars.length) * 100)}%`}
                className="flex-1 h-full flex items-center justify-center cursor-pointer"
              >
                <span
                  className={`w-full rounded-full transition-colors ${
                    filled ? 'bg-[#818CF8]' : 'bg-white/[0.18]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#A1A1AA] tabular-nums">
          <span>{playing ? formatDuration(currentTime) : 'Voice clip'}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>
    </div>
  );
}
