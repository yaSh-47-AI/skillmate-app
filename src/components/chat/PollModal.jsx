import { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';

const DURATION_OPTIONS = [
  { hours: 1, label: '1 hour' },
  { hours: 6, label: '6 hours' },
  { hours: 24, label: '24 hours' },
  { hours: 72, label: '3 days' },
  { hours: 168, label: '1 week' },
];

export function PollModal({
  open,
  onClose,
  channelId = null,
  threadId = null,
  conversationId = null,
  onCreated,
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([
    { emoji: '1️⃣', label: '' },
    { emoji: '2️⃣', label: '' },
  ]);
  const [allowMultiselect, setAllowMultiselect] = useState(false);
  const [expiresInHours, setExpiresInHours] = useState(24);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const addOption = () => {
    if (options.length >= 10) return;
    setOptions((prev) => [...prev, { emoji: '', label: '' }]);
  };

  const removeOption = (index) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateOption = (index, patch) => {
    setOptions((prev) =>
      prev.map((opt, idx) => (idx === index ? { ...opt, ...patch } : opt))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanOptions = options
      .map((o) => ({
        emoji: o.emoji.trim() || null,
        label: o.label.trim(),
      }))
      .filter((o) => o.label.length > 0);

    if (!question.trim()) {
      setError('Enter a poll question.');
      return;
    }
    if (cleanOptions.length < 2) {
      setError('Provide at least 2 poll options.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        question: question.trim(),
        options: cleanOptions,
        allowMultiselect,
        expiresInHours: Number(expiresInHours),
        ...(threadId
          ? { threadId }
          : channelId
          ? { channelId }
          : { conversationId }),
      };
      const res = await chatApi.createPoll(payload);
      setQuestion('');
      setOptions([
        { emoji: '1️⃣', label: '' },
        { emoji: '2️⃣', label: '' },
      ]);
      setAllowMultiselect(false);
      setExpiresInHours(24);
      onCreated?.(res.message);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not create poll.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Create Poll"
      subtitle="Add up to 10 emoji-labeled options"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="poll-question"
          label="Question"
          placeholder="Which time works best for our study session?"
          required
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#A1A1AA]">
              Options ({options.length}/10)
            </span>
            {options.length < 10 && (
              <button
                type="button"
                onClick={addOption}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#818CF8] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add option</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={opt.emoji}
                  maxLength={8}
                  onChange={(e) => updateOption(idx, { emoji: e.target.value })}
                  placeholder="✨"
                  aria-label={`Option ${idx + 1} emoji`}
                  className="w-12 min-h-[42px] rounded-xl bg-[#09090B] border border-white/[0.08] text-center text-sm text-[#FAFAFA]"
                />
                <input
                  type="text"
                  value={opt.label}
                  maxLength={120}
                  onChange={(e) => updateOption(idx, { label: e.target.value })}
                  placeholder={`Option ${idx + 1}`}
                  aria-label={`Option ${idx + 1} text`}
                  required
                  className="studio-input flex-1 min-w-0 min-h-[42px] rounded-xl bg-[#09090B] border border-white/[0.08] focus:border-[#6366F1]/80 px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A]"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    aria-label={`Remove option ${idx + 1}`}
                    className="h-9 w-9 rounded-full text-[#71717A] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold text-[#A1A1AA] block">
            Duration
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_OPTIONS.map((d) => (
              <button
                key={d.hours}
                type="button"
                onClick={() => setExpiresInHours(d.hours)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  expiresInHours === d.hours
                    ? 'bg-[#6366F1] border-[#6366F1] text-white'
                    : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-2.5 cursor-pointer">
          <span className="text-xs font-semibold text-[#FAFAFA]">
            Allow multiple selections
          </span>
          <input
            type="checkbox"
            checked={allowMultiselect}
            onChange={(e) => setAllowMultiselect(e.target.checked)}
            className="h-4 w-4 accent-[#6366F1]"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" loading={submitting}>
            Post Poll
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
