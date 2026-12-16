import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';

export function CreateServerModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await chatApi.createServer({
        name: name.trim(),
        description: description.trim(),
        isDiscoverable,
      });
      setName('');
      setDescription('');
      onCreated?.(res);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not create server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Create Community Server"
      subtitle="Build a dedicated space with channels, threads, forums, and voice rooms"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="server-name"
          label="Server name"
          placeholder="React & Design Builders"
          required
          minLength={2}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="server-desc"
            className="text-xs font-semibold tracking-wide text-[#A1A1AA]"
          >
            Description
          </label>
          <textarea
            id="server-desc"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What peers collaborate on in this server…"
            className="studio-input w-full rounded-xl bg-[#09090B] border border-white/[0.08] focus:border-[#6366F1]/80 px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] resize-none transition-colors"
          />
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-[#FAFAFA]">
              List in Discover Communities
            </p>
            <p className="text-[11px] text-[#71717A]">
              Let other students browse and join this server
            </p>
          </div>
          <input
            type="checkbox"
            checked={isDiscoverable}
            onChange={(e) => setIsDiscoverable(e.target.checked)}
            className="h-4 w-4 accent-[#6366F1]"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3.5 py-2.5 text-xs text-[#F87171]"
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
            Create Server
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
