import { useCallback, useEffect, useId, useState } from 'react';
import { m } from 'framer-motion';
import { PRESS_TAP, SPRING_PILL } from '../../lib/motion.js';
import {
  AlertCircle,
  Check,
  ImagePlus,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { chatApi } from '../../api/chat.js';
import { resolveMediaUrl } from '../../config/env.js';
import { Avatar } from '../ui/Avatar.jsx';
import { BottomSheet } from '../ui/BottomSheet.jsx';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';

const PERM_LABELS = [
  { key: 'send_messages', label: 'Send Messages' },
  { key: 'manage_messages', label: 'Manage Messages' },
  { key: 'manage_threads', label: 'Manage Threads' },
  { key: 'manage_channels', label: 'Manage Channels' },
  { key: 'pin_messages', label: 'Pin Messages' },
  { key: 'create_announcements', label: 'Announcements' },
  { key: 'automod_bypass', label: 'Bypass AutoMod' },
];

export function ServerSettingsSheet({
  open,
  onClose,
  serverDetail,
  onServerUpdated,
  onServerDeleted,
  onStickersChanged,
}) {
  const [tab, setTab] = useState('automod'); // 'overview' | 'automod' | 'roles' | 'stickers'
  const tabLayoutId = useId();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Overview state
  const [srvName, setSrvName] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvDiscoverable, setSrvDiscoverable] = useState(false);
  const [savingSrv, setSavingSrv] = useState(false);

  // AutoMod state
  const [rules, setRules] = useState([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [ruleName, setRuleName] = useState('Keyword & Spam Filter');
  const [ruleKeywords, setRuleKeywords] = useState('');
  const [ruleSpamRate, setRuleSpamRate] = useState('6');
  const [ruleAction, setRuleAction] = useState('block');
  const [savingRule, setSavingRule] = useState(false);

  // Roles state
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleColor, setNewRoleColor] = useState('#6366F1');
  const [savingRole, setSavingRole] = useState(false);

  // Stickers state
  const [stickers, setStickers] = useState([]);
  const [stickerName, setStickerName] = useState('');
  const [stickerKeywords, setStickerKeywords] = useState('');
  const [stickerImageUrl, setStickerImageUrl] = useState('');
  const [uploadingSticker, setUploadingSticker] = useState(false);

  const server = serverDetail?.server;
  const serverId = server?.id;
  const canManageChannels =
    serverDetail?.isOwner || Boolean(serverDetail?.permissions?.manage_channels);
  const canManageMessages =
    serverDetail?.isOwner || Boolean(serverDetail?.permissions?.manage_messages);

  const loadRules = useCallback(async () => {
    if (!serverId || !canManageMessages) return;
    setLoadingRules(true);
    try {
      const res = await chatApi.listAutomodRules(serverId);
      setRules(res.rules || []);
    } catch (err) {
      setError(err.message || 'Could not load AutoMod rules.');
    } finally {
      setLoadingRules(false);
    }
  }, [serverId, canManageMessages]);

  const loadStickers = useCallback(async () => {
    if (!serverId) return;
    try {
      const res = await chatApi.listServerStickers(serverId);
      setStickers((res.stickers || []).filter((s) => s.serverId === serverId));
    } catch {
      // Non-fatal
    }
  }, [serverId]);

  useEffect(() => {
    if (!open || !server) return;
    setError('');
    setNotice('');
    setSrvName(server.name || '');
    setSrvDesc(server.description || '');
    setSrvDiscoverable(Boolean(server.isDiscoverable));
    if (!canManageChannels && canManageMessages) {
      setTab('automod');
    }
    loadRules();
    loadStickers();
  }, [open, server, canManageChannels, canManageMessages, loadRules, loadStickers]);

  if (!server) return null;

  const handleSaveOverview = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSavingSrv(true);
    try {
      const res = await chatApi.updateServer(serverId, {
        name: srvName.trim(),
        description: srvDesc.trim(),
        isDiscoverable: srvDiscoverable,
      });
      if (res?.server) {
        onServerUpdated?.(res.server);
        setNotice('Server settings saved.');
      }
    } catch (err) {
      setError(err.message || 'Could not update server.');
    } finally {
      setSavingSrv(false);
    }
  };

  const handleDeleteServer = async () => {
    setError('');
    try {
      await chatApi.deleteServer(serverId);
      onClose?.();
      onServerDeleted?.(serverId);
    } catch (err) {
      setError(err.message || 'Could not delete server.');
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    setError('');
    setSavingRule(true);
    try {
      const blockedKeywords = ruleKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const res = await chatApi.createAutomodRule(serverId, {
        name: ruleName.trim() || 'AutoMod Rule',
        blockedKeywords,
        blockSpamRate: Math.max(0, parseInt(ruleSpamRate, 10) || 0),
        action: ruleAction,
        enabled: true,
      });
      if (res?.rule) {
        setRules((prev) => [...prev, res.rule]);
        setRuleKeywords('');
        setNotice('AutoMod rule added.');
      }
    } catch (err) {
      setError(err.message || 'Could not create AutoMod rule.');
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule) => {
    try {
      const res = await chatApi.updateAutomodRule(serverId, rule.id, {
        enabled: !rule.enabled,
      });
      if (res?.rule) {
        setRules((prev) => prev.map((r) => (r.id === rule.id ? res.rule : r)));
      }
    } catch (err) {
      setError(err.message || 'Could not update rule.');
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await chatApi.deleteAutomodRule(serverId, ruleId);
      setRules((prev) => prev.filter((r) => r.id !== ruleId));
    } catch (err) {
      setError(err.message || 'Could not remove rule.');
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setSavingRole(true);
    setError('');
    try {
      await chatApi.createRole(serverId, {
        name: newRoleName.trim(),
        color: newRoleColor,
        permissions: { send_messages: true },
      });
      setNewRoleName('');
      onServerUpdated?.(server);
      setNotice('Role created.');
    } catch (err) {
      setError(err.message || 'Could not create role.');
    } finally {
      setSavingRole(false);
    }
  };

  const handleToggleRolePerm = async (role, permKey) => {
    try {
      const nextVal = !role.permissions?.[permKey];
      await chatApi.updateRole(serverId, role.id, {
        permissions: { [permKey]: nextVal },
      });
      onServerUpdated?.(server);
    } catch (err) {
      setError(err.message || 'Could not update role permissions.');
    }
  };

  const handleAssignRole = async (memberUserId, roleId) => {
    try {
      await chatApi.updateServerMember(serverId, memberUserId, {
        roleId,
        roleIds: roleId ? [roleId] : [],
      });
      onServerUpdated?.(server);
      setNotice('Member role updated.');
    } catch (err) {
      setError(err.message || 'Could not assign role.');
    }
  };

  const handleUploadStickerImage = async (file) => {
    if (!file) return;
    setUploadingSticker(true);
    setError('');
    try {
      const res = await chatApi.uploadAttachments([file]);
      const url = res?.attachments?.[0]?.url;
      if (url) setStickerImageUrl(resolveMediaUrl(url));
    } catch (err) {
      setError(err.message || 'Could not upload sticker image.');
    } finally {
      setUploadingSticker(false);
    }
  };

  const handleCreateSticker = async (e) => {
    e.preventDefault();
    if (!stickerName.trim() || !stickerImageUrl.trim()) return;
    setError('');
    try {
      const keywords = stickerKeywords
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean);
      const res = await chatApi.createServerSticker(serverId, {
        name: stickerName.trim(),
        keywords,
        imageUrl: stickerImageUrl.trim(),
      });
      if (res?.sticker) {
        setStickers((prev) => [...prev, res.sticker]);
        setStickerName('');
        setStickerKeywords('');
        setStickerImageUrl('');
        onStickersChanged?.();
        setNotice('Custom sticker added.');
      }
    } catch (err) {
      setError(err.message || 'Could not add sticker.');
    }
  };

  const handleDeleteSticker = async (stickerId) => {
    try {
      await chatApi.deleteServerSticker(serverId, stickerId);
      setStickers((prev) => prev.filter((s) => s.id !== stickerId));
      onStickersChanged?.();
    } catch (err) {
      setError(err.message || 'Could not remove sticker.');
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`${server.name} Settings`}
      subtitle="AutoMod filters, roles, stickers, and server discovery"
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            ...(canManageMessages ? [{ id: 'automod', label: 'AutoMod' }] : []),
            ...(canManageChannels ? [{ id: 'overview', label: 'Overview' }] : []),
            ...(canManageChannels ? [{ id: 'roles', label: 'Roles & Members' }] : []),
            ...(canManageChannels ? [{ id: 'stickers', label: 'Stickers' }] : []),
          ].map((item) => {
            const selected = tab === item.id;
            return (
              <m.button
                key={item.id}
                type="button"
                whileTap={PRESS_TAP}
                onClick={() => setTab(item.id)}
                className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'text-white'
                    : 'bg-[#09090B] border border-white/[0.08] text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {selected && (
                  <m.span
                    layoutId={`${tabLayoutId}-settings`}
                    transition={SPRING_PILL}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#6366F1]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </m.button>
            );
          })}
        </div>

        {notice && (
          <div className="rounded-xl bg-[#10B981]/12 border border-[#10B981]/30 px-3 py-2 text-xs text-[#10B981] flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#F87171]/10 border border-[#F87171]/25 px-3 py-2 text-xs text-[#F87171] flex items-start gap-1.5"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* AutoMod Tab */}
        {tab === 'automod' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateRule}
              className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3.5 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#818CF8]">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                <span>Add AutoMod Rule</span>
              </div>

              <Input
                id="am-name"
                label="Rule name"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                required
              />

              <Input
                id="am-keywords"
                label="Blocked keywords (comma-separated)"
                placeholder="spamword, scam, promo"
                value={ruleKeywords}
                onChange={(e) => setRuleKeywords(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  id="am-rate"
                  type="number"
                  min={0}
                  max={100}
                  label="Max msgs / 10s (0 = off)"
                  value={ruleSpamRate}
                  onChange={(e) => setRuleSpamRate(e.target.value)}
                />
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="am-action"
                    className="text-xs font-semibold text-[#A1A1AA]"
                  >
                    Action
                  </label>
                  <select
                    id="am-action"
                    value={ruleAction}
                    onChange={(e) => setRuleAction(e.target.value)}
                    className="min-h-[44px] rounded-xl bg-[#121215] border border-white/[0.08] px-3 text-xs font-semibold text-[#FAFAFA]"
                  >
                    <option value="block">Block message</option>
                    <option value="flag">Flag for review</option>
                    <option value="delete">Auto-delete</option>
                  </select>
                </div>
              </div>

              <Button type="submit" size="sm" variant="primary" loading={savingRule}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Rule</span>
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#A1A1AA]">
                Active &amp; Saved Rules ({rules.length})
              </p>
              {loadingRules ? (
                <p className="text-xs text-[#71717A]">Loading rules…</p>
              ) : rules.length === 0 ? (
                <p className="text-xs text-[#71717A]">
                  No AutoMod rules configured yet.
                </p>
              ) : (
                rules.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#FAFAFA] truncate">
                          {r.name}
                        </p>
                        <p className="text-[11px] text-[#71717A]">
                          Action: {r.action} · Rate limit:{' '}
                          {r.block_spam_rate > 0 ? `${r.block_spam_rate}/10s` : 'Off'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="checkbox"
                          checked={Boolean(r.enabled)}
                          onChange={() => handleToggleRule(r)}
                          aria-label={`Enable ${r.name}`}
                          className="h-4 w-4 accent-[#6366F1]"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(r.id)}
                          aria-label={`Delete ${r.name}`}
                          className="h-7 w-7 rounded-full text-[#71717A] hover:text-[#F87171] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    {r.blocked_keywords?.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {r.blocked_keywords.map((kw, i) => (
                          <span
                            key={`${kw}-${i}`}
                            className="rounded-full bg-[#18181B] border border-white/[0.08] px-2 py-0.5 text-[10px] text-[#F87171]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Overview Tab */}
        {tab === 'overview' && (
          <form onSubmit={handleSaveOverview} className="space-y-4">
            <Input
              id="srv-edit-name"
              label="Server name"
              required
              value={srvName}
              onChange={(e) => setSrvName(e.target.value)}
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="srv-edit-desc"
                className="text-xs font-semibold text-[#A1A1AA]"
              >
                Description
              </label>
              <textarea
                id="srv-edit-desc"
                rows={3}
                maxLength={500}
                value={srvDesc}
                onChange={(e) => setSrvDesc(e.target.value)}
                className="studio-input w-full rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-2.5 text-sm text-[#FAFAFA] resize-none"
              />
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#09090B] border border-white/[0.08] px-3.5 py-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[#FAFAFA]">
                  Discoverable Community
                </p>
                <p className="text-[11px] text-[#71717A]">
                  Allow peers to find and preview public channels
                </p>
              </div>
              <input
                type="checkbox"
                checked={srvDiscoverable}
                onChange={(e) => setSrvDiscoverable(e.target.checked)}
                className="h-4 w-4 accent-[#6366F1]"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-2">
              {serverDetail?.isOwner ? (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={handleDeleteServer}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete Server</span>
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" size="sm" variant="primary" loading={savingSrv}>
                Save Changes
              </Button>
            </div>
          </form>
        )}

        {/* Roles & Members Tab */}
        {tab === 'roles' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateRole} className="flex items-end gap-2">
              <Input
                id="new-role-name"
                label="New role name"
                placeholder="Study Lead"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                className="flex-1"
              />
              <input
                type="color"
                value={newRoleColor}
                onChange={(e) => setNewRoleColor(e.target.value)}
                aria-label="Role color"
                className="h-11 w-11 rounded-xl bg-[#09090B] border border-white/[0.08] p-1 cursor-pointer"
              />
              <Button type="submit" size="md" variant="primary" loading={savingRole}>
                Add
              </Button>
            </form>

            <div className="space-y-2.5">
              {(serverDetail?.roles || []).map((role) => (
                <div
                  key={role.id}
                  className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: role.color || '#FAFAFA' }}
                    >
                      {role.name}
                    </span>
                    {!role.is_default && (
                      <button
                        type="button"
                        onClick={async () => {
                          await chatApi.deleteRole(serverId, role.id);
                          onServerUpdated?.(server);
                        }}
                        className="text-[11px] text-[#F87171] cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PERM_LABELS.map((p) => {
                      const active = Boolean(role.permissions?.[p.key]);
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => handleToggleRolePerm(role, p.key)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#6366F1]/20 border-[#6366F1]/45 text-[#818CF8]'
                              : 'bg-[#121215] border-white/[0.08] text-[#71717A]'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Members ({serverDetail?.members?.length || 0})</span>
              </p>
              {(serverDetail?.members || []).map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#09090B] border border-white/[0.08] px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar
                      name={m.fullName}
                      src={m.avatarUrl}
                      online={m.isOnline}
                      size="sm"
                    />
                    <span className="text-xs font-medium text-[#FAFAFA] truncate">
                      {m.fullName}
                    </span>
                  </div>
                  <select
                    value={m.roleId || ''}
                    onChange={(e) => handleAssignRole(m.userId, e.target.value || null)}
                    aria-label={`Assign role to ${m.fullName}`}
                    className="rounded-lg bg-[#121215] border border-white/[0.08] px-2 py-1 text-[11px] text-[#FAFAFA]"
                  >
                    {(serverDetail?.roles || []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stickers Tab */}
        {tab === 'stickers' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateSticker}
              className="rounded-xl bg-[#09090B] border border-white/[0.08] p-3.5 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#818CF8]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Add Custom Server Sticker</span>
              </div>
              <Input
                id="st-name"
                label="Sticker name"
                placeholder="LGTM"
                required
                value={stickerName}
                onChange={(e) => setStickerName(e.target.value)}
              />
              <Input
                id="st-keywords"
                label="Suggestion keywords (comma-separated)"
                placeholder="lgtm, approved, thanks"
                value={stickerKeywords}
                onChange={(e) => setStickerKeywords(e.target.value)}
              />
              <div className="flex items-end gap-2">
                <Input
                  id="st-url"
                  label="Image URL (or upload)"
                  placeholder="https://…"
                  required
                  value={stickerImageUrl}
                  onChange={(e) => setStickerImageUrl(e.target.value)}
                  className="flex-1"
                />
                <label className="h-11 px-3 rounded-xl bg-[#18181B] border border-white/[0.08] text-xs font-medium text-[#FAFAFA] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <ImagePlus className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
                  <span>{uploadingSticker ? '…' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/webp,image/gif,image/jpeg"
                    onChange={(e) => handleUploadStickerImage(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
              </div>
              <Button type="submit" size="sm" variant="primary">
                Add Sticker
              </Button>
            </form>

            {stickers.length === 0 ? (
              <p className="text-xs text-[#71717A] text-center py-3">
                No custom server stickers yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {stickers.map((st) => (
                  <div
                    key={st.id}
                    className="relative rounded-xl bg-[#09090B] border border-white/[0.08] p-2 flex flex-col items-center gap-1"
                  >
                    <button
                      type="button"
                      onClick={() => handleDeleteSticker(st.id)}
                      aria-label={`Delete ${st.name}`}
                      className="absolute top-1 right-1 h-6 w-6 rounded-full bg-[#121215] text-[#F87171] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <img
                      src={resolveMediaUrl(st.imageUrl)}
                      alt={st.name}
                      className="h-14 w-14 object-contain"
                    />
                    <span className="text-[11px] text-[#FAFAFA] truncate w-full text-center">
                      {st.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
