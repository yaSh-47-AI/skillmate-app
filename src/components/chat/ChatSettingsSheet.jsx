import { Bell, Volume2 } from 'lucide-react';
import { useSocket } from '../../context/SocketContext.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';

export function ChatSettingsSheet({ open, onClose }) {
  const { chatPrefs, updateChatPrefs } = useSocket();

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Chat Settings"
      subtitle="Control Text-to-Speech playback and reaction alerts"
    >
      <div className="space-y-3">
        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 cursor-pointer">
          <div className="flex items-start gap-2.5">
            <Volume2 className="h-4 w-4 text-[#818CF8] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[#FAFAFA]">
                Text-to-Speech (/tts) Playback
              </p>
              <p className="text-[11px] text-[#71717A]">
                Read incoming /tts messages aloud automatically
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(chatPrefs?.ttsEnabled)}
            onChange={(e) => updateChatPrefs({ ttsEnabled: e.target.checked })}
            className="h-4 w-4 accent-[#6366F1]"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 cursor-pointer">
          <div className="flex items-start gap-2.5">
            <Bell className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[#FAFAFA]">
                Reaction Notifications
              </p>
              <p className="text-[11px] text-[#71717A]">
                Notify me when peers react to my messages
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(chatPrefs?.reactionNotificationsEnabled)}
            onChange={(e) =>
              updateChatPrefs({ reactionNotificationsEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-[#6366F1]"
          />
        </label>
      </div>
    </BottomSheet>
  );
}
