// ------------------------------------------------------------------
// ReviewVisit
//
// The safety-check + save screen. This is where the whole point of
// ASHA Voice comes together:
//
//   1. Reads the pending extraction from sessionStorage (written by
//      RecordVisit).
//   2. Renders the ReviewCard so the ASHA can confirm or fix fields.
//   3. Runs the DETERMINISTIC danger sign engine in the browser.
//      If the LLM was unavailable, ALSO runs the keyword fallback
//      and merges the two results so nothing is missed.
//   4. Shows the AlertPanel (RED / AMBER / GREEN) with reasons and
//      sources.
//   5. On RED, lets the ASHA create a referral slip (written to
//      IndexedDB) and call 108 / PHC.
//   6. On Save, writes the visit + optional referral, then asks the
//      AI for a short warm family message, reads it aloud in the
//      chosen language, and offers WhatsApp / Copy actions.
//
// The engine runs BEFORE the family message so that if the network
// is down, the ASHA still sees the safety check and can act.
// ------------------------------------------------------------------

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader, { readStoredVoiceLang } from '../components/AppHeader';
import Icon from '../components/Icon';
import { notifyInAppAlertChanged } from '../components/InAppAlertBanner';
import ReviewCard from '../components/ReviewCard';
import AlertPanel from '../components/AlertPanel';
import { aiUnavailableNotice, evaluate, keywordFallback, mergeResults, type Result } from '../rules/engine';
import { familyMessage } from '../ai/client';
import {
  uid,
  put,
  get,
  getSettings,
  type Person,
  type Visit,
  type Referral,
  type Settings,
} from '../db';
import { SPEECH_LOCALE, type AppLanguage } from '../i18n';
import type { Extraction } from '../ai/schemas';
import type { Lang } from '../rules/dangerSigns';
import { useServerCaps } from '../hooks/useServerCaps';
import { syncPending } from '../store/syncQueue';
import { buildConfirmedVoiceVisit, saveConfirmedVisit } from '../store/voiceVisits';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';

type Pending = {
  extraction: Extraction;
  transcript: string;
  person_id: string;
  visit_type: Extraction['visit_type'];
  usedFallback: boolean;
};

type SavedState = {
  visitId: string;
  referralId?: string;
  message: string;
};

