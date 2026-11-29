// ------------------------------------------------------------------
// Settings
//
// Everything configurable in one place:
//   - language (te / hi / en)
//   - voice speed
//   - demo mode / load demo village
//   - export all data as JSON backup
//   - delete all data (with confirmation)
//   - privacy notice
//   - about & safety notice
//
// The "delete all" action is deliberately harder to tap than the
// others (a confirm dialog + a red button) to prevent accidents.
// ------------------------------------------------------------------

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import {
  db,
  getSettings,
  saveSettings,
  STORES,
  wipeAllData,
  type Settings as SettingsType,
} from '../db';
import AppHeader from '../components/AppHeader';
import AuthSheet from '../components/AuthSheet';
import Icon from '../components/Icon';
import { loadDemoVillage } from '../demo/demoVillage';
import { type AppLanguage } from '../i18n';
import { useServerCaps } from '../hooks/useServerCaps';
import { speak } from '../speech/SpeechOutput';
import { signOutAccount, useAuth } from '../store/firebaseAuth';
import { useTheme, type ThemeMode } from '../store/theme';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import type { VoiceLang } from '../voice/langs';
import { SPOKEN_LINES } from '../voice/lines';

const LANGUAGES: { code: AppLanguage; native: string; label: string }[] = [
  { code: 'te', native: 'తెలుగు', label: 'Telugu' },
  { code: 'hi', native: 'हिंदी', label: 'Hindi' },
  { code: 'en', native: 'English', label: 'English' },
];

