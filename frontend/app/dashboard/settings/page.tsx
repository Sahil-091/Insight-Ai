'use client';

import { useState } from 'react';
import { useUser, useClerk } from '@clerk/nextjs';
import { useTheme } from '@/components/theme-provider';
import { useInsightAIClient } from '@/lib/api';
import { Sun, Moon, RefreshCw, Eye, EyeOff, Copy, Check } from 'lucide-react';

function SettingsSection({ title, children, cardBorder, cardBg }: { title: string; children: React.ReactNode; cardBorder: string; cardBg: string }) {
  return (
    <div className={`rounded-2xl border ${cardBorder} ${cardBg} p-5`}>
      <h3 className="font-semibold text-sm mb-4">{title}</h3>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function SettingsRow({ label, description, children, textMuted }: { label: string; description?: string; children: React.ReactNode; textMuted: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        {description && <div className={`text-xs ${textMuted} mt-0.5`}>{description}</div>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange, isDark }: { checked: boolean; onChange: () => void; isDark: boolean }) {
  return (
    <button
      onClick={onChange}
      className={`w-10 h-6 rounded-full transition-colors relative flex-shrink-0 ${
        checked ? 'bg-gradient-to-r from-indigo-500 to-purple-500' : isDark ? 'bg-slate-700' : 'bg-slate-300'
      }`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
    </button>
  );
}

export default function SettingsPage() {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useUser();
  const { signOut } = useClerk();
  const client = useInsightAIClient();

  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState('en');
  const [apiKey, setApiKey] = useState('sk-insight-a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6');
  const [showApiKey, setShowApiKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const cardBg = isDark ? 'bg-slate-900/60' : 'bg-white';
  const cardBorder = isDark ? 'border-slate-800' : 'border-slate-200';
  const selectClass = `px-3 py-2 rounded-lg border ${cardBorder} ${cardBg} text-sm`;

  function regenerateKey() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'sk-insight-';
    for (let i = 0; i < 32; i++) key += chars[Math.floor(Math.random() * chars.length)];
    setApiKey(key);
    setShowApiKey(true);
  }

  function copyKey() {
    navigator.clipboard?.writeText(apiKey).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    setDeleteError('');
    try {
      // Deletes this app's data for the user (their datasets + local user
      // row). Clerk remains the account's source of truth -- see
      // backend/app/routers/users.py's docstring for why, and what a full
      // Clerk-account deletion would additionally require.
      await client.deleteAccount();
      await signOut({ redirectUrl: '/' });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Something went wrong deleting your account.');
      setDeleting(false);
    }
  }

  const maskedKey = `${apiKey.slice(0, 11)}${'\u2022'.repeat(20)}`;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">Settings</h1>
        <p className={textMuted}>Manage your account preferences.</p>
      </div>

      <SettingsSection title="Appearance" cardBorder={cardBorder} cardBg={cardBg}>
        <SettingsRow label="Theme" description="Switch between light and dark mode" textMuted={textMuted}>
          <button onClick={toggleTheme} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${cardBorder} text-xs font-medium`}>
            {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {isDark ? 'Dark' : 'Light'}
          </button>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Notifications" cardBorder={cardBorder} cardBg={cardBg}>
        <SettingsRow label="Email notifications" description="Get notified when insights finish generating" textMuted={textMuted}>
          <Toggle checked={notifications} onChange={() => setNotifications(!notifications)} isDark={isDark} />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="Language" cardBorder={cardBorder} cardBg={cardBg}>
        <SettingsRow label="Display language" textMuted={textMuted}>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={selectClass}>
            <option value="en">English</option>
            <option value="es">Espa&ntilde;ol</option>
            <option value="fr">Fran&ccedil;ais</option>
            <option value="de">Deutsch</option>
          </select>
        </SettingsRow>
      </SettingsSection>

      <SettingsSection title="API Key" cardBorder={cardBorder} cardBg={cardBg}>
        <p className={`text-xs ${textMuted}`}>Use this key to call the Insight AI API directly from your own scripts.</p>
        <div className="flex items-center gap-2 flex-wrap">
          <code className={`flex-1 min-w-0 px-3 py-2 rounded-lg border ${cardBorder} text-xs truncate`}>{showApiKey ? apiKey : maskedKey}</code>
          <button onClick={() => setShowApiKey(!showApiKey)} className={`p-2 rounded-lg border ${cardBorder} ${textMuted}`} aria-label="Toggle key visibility">
            {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          <button onClick={copyKey} className={`p-2 rounded-lg border ${cardBorder} ${textMuted}`} aria-label="Copy key">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button onClick={regenerateKey} className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border ${cardBorder} text-xs font-medium ${textMuted}`}>
            <RefreshCw className="w-3.5 h-3.5" />
            Regenerate
          </button>
        </div>
        <p className={`text-xs ${textMuted}`}>
          This key is illustrative &mdash; there\u2019s no backend endpoint issuing/validating personal API keys yet (a real
          version needs its own table and a bearer-token auth path separate from Clerk sessions).
        </p>
      </SettingsSection>

      <SettingsSection title="Account" cardBorder={cardBorder} cardBg={cardBg}>
        <SettingsRow label="Email" textMuted={textMuted}>
          <span className={`text-sm ${textMuted}`}>{user?.primaryEmailAddress?.emailAddress ?? '\u2014'}</span>
        </SettingsRow>
        <SettingsRow label="Plan" textMuted={textMuted}>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400">Free</span>
        </SettingsRow>
      </SettingsSection>

      <div className="rounded-2xl border border-red-500/30 p-5">
        <h3 className="font-semibold text-sm text-red-400 mb-1.5">Delete Account</h3>
        <p className={`text-xs ${textMuted} mb-4`}>
          Permanently deletes your datasets and this app&rsquo;s record of your account, then signs you out. This can&rsquo;t
          be undone.
        </p>
        {deleteError && <p className="text-xs text-red-400 mb-3">{deleteError}</p>}
        {!confirmingDelete ? (
          <button
            onClick={() => setConfirmingDelete(true)}
            className="px-4 py-2 rounded-lg border border-red-500/50 text-red-400 text-sm font-medium hover:bg-red-500/10 transition-colors"
          >
            Delete Account
          </button>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm">Are you sure?</span>
            <button
              onClick={handleDeleteAccount}
              disabled={deleting}
              className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-semibold disabled:opacity-60"
            >
              {deleting ? 'Deleting\u2026' : 'Yes, delete my account'}
            </button>
            <button
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
              className={`px-3 py-1.5 rounded-lg border ${cardBorder} text-xs font-medium ${textMuted}`}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
