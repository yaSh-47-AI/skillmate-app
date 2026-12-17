import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { PRESS_TAP_ICON, TRANSITION_FAST_EXIT, TRANSITION_VIEW } from '../../lib/motion.js';
import {
  ArrowUp,
  BarChart3,
  FileText,
  Mic,
  Paperclip,
  Smile,
  Volume2,
  X,
} from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { formatBytes } from '../../utils/chatHelpers.js';
import {
  StickerSuggestionStrip,
  matchStickersForInput,
} from './StickerControls.jsx';
import { VoiceRecorderBar } from './VoiceRecorderBar.jsx';

const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,audio/*';

export function RichComposer({
  placeholder = 'Write a message…',
  stickers = [],
  draft,
  onDraftChange,
  onSendPayload,
  onOpenStickerPicker,
  onOpenPollModal,
  onError,
  sending = false,
}) {
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef(null);

  const isTtsCommand = /^\/tts\s+/i.test(draft);
  const matchedStickers = useMemo(
    () => matchStickersForInput(stickers, draft),
    [stickers, draft]
  );

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const valid = [];
    for (const file of incoming) {
      if (file.size > MAX_BYTES) {
        onError?.(`"${file.name}" exceeds the 25MB limit.`);
        continue;
      }
      valid.push({
        file,
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        previewUrl: file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : null,
      });
    }
    setQueuedFiles((prev) => [...prev, ...valid].slice(0, 5));
  };

  const removeQueuedFile = (id) => {
    setQueuedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (sending || uploading) return;

    const rawText = draft.trim();
    if (!rawText && queuedFiles.length === 0) return;

    let cleanContent = rawText;
    let isTts = false;
    if (/^\/tts\s+/i.test(rawText)) {
      isTts = true;
      cleanContent = rawText.replace(/^\/tts\s+/i, '').trim();
      if (!cleanContent && queuedFiles.length === 0) {
        onError?.('Type a message after /tts');
        return;
      }
    }

    let uploadedAttachments = [];
    if (queuedFiles.length > 0) {
      setUploading(true);
      setUploadProgress(15);
      try {
        const res = await chatApi.uploadAttachments(
          queuedFiles.map((q) => q.file),
          { onProgress: setUploadProgress }
        );
        uploadedAttachments = res.attachments || [];
      } catch (err) {
        onError?.(err.message || 'Attachment upload failed.');
        setUploading(false);
        setUploadProgress(0);
        return;
      } finally {
        setUploading(false);
        setUploadProgress(0);
      }
    }

    queuedFiles.forEach((q) => {
      if (q.previewUrl) URL.revokeObjectURL(q.previewUrl);
    });
    setQueuedFiles([]);
    await onSendPayload?.({
      content: cleanContent,
      isTts,
      attachments: uploadedAttachments,
    });
  };

  const handleSendSticker = async (sticker) => {
    if (!sticker || sending || uploading) return;
    await onSendPayload?.({
      content: '',
      stickerId: sticker.id,
      clearDraft: true,
    });
  };

  const handleSendVoiceClip = async (voiceFile, durationSec) => {
    setRecordingVoice(false);
    setUploading(true);
    setUploadProgress(20);
    try {
      const res = await chatApi.uploadAttachments([voiceFile], {
        durationSec,
        onProgress: setUploadProgress,
      });
      await onSendPayload?.({
        content: '',
        attachments: res.attachments || [],
      });
    } catch (err) {
      onError?.(err.message || 'Could not upload voice message.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
      handleSubmit();
    }
  };

  return (
    <div
      className={`shrink-0 surface-frosted border-x-0 border-b-0 transition-colors ${
        dragOver ? 'border-t-[#6366F1]' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        addFiles(e.dataTransfer.files);
      }}
    >
      {/* Automatic Sticker Suggestion Strip */}
      {!recordingVoice && (
        <StickerSuggestionStrip
          stickers={matchedStickers}
          onSelect={handleSendSticker}
        />
      )}

      {/* Upload Progress Bar (GPU scaleX transform) */}
      {uploading && (
        <div className="px-3.5 pt-2">
          <div className="flex items-center justify-between text-[11px] text-[#818CF8] mb-1">
            <span>Uploading media…</span>
            <span className="tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#121215] overflow-hidden">
            <m.div
              className="h-full w-full origin-left bg-[#6366F1]"
              initial={{ scaleX: 0.1 }}
              animate={{
                scaleX: Math.max(0.08, Math.min(1, Number(uploadProgress || 0) / 100)),
              }}
              transition={TRANSITION_VIEW}
            />
          </div>
        </div>
      )}

      {/* Queued Attachment Previews */}
      {queuedFiles.length > 0 && (
        <div className="px-3 pt-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {queuedFiles.map((q) => (
            <div
              key={q.id}
              className="relative shrink-0 rounded-xl bg-[#121215] border border-white/[0.1] p-1.5 flex items-center gap-2 max-w-[180px]"
            >
              {q.previewUrl ? (
                <img
                  src={q.previewUrl}
                  alt={q.file.name}
                  className="h-10 w-10 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="h-10 w-10 rounded-lg bg-[#6366F1]/15 text-[#818CF8] flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0 pr-5">
                <p className="text-[11px] font-medium text-[#FAFAFA] truncate">
                  {q.file.name}
                </p>
                <p className="text-[10px] text-[#71717A] tabular-nums">
                  {formatBytes(q.file.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeQueuedFile(q.id)}
                aria-label={`Remove ${q.file.name}`}
                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-[#09090B] text-[#A1A1AA] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer Row or Voice Recorder */}
      <div className="px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] max-w-2xl mx-auto">
        <AnimatePresence mode="wait" initial={false}>
          {recordingVoice ? (
            <m.div
              key="voice-recorder-mode"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0, transition: TRANSITION_VIEW }}
              exit={{ opacity: 0, y: 6, transition: TRANSITION_FAST_EXIT }}
            >
              <VoiceRecorderBar
                onCancel={() => setRecordingVoice(false)}
                onSendVoice={handleSendVoiceClip}
              />
            </m.div>
          ) : (
            <m.form
              key="text-composer-mode"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: TRANSITION_VIEW }}
              exit={{ opacity: 0, y: 4, transition: TRANSITION_FAST_EXIT }}
              onSubmit={handleSubmit}
              className="space-y-2"
            >
              {isTtsCommand && (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#6366F1]/15 border border-[#6366F1]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#818CF8]">
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                  <span>/tts voice broadcast active</span>
                </div>
              )}

              <div className="flex items-end gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ALLOWED_ACCEPT}
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="sr-only"
                />

                <m.button
                  type="button"
                  whileTap={PRESS_TAP_ICON}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach image, video, or PDF"
                  title="Attach media or PDF"
                  className="h-10 w-10 shrink-0 rounded-full bg-[#121215] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                </m.button>

                <m.button
                  type="button"
                  whileTap={PRESS_TAP_ICON}
                  onClick={onOpenPollModal}
                  aria-label="Create poll"
                  title="Create Poll"
                  className="h-10 w-10 shrink-0 rounded-full bg-[#121215] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </m.button>

                <div className="flex-1 min-w-0 flex items-end rounded-2xl bg-[#121215] border border-white/[0.08] focus-within:border-[#6366F1]/80 px-3 py-1.5 transition-colors">
                  <textarea
                    rows={1}
                    maxLength={4000}
                    value={draft}
                    onChange={onDraftChange}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    className="flex-1 min-w-0 max-h-28 bg-transparent text-[15px] text-[#FAFAFA] placeholder:text-[#71717A] resize-none leading-snug py-1 focus:outline-none"
                  />
                  <m.button
                    type="button"
                    whileTap={PRESS_TAP_ICON}
                    onClick={onOpenStickerPicker}
                    aria-label="Open stickers"
                    title="Stickers"
                    className="h-8 w-8 shrink-0 rounded-full text-[#A1A1AA] hover:text-[#818CF8] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Smile className="h-4 w-4" aria-hidden="true" />
                  </m.button>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  {draft.trim() || queuedFiles.length > 0 ? (
                    <m.button
                      key="composer-send-btn"
                      type="submit"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1, transition: { duration: 0.12 } }}
                      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.1 } }}
                      whileTap={PRESS_TAP_ICON}
                      disabled={sending || uploading}
                      aria-label="Send message"
                      className="h-10 w-10 shrink-0 rounded-full bg-[#6366F1] text-white hover:bg-[#4F46E5] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowUp className="h-5 w-5 stroke-[2.2]" aria-hidden="true" />
                    </m.button>
                  ) : (
                    <m.button
                      key="composer-mic-btn"
                      type="button"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1, transition: { duration: 0.12 } }}
                      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.1 } }}
                      whileTap={PRESS_TAP_ICON}
                      onClick={() => setRecordingVoice(true)}
                      aria-label="Record voice message"
                      title="Record Voice Message"
                      className="h-10 w-10 shrink-0 rounded-full bg-[#18181B] border border-white/[0.1] text-[#818CF8] hover:bg-[#6366F1] hover:text-white transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                    </m.button>
                  )}
                </AnimatePresence>
              </div>
            </m.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
