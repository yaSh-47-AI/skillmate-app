import { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '../../config/env.js';
import { BottomSheet } from '../ui/BottomSheet.jsx';

const ALIAS_MAP = {
  lol: ['gg', 'nice', '100', 'win'],
  haha: ['gg', 'nice', '100'],
  thanks: ['100', 'gg', 'ship'],
  ty: ['100', 'gg'],
  awesome: ['100', 'ship', 'gg'],
  fire: ['100', 'ship'],
  error: ['bug', 'debug', 'fix'],
  crash: ['bug', 'debug'],
};

export function matchStickersForInput(stickers = [], draft = '') {
  const clean = draft.trim().toLowerCase();
  if (!clean || clean.length > 40 || stickers.length === 0) return [];
  const words = clean.split(/\s+/).filter(Boolean);
  const expanded = new Set(words);
  for (const w of words) {
    for (const alias of ALIAS_MAP[w] || []) {
      expanded.add(alias);
    }
  }

  return stickers.filter((s) => {
    const name = (s.name || '').toLowerCase();
    const kws = (s.keywords || []).map((k) => String(k).toLowerCase());
    for (const token of expanded) {
      if (token.length < 2) continue;
      if (name.includes(token)) return true;
      if (kws.some((k) => k.includes(token) || token.includes(k))) return true;
    }
    return false;
  });
}

export function StickerSuggestionStrip({ stickers = [], onSelect }) {
  if (!stickers || stickers.length === 0) return null;

  return (
    <div className="px-3 py-1.5 border-t border-white/[0.08] bg-[#121215]/95 flex items-center gap-2 overflow-x-auto no-scrollbar">
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#818CF8] shrink-0">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span>Stickers</span>
      </span>
      {stickers.slice(0, 8).map((st) => (
        <button
          key={st.id}
          type="button"
          onClick={() => onSelect?.(st)}
          title={st.name}
          className="shrink-0 h-11 w-11 rounded-xl bg-[#09090B] border border-white/[0.08] hover:border-[#6366F1]/50 p-1 flex items-center justify-center active:scale-90 transition cursor-pointer"
        >
          <img
            src={resolveMediaUrl(st.imageUrl)}
            alt={st.name}
            className="h-full w-full object-contain rounded-lg"
          />
        </button>
      ))}
    </div>
  );
}

export function StickerPickerSheet({
  open,
  onClose,
  stickers = [],
  serverName = '',
  onSelectSticker,
}) {
  const [tab, setTab] = useState('all'); // 'all' | 'server' | 'default'
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return stickers.filter((s) => {
      if (tab === 'server' && !s.serverId) return false;
      if (tab === 'default' && s.serverId) return false;
      if (!query) return true;
      const hay = `${s.name} ${(s.keywords || []).join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }, [stickers, tab, q]);

  const hasServerStickers = stickers.some((s) => Boolean(s.serverId));

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Stickers"
      subtitle="Tap a sticker to send immediately"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-full bg-[#09090B] border border-white/[0.08] px-3 min-h-[40px]">
          <Search className="h-4 w-4 text-[#71717A] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search stickers (gg, ship, debug)…"
            aria-label="Search stickers"
            className="flex-1 min-w-0 bg-transparent text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            ...(hasServerStickers
              ? [{ id: 'server', label: serverName || 'Server' }]
              : []),
            { id: 'default', label: 'Default' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                tab === item.id
                  ? 'bg-[#6366F1] text-white'
                  : 'bg-[#09090B] border border-white/[0.08] text-[#A1A1AA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="text-xs text-[#A1A1AA] py-6 text-center">
            No matching stickers found.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {filtered.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  onSelectSticker?.(st);
                  onClose?.();
                }}
                className="rounded-2xl bg-[#09090B] border border-white/[0.08] hover:border-[#6366F1]/50 p-2.5 flex flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
              >
                <img
                  src={resolveMediaUrl(st.imageUrl)}
                  alt={st.name}
                  className="h-16 w-16 object-contain"
                />
                <span className="text-[11px] font-medium text-[#A1A1AA] truncate w-full text-center">
                  {st.name}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