export default function ReviewVisit() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const caps = useServerCaps();

  const lang = ((i18n.language as AppLanguage) || 'en') as Lang;

  const [pending, setPending] = useState<Pending | null>(null);
  const [extraction, setExtraction] = useState<Extraction | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [saved, setSaved] = useState<SavedState | null>(null);
  const [saving, setSaving] = useState(false);

  // -------------------- Load the pending extraction --------------------
  useEffect(() => {
    const raw = sessionStorage.getItem('pending_extraction');
    if (!raw) {
      navigate('/', { replace: true });
      return;
    }
    try {
      const p = JSON.parse(raw) as Pending;
      setPending(p);
      setExtraction(p.extraction);
      void (async () => {
        const [pers, s] = await Promise.all([
          p.person_id ? get<Person>('persons', p.person_id) : Promise.resolve(undefined),
          getSettings(),
        ]);
        setPerson(pers ?? null);
        setSettings(s);
      })();
    } catch {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  // -------------------- Compute the safety result --------------------
  useEffect(() => {
    if (!extraction || !pending) return;

    const ctx = person
      ? {
          category: person.category,
          age_days: person.dob
            ? Math.max(
                0,
                Math.floor(
                  (Date.now() - new Date(person.dob).getTime()) / 86400000,
                ),
              )
            : undefined,
          gestational_weeks: person.lmp
            ? Math.max(
                0,
                Math.floor(
                  (Date.now() - new Date(person.lmp).getTime()) / (7 * 86400000),
                ),
              )
            : undefined,
          birth_weight_g: person.birth_weight_g,
        }
      : {};

    const ruleResult = evaluate(extraction, ctx);
    const empty = { level: 'green' as const, triggers: [] };
    const kwResult = pending.usedFallback ? keywordFallback(pending.transcript) : empty;
    const notice = pending.usedFallback ? aiUnavailableNotice() : empty;

    setResult(mergeResults(ruleResult, kwResult, notice));
  }, [extraction, person, pending, lang]);

  // -------------------- Save the visit + referral --------------------
  const handleSave = async () => {
    if (!extraction || !result || !pending) return;
    setSaving(true);
    try {
      const visitId = uid();
      const today = new Date().toISOString().slice(0, 10);

      const visit: Visit = {
        id: visitId,
        person_id: pending.person_id || '',
        type: pending.visit_type,
        date: today,
        transcript: pending.transcript,
        extraction,
        alert_level: result.level,
        triggers: result.triggers,
        confirmed_by_asha: true,
        created_offline: !navigator.onLine,
      };
      await put('visits', visit);

      // Mirror into VisitsToday queue so Home counts and Visits tab stay in sync
      const enrichedExtraction: Extraction =
        person?.name && !extraction.patient_name.trim()
          ? { ...extraction, patient_name: person.name }
          : extraction;
      await saveConfirmedVisit(
        buildConfirmedVoiceVisit({
          extraction: enrichedExtraction,
          language: readStoredVoiceLang(),
          safetyResult: result,
          confirmed: true,
        }),
      );
      void syncPending();

      // Referral slip on RED.
      let referralId: string | undefined;
      if (result.level === 'red' && pending.person_id) {
        referralId = uid();
        const referral: Referral = {
          id: referralId,
          person_id: pending.person_id,
          visit_id: visitId,
          facility: settings?.village ? `PHC ${settings.village}` : 'PHC',
          reason: result.triggers.map((trg) => trg.label.en).join(', '),
          status: 'Pending',
          history: [{ at: Date.now(), status: 'Pending' }],
        };
        await put('referrals', referral);
        notifyInAppAlertChanged();
      }

      // Family message — English reasons help the LLM even if the
      // ASHA's UI is in Telugu, because we ask the LLM to reply in
      // the chosen language anyway.
      const message = await familyMessage({
        person_name: person?.name ?? '',
        visit_type: pending.visit_type,
        alert_level: result.level,
        reasons: result.triggers.map((trg) => trg.reason.en),
        language: (settings?.language as AppLanguage) || lang,
      });

      setSaved({ visitId, referralId, message });
      sessionStorage.removeItem('pending_extraction');
    } finally {
      setSaving(false);
    }
  };

  // -------------------- Actions for the saved card --------------------
  const speakMessage = () => {
    if (!saved?.message) return;
    try {
      const u = new SpeechSynthesisUtterance(saved.message);
      u.lang = SPEECH_LOCALE[(settings?.language as AppLanguage) || lang];
      u.rate = settings?.voice_rate ?? 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      // Speech synthesis may be unavailable in some browsers.
    }
  };

  const copyMessage = async () => {
    if (!saved?.message) return;
    try {
      await navigator.clipboard.writeText(saved.message);
    } catch {
      // ignore
    }
  };

  const whatsappHref = useMemo(() => {
    if (!saved?.message) return '#';
    return `https://wa.me/?text=${encodeURIComponent(saved.message)}`;
  }, [saved?.message]);

  // -------------------- Render guards --------------------
  if (!pending || !extraction || !result) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />
        <div className="text-center py-12 text-muted t-body-md">
          {t('common_loading')}
        </div>
      </div>
    );
  }

  // ================================================================
  // RENDER: saved state
  // ================================================================
  if (saved) {
    return (
      <div className="flex-1 flex flex-col">
        <AppHeader />

        <div className="flex-1 py-5 space-y-4">
          <header>
            <h1 className="t-headline-md text-ink inline-flex items-center gap-2">
              <span className="h-8 w-8 rounded-full bg-safe text-white inline-flex items-center justify-center">
                <Icon name="check" size={18} strokeWidth={2.5} />
              </span>
              <span>{t('saved')}</span>
            </h1>
            {person && (
              <p className="t-body-md text-muted mt-1">{person.name}</p>
            )}
          </header>

          {saved.referralId && (
            <Notice tone="warn" icon="fileText">
              {t('referral_created')}
            </Notice>
          )}

          <Card variant="plain" className="space-y-3">
            <div>
              <h2 className="t-title-md text-ink">{t('family_message')}</h2>
              <p className="text-[12px] text-muted mt-0.5">
                {t('family_message_hint')}
              </p>
            </div>
            <p className="t-body text-ink leading-relaxed whitespace-pre-wrap">
              {saved.message}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="primary" size="md" icon="volume" onClick={speakMessage}>
                {t('play_aloud')}
              </Button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[56px] px-4 rounded-md border-[1.5px] border-ink text-ink t-label inline-flex items-center gap-2 hover:bg-ink/5 transition-colors"
              >
                <Icon name="chat" size={18} />
                <span>{t('share_whatsapp')}</span>
              </a>

              <Button variant="outline" size="md" icon="clipboard" onClick={copyMessage}>
                {t('copy')}
              </Button>
            </div>
          </Card>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => navigate('/visits')}
          >
            {t('common_done')}
          </Button>

          <p className="text-center text-[12px] text-muted">
            {t('settings_notice')}
          </p>
        </div>
      </div>
    );
  }

  // ================================================================
  // RENDER: review + alert + save
  // ================================================================
  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />

      <div className="flex-1 py-5 space-y-4">
        <header className="space-y-2">
          <h1 className="t-headline-md text-ink">
            {person?.name || t('review_title')}
          </h1>
          {person?.category && (
            <p className="t-body-md text-muted">{person.category}</p>
          )}
          {caps.loaded && !caps.llm && (
            <Notice tone="lavender" icon="info">
              LLM key not set, using offline extractor
            </Notice>
          )}
        </header>

        {/* Extraction review (tap to fix) */}
        <ReviewCard
          extraction={extraction}
          lang={lang}
          onChange={setExtraction}
        />

        {/* Safety check */}
        <AlertPanel
          result={result}
          lang={lang}
          onReferral={() => {
            alert(t('create_referral'));
          }}
          phcPhone={undefined}
        />

        {/* Save */}
        <div className="space-y-2 pt-1">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={saving}
            onClick={handleSave}
          >
            {saving ? t('analysing') : t('save_and_message')}
          </Button>

          <Button
            variant="outline"
            size="md"
            fullWidth
            disabled={saving}
            onClick={() => navigate(-1)}
          >
            {t('onboarding_back')}
          </Button>
        </div>

        <p className="text-center text-[12px] text-muted">
          {t('settings_notice')}
        </p>
      </div>
    </div>
  );
}