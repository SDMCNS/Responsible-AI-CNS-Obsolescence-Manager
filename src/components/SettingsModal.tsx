import { useEffect, useState } from "react";
import { HardDriveDownload, Shield, X } from "lucide-react";
import { api } from "../services/api";
import { ROLES } from "../data/frameworksAndRegs";
import type { AppSettings, BackupInfo } from "../types/cns";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (s: AppSettings) => void;
}

export function SettingsModal({ open, onClose, onSaved }: SettingsModalProps) {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setNotice(null);
    setError(null);
    api.getSettings().then(setSettings).catch((err) => setError(String(err)));
    api.listBackups().then(setBackups).catch(console.error);
  }, [open]);

  if (!open || !settings) return null;

  const save = async () => {
    setError(null);
    setNotice(null);
    try {
      const updated = await api.saveSettings({
        provider: settings.provider,
        geminiModel: settings.geminiModel,
        lmStudioUrl: settings.lmStudioUrl,
        lmStudioModel: settings.lmStudioModel,
        strictOffline: settings.strictOffline,
        activeRole: settings.activeRole,
        geminiApiKey: apiKey.trim() || undefined,
      });
      setSettings(updated);
      setApiKey("");
      setNotice(
        updated.hasGeminiKey
          ? "Settings saved securely (Gemini API key is configured)."
          : "Settings saved."
      );
      onSaved?.(updated);
    } catch (err) {
      setError(String(err));
    }
  };

  const backupNow = async () => {
    const info = await api.createBackup();
    setBackups((prev) => [info, ...prev]);
    setNotice(`Verified backup created: ${info.filename}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600" />
            AI Providers, Role & SQLite Backups
          </h2>
          <button type="button" onClick={onClose} className="text-stone-400 hover:text-stone-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-rose-900">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
              {notice}
            </div>
          )}

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Active Organisational Role (RBAC)
            </label>
            <select
              value={settings.activeRole}
              onChange={(e) => setSettings({ ...settings, activeRole: e.target.value })}
              className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-stone-700 mb-1">AI Provider</label>
            <select
              value={settings.provider}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  provider: e.target.value as AppSettings["provider"],
                })
              }
              className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
            >
              <option value="gemini">Google Gemini</option>
              <option value="lm_studio">Local LM Studio (100% Offline)</option>
            </select>
          </div>

          {settings.provider === "gemini" ? (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Gemini Model</label>
                <select
                  value={settings.geminiModel}
                  onChange={(e) => setSettings({ ...settings, geminiModel: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-stone-300 bg-white"
                >
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                  <option value="gemini-4-neon">gemini-4-neon</option>
                  <option value="gemini-4-carbon">gemini-4-carbon</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Gemini API Key (OS Keyring — {settings.hasGeminiKey ? "Configured" : "Not Set"})
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter new Gemini API key (leave blank to keep existing)"
                  className="w-full px-3 py-2 rounded border border-stone-300"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">LM Studio URL</label>
                <input
                  type="text"
                  value={settings.lmStudioUrl}
                  onChange={(e) => setSettings({ ...settings, lmStudioUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-stone-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">LM Studio Model</label>
                <input
                  type="text"
                  value={settings.lmStudioModel}
                  onChange={(e) => setSettings({ ...settings, lmStudioModel: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-stone-300"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.strictOffline}
              onChange={(e) => setSettings({ ...settings, strictOffline: e.target.checked })}
            />
            <span className="font-medium text-stone-700">
              Strict Offline Mode (force local LM Studio, block all external calls)
            </span>
          </label>

          <div className="pt-2 border-t border-stone-200 flex justify-end">
            <button
              type="button"
              onClick={save}
              className="px-4 py-2 rounded-md bg-stone-900 text-white font-medium hover:bg-stone-800"
            >
              Save Settings
            </button>
          </div>

          <div className="pt-3 border-t border-stone-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-700">
                Verified SQLite Backups (PRAGMA integrity_check)
              </span>
              <button
                type="button"
                onClick={backupNow}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-stone-300 bg-stone-50 hover:bg-stone-100 font-medium"
              >
                <HardDriveDownload className="w-3.5 h-3.5" /> Backup Now
              </button>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1">
              {backups.length === 0 ? (
                <p className="text-stone-400">No backups created yet.</p>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.filename}
                    className="flex items-center justify-between text-[11px] text-stone-600 bg-stone-50 px-2 py-1 rounded"
                  >
                    <span className="truncate">{b.filename}</span>
                    <span>{Math.round(b.sizeBytes / 1024)} KB</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