export default function Settings() {
  const { t, i18n } = useTranslation();
  const caps = useServerCaps();
  const auth = useAuth();
  const { mode: themeMode, resolved: themeResolved, setMode: setThemeMode } = useTheme();
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);
  const [authSheetOpen, setAuthSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // -------------------- Load --------------------
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const s = await getSettings();
      setSettings(s);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Auto-dismiss toast.
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2500);
    return () => window.clearTimeout(id);
  }, [toast]);

  // -------------------- Mutations --------------------
  const update = async (patch: Partial<SettingsType>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await saveSettings(next);
    if (patch.language) {
      void i18n.changeLanguage(patch.language);
    }
  };

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    try {
      await loadDemoVillage();
      setToast(t('settings_demo_loaded'));
    } finally {
      setDemoLoading(false);
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const d = await db();
      const dump: Record<string, unknown> = { exported_at: new Date().toISOString() };
      for (const store of STORES) {
        dump[store] = await d.getAll(store as any);
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sahayak-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportLoading(false);
    }
  };

  const handleWipe = async () => {
    await wipeAllData();
    setConfirmWipeOpen(false);
    window.location.reload();
  };

  // -------------------- Render --------------------
  if (loading || !settings) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />
        <p className="text-center py-12 text-muted t-body-md">
          {t('common_loading')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header>
          <h1 className="t-headline-md text-ink">{t('settings_title')}</h1>
        </header>

        {/* -------------------- Firebase Account -------------------- */}
        <Card variant="plain" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="t-title-md text-ink flex items-center gap-2">
              <Icon name="user" size={18} />
              <span>Account</span>
            </h2>
            <span className="t-body-md text-muted">
              {auth.status === 'signed_in' ? 'Signed in' : 'Guest'}
            </span>
          </div>

          {auth.status === 'signed_in' && auth.user ? (
            <div className="space-y-3">
              <div className="rounded bg-container border border-ink/10 px-4 py-3">
                <p className="t-title-md text-ink">{auth.user.displayName}</p>
                {auth.user.email && (
                  <p className="t-body-md text-muted">{auth.user.email}</p>
                )}
              </div>
              <Button variant="outline" size="md" fullWidth onClick={() => void signOutAccount()}>
                Sign out
              </Button>
            </div>
          ) : (
            <Button variant="primary" size="md" fullWidth onClick={() => setAuthSheetOpen(true)}>
              Sign in with Email or Google
            </Button>
          )}
        </Card>

        {/* -------------------- Language -------------------- */}
        <Card variant="plain" className="space-y-3">
          <h2 className="t-title-md text-ink flex items-center gap-2">
            <Icon name="globe" size={18} />
            <span>{t('settings_language')}</span>
          </h2>
          <div className="space-y-2">
            {LANGUAGES.map((l) => {
              const active = settings.language === l.code;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => update({ language: l.code })}
                  className={[
                    'w-full flex items-center justify-between px-4 py-3 rounded border min-h-[56px] text-left transition-colors',
                    active
                      ? 'border-ink bg-sand text-ink'
                      : 'border-ink/10 bg-container text-ink hover:bg-sand/60',
                  ].join(' ')}
                >
                  <div>
                    <p className="t-title-md text-ink">{l.native}</p>
                    <p className="t-body-md text-muted">{l.label}</p>
                  </div>
                  {active && <Icon name="check" size={20} strokeWidth={2.4} />}
                </button>
              );
            })}
          </div>
        </Card>

        {/* -------------------- Theme -------------------- */}
        <Card variant="plain" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="t-title-md text-ink flex items-center gap-2">
              <Icon name={themeResolved === 'dark' ? 'moon' : 'sun'} size={18} />
              <span>Theme</span>
            </h2>
            <span className="t-body-md text-muted capitalize">{themeResolved}</span>
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="App theme">
            {(
              [
                { id: 'system', label: 'System' },
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
              ] as { id: ThemeMode; label: string }[]
            ).map((opt) => {
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setThemeMode(opt.id)}
                  className={[
                    'min-h-[56px] rounded px-3 t-label border transition-colors duration-120',
                    active
                      ? 'bg-sand text-ink border-ink'
                      : 'bg-container text-ink border-ink/10 hover:bg-sand/60',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </Card>

        {/* -------------------- Profile -------------------- */}
        <Card variant="plain" className="space-y-3">
          <label className="block space-y-1">
            <span className="t-label text-ink">{t('settings_asha_name')}</span>
            <input
              type="text"
              value={settings.asha_name}
              onChange={(e) => update({ asha_name: e.target.value })}
              className="w-full min-h-[56px] rounded-md bg-field border-[1.5px] border-outline px-4 t-body text-ink focus:border-ink"
            />
          </label>

          <label className="block space-y-1">
            <span className="t-label text-ink">{t('settings_village')}</span>
            <input
              type="text"
              value={settings.village}
              onChange={(e) => update({ village: e.target.value })}
              className="w-full min-h-[56px] rounded-md bg-field border-[1.5px] border-outline px-4 t-body text-ink focus:border-ink"
            />
          </label>
        </Card>

        {/* -------------------- Voice rate -------------------- */}
        <Card variant="plain" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="t-title-md text-ink flex items-center gap-2">
              <Icon name="volume" size={18} />
              <span>{t('settings_voice_rate')}</span>
            </h2>
            <span className="t-label text-ink tabular-nums">
              {settings.voice_rate.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min="0.6"
            max="1.2"
            step="0.1"
            value={Math.min(1.2, Math.max(0.6, settings.voice_rate))}
            onChange={(e) => update({ voice_rate: Number(e.target.value) })}
            className="w-full accent-ink"
          />
          <Button
            variant="outline"
            size="md"
            icon="volume"
            fullWidth
            onClick={() => {
              const voiceLang = (settings.language as VoiceLang) || 'hi';
              void speak(SPOKEN_LINES[voiceLang].start, voiceLang, { rate: settings.voice_rate });
            }}
          >
            Play sample
          </Button>
        </Card>

        {/* -------------------- Cloud voice & AI keys -------------------- */}
        <Card variant="plain" className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="t-title-md text-ink">
                Use cloud voice input (speech to text)
              </h2>
              <p className="t-body-md text-muted mt-0.5">
                Off by default. Sends recordings to the speech provider for better
                Indian-language transcription.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(settings.cloud_voice)}
              aria-label="Use cloud voice input (speech to text)"
              disabled={caps.loaded && !caps.stt}
              onClick={() => update({ cloud_voice: !settings.cloud_voice })}
              className={[
                'shrink-0 w-14 h-8 rounded-full transition-colors p-1 flex items-center disabled:opacity-40',
                settings.cloud_voice ? 'bg-ink justify-end' : 'bg-surface-variant justify-start',
              ].join(' ')}
            >
              <span className="h-6 w-6 rounded-full bg-field" />
            </button>
          </div>

          <p className="t-body-md text-muted">
            Spoken replies:{' '}
            {caps.loaded
              ? caps.tts
                ? 'cloud voice ready on any device'
                : 'device voices only'
              : 'checking…'}
          </p>

          {caps.loaded && !caps.stt && (
            <Notice tone="lavender" icon="info">
              Speech-to-text key not set — using browser listening only.
            </Notice>
          )}
          {caps.loaded && !caps.tts && (
            <Notice tone="lavender" icon="info">
              Cloud speaking voice not set — replies use voices installed on this
              device. Some regional voices may be missing.
            </Notice>
          )}
          {caps.loaded && !caps.llm && (
            <Notice tone="lavender" icon="info">
              LLM key not set, using offline extractor.
            </Notice>
          )}
        </Card>

        {/* -------------------- Demo mode -------------------- */}
        <Card variant="plain" className="space-y-3">
          <h2 className="t-title-md text-ink">{t('settings_demo_mode')}</h2>
          <Button
            variant="outline"
            size="md"
            fullWidth
            disabled={demoLoading}
            onClick={handleLoadDemo}
          >
            {demoLoading ? t('common_loading') : t('settings_demo_load')}
          </Button>
          <p className="t-body-md text-muted">
            Loads 12 fictional households, 3 pregnant women, 2 newborns,
            and children with vaccines due. Safe to run more than once.
          </p>
        </Card>

        {/* -------------------- Data -------------------- */}
        <Card variant="plain" className="space-y-3">
          <h2 className="t-title-md text-ink">Data &amp; reports</h2>

          <Link
            to="/report"
            className="w-full min-h-[56px] rounded-md border-[1.5px] border-ink bg-transparent text-ink inline-flex items-center justify-center gap-2 t-label hover:bg-ink/5 transition-colors"
          >
            <Icon name="chart" size={18} />
            <span>{t('report_title')}</span>
          </Link>

          <Button
            variant="outline"
            size="md"
            icon="download"
            fullWidth
            disabled={exportLoading}
            onClick={handleExport}
          >
            {exportLoading ? t('common_loading') : t('settings_export')}
          </Button>

          <Button
            variant="dangerOutline"
            size="md"
            icon="trash"
            fullWidth
            onClick={() => setConfirmWipeOpen(true)}
          >
            {t('settings_wipe')}
          </Button>
        </Card>

        {/* -------------------- Privacy -------------------- */}
        <Card variant="plain" className="space-y-2">
          <h2 className="t-title-md text-ink flex items-center gap-2">
            <Icon name="lock" size={18} />
            <span>{t('settings_privacy')}</span>
          </h2>
          <p className="t-body-md text-muted leading-relaxed">
            {t('settings_privacy_body')}
          </p>
        </Card>

        {/* -------------------- About -------------------- */}
        <Card variant="plain" className="space-y-2">
          <h2 className="t-title-md text-ink flex items-center gap-2">
            <Icon name="info" size={18} />
            <span>{t('settings_about')}</span>
          </h2>
          <p className="t-body-md text-muted leading-relaxed">
            {t('settings_about_body')}
          </p>
          <p className="t-mono text-muted pt-1">
            {t('app_name')} · v1.0 · {t('settings_notice')}
          </p>
        </Card>
      </div>

      {/* Confirm wipe dialog */}
      <BottomSheet
        open={confirmWipeOpen}
        title="Clear all data?"
        onClose={() => setConfirmWipeOpen(false)}
      >
        <div className="space-y-5">
          <p className="t-body text-muted">{t('settings_wipe_confirm')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setConfirmWipeOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => void handleWipe()}
            >
              Clear all
            </Button>
          </div>
        </div>
      </BottomSheet>

      <AuthSheet open={authSheetOpen} onClose={() => setAuthSheetOpen(false)} />

      {/* -------------------- Toast -------------------- */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40
                     bg-ink text-alabaster t-body-md px-4 py-2 rounded-full"
        >
          {toast}
        </div>
      )}
    </div>
  );
}