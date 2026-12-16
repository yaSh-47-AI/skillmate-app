import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Input } from '../ui/Input.jsx';
import { Button } from '../ui/Button.jsx';

const CHANNEL_TYPES = [
  { id: 'text', label: 'Text #', desc: 'Real-time messages, threads & polls' },
  { id: 'announcement', label: 'Announcement', desc: 'Mod-only broadcasts peers can follow' },
  { id: 'forum', label: 'Forum', desc: 'Organized posts with tags & guidelines' },
  { id: 'voice', label: 'Voice', desc: 'Live audio room with side text chat' },
  { id: 'stage', label: 'Stage', desc: 'Speakers & raise-hand audience' },
];

export function CreateChannelModal({ open, onClose, serverId, onCreated }) {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('');
  const [type, setType] = useState('text');
  const [guidelines, setGuidelines] = useState('');
  const [defaultReactionEmoji, setDefaultReactionEmoji] = useState('🔥');
  const [forumLayout, setForumLayout] = useState('list');
  const [isDiscoverable, setIsDiscoverable] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!serverId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await chatApi.createChannel(serverId, {
        name: name.trim(),
        topic: topic.trim(),
        type,
        guidelines: type === 'forum' ? guidelines.trim() : '',
        defaultReactionEmoji:
          type === 'forum' && defaultReactionEmoji.trim()
            ? defaultReactionEmoji.trim()
            : null,
        forumLayout: type === 'forum' ? forumLayout : 'list',
        isDiscoverable,
      });
      setName('');
      setTopic('');
      setGuidelines('');
      setType('text');
      onCreated?.(res.channel);
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not create channel.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Create Channel"
      subtitle="Add a text, announcement, forum, voice, or stage channel"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold tracking-wide text-[#A1A1AA] block">
            Channel type
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            {CHANNEL_TYPES.map((item) => {
              const selected = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left border active:scale-[0.99] transition cursor-pointer ${
                    selected
                      ? 'bg-[#6366F1]/15 border-[#6366F1]/45 text-[#FAFAFA]'
                      : 'bg-[#09090B] border-white/[0.08] text-[#A1A1AA]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#FAFAFA]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#71717A]">{item.desc}</p>
                  </div>
                  <span
                    className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                      selected
                        ? 'border-[#6366F1] bg-[#6366F1]'
                        : 'border-white/[0.2]'
                    }`}
                  >
                    {selected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <Input
          id="channel-name"
          label="Channel name"
          placeholder={type === 'forum' ? 'project-showcase' : 'general'}
          required
          minLength={1}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          id="channel-topic"
          label="Topic (optional)"
          placeholder="Describe what belongs in this channel"
          maxLength={500}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />

        {type === 'forum' && (
          <div className="space-y-3 rounded-xl bg-[#09090B] border border-white/[0.08] p-3.5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="forum-guidelines"
                className="text-xs font-semibold text-[#A1A1AA]"
              >
                Posting Guidelines
              </label>
              <textarea
                id="forum-guidelines"
                rows={2}
                maxLength={2000}
                value={guidelines}
                onChange={(e) => setGuidelines(e.target.value)}
                placeholder="Include a clear title, demo link, and what feedback you want."
                className="studio-input w-full rounded-xl bg-[#121215] border border-white/[0.08] px-3 py-2 text-xs text-[#FAFAFA] placeholder:text-[#71717A] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Input
                id="forum-emoji"
                label="Default reaction"
                maxLength={16}
                value={defaultReactionEmoji}
                onChange={(e) => setDefaultReactionEmoji(e.target.value)}
              />
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#A1A1AA]">
                  Default layout
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#121215] border border-white/[0.08] min-h-[44px]">
                  {['list', 'gallery'].map((lay) => (
                    <button
                      key={lay}
                      type="button"
                      onClick={() => setForumLayout(lay)}
                      className={`rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        forumLayout === lay
                          ? 'bg-[#6366F1] text-white'
                          : 'text-[#A1A1AA]'
                      }`}
                    >
                      {lay}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-2.5 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-[#FAFAFA]">
              Public preview if server is discoverable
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
            Create Channel
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
