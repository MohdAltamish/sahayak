// ------------------------------------------------------------------
// RecordVisit — structured visit form + voice / demo transcripts
//
// Steps on this screen:
//   1. Pick (or confirm) the person, or add a new one inline
//   2. Pick the visit type with large CareClose cards
//   3. Speak with the mic OR type OR choose a demo transcript
//   4. Tap Review -> next screen runs extraction + safety rules
// ------------------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

import AppHeader, { readStoredVoiceLang } from '../components/AppHeader';
import Icon, { type IconName } from '../components/Icon';
import PersonForm from '../components/PersonForm';
import { all, put, type Person } from '../db';
import { extractVisit } from '../ai/client';
import { DEMO_TRANSCRIPTS } from '../demo/demoTranscripts';
import { useServerCaps } from '../hooks/useServerCaps';
import { VISIT_TYPE_LABELS, type VisitType } from '../rules/vocabulary';
import { WebSpeechInput, type SpeechErrorReason } from '../speech/WebSpeechInput';
import { Button } from '../ui/Button';
import { Card, VISIT_CARD_BG } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { toUiLang, type VoiceLang } from '../voice/langs';

function actionToVisitType(action: string | null): VisitType {
  switch (action) {
    case 'anc':
      return 'anc';
    case 'newborn':
      return 'newborn';
    case 'postnatal':
      return 'postnatal';
    case 'child':
      return 'child';
    default:
      return 'other';
  }
}

const VISIT_TYPE_ICONS: Record<VisitType, IconName> = {
  anc: 'activity',
  postnatal: 'user',
  newborn: 'users',
  child: 'users',
  other: 'clipboard',
};

export default function RecordVisit() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const caps = useServerCaps();

  const [voiceLang, setVoiceLang] = useState<VoiceLang>(() => readStoredVoiceLang());
  const uiLang = toUiLang(voiceLang);

  const [persons, setPersons] = useState<Person[]>([]);
  const [personId, setPersonId] = useState<string>(search.get('person_id') || '');
  const [visitType, setVisitType] = useState<VisitType>(
    actionToVisitType(search.get('action')),
  );
  const [transcript, setTranscript] = useState(() => {
    try {
      const pre = sessionStorage.getItem('prefill_transcript') || '';
      if (pre) sessionStorage.removeItem('prefill_transcript');
      return pre;
    } catch {
      return '';
    }
  });
  const [showNewPerson, setShowNewPerson] = useState(false);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);

  const speechRef = useRef<WebSpeechInput | null>(null);
  const speechSupported = WebSpeechInput.isSupported();

  useEffect(() => {
    void (async () => {
      const list = await all<Person>('persons');
      list.sort((a, b) => a.name.localeCompare(b.name));
      setPersons(list);
    })();

    const onLangEvent = (e: Event) => {
      const next = (e as CustomEvent<{ lang?: VoiceLang }>).detail?.lang;
      if (next) setVoiceLang(next);
    };
    window.addEventListener('sahayak-voice-lang', onLangEvent);
    return () => {
      window.removeEventListener('sahayak-voice-lang', onLangEvent);
      speechRef.current?.abort();
    };
  }, []);

  const selectedPerson = useMemo(
    () => persons.find((p) => p.id === personId) || null,
    [persons, personId],
  );

  const cleanTranscript = transcript.trim();

  const handleMicToggle = async () => {
    if (listening) {
      speechRef.current?.stop();
      setListening(false);
      return;
    }
    if (!WebSpeechInput.isSupported()) {
      setMicNote('Microphone not supported on this browser. Type or choose a demo transcript below.');
      return;
    }

    setMicNote(null);
    const base = transcript.trim();
    const input = new WebSpeechInput();
    speechRef.current = input;
    setListening(true);

    try {
      const res = await input.listen(voiceLang, {
        onProgress: (fin, inter) => {
          const heard = [fin, inter].filter(Boolean).join(' ').trim();
          if (heard) {
            setTranscript(base ? `${base} ${heard}` : heard);
          }
        },
      });
      if (res.text.trim()) {
        setTranscript(base ? `${base} ${res.text.trim()}` : res.text.trim());
      }
    } catch (err: any) {
      if (!err?.aborted) {
        const reason = err?.reason as SpeechErrorReason | undefined;
        if (reason === 'denied') {
          setMicNote('Microphone permission denied. Please type or pick a demo transcript.');
        } else if (reason === 'network') {
          setMicNote('Voice needs internet on this browser. Please type or pick a demo transcript.');
        } else if (reason === 'language') {
          setMicNote('Browser speech unavailable for this language. Please type or pick a demo transcript.');
        } else {
          setMicNote('Microphone error. Please type or pick a demo transcript.');
        }
      }
    } finally {
      speechRef.current = null;
      setListening(false);
    }
  };

  const addNewPerson = async (newP: Person) => {
    await put('persons', newP);
    setPersons((prev) => [...prev, newP].sort((a, b) => a.name.localeCompare(b.name)));
    setPersonId(newP.id);
    setShowNewPerson(false);
  };

  const doReview = async () => {
    if (!cleanTranscript) return;
    setBusy(true);
    try {
      const offline = !navigator.onLine;
      const result = await extractVisit({
        transcript: cleanTranscript,
        visit_type: visitType,
        language: voiceLang,
        context: {
          category: selectedPerson?.category,
          gestational_weeks: selectedPerson?.lmp
            ? Math.max(
                0,
                Math.floor(
                  (Date.now() - new Date(selectedPerson.lmp).getTime()) /
                    (7 * 86400000),
                ),
              )
            : undefined,
          age_days: selectedPerson?.dob
            ? Math.max(
                0,
                Math.floor(
                  (Date.now() - new Date(selectedPerson.dob).getTime()) / 86400000,
                ),
              )
            : undefined,
          birth_weight_g: selectedPerson?.birth_weight_g,
        },
        knownNames: persons.map((p) => p.name),
        offline,
      });

      sessionStorage.setItem(
        'pending_extraction',
        JSON.stringify({
          extraction: result.extraction,
          transcript: cleanTranscript,
          person_id: personId || '',
          visit_type: visitType,
          usedFallback: result.usedFallback,
        }),
      );
      navigate('/review');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader lang={voiceLang} onSelectLang={setVoiceLang} />

      <div className="flex-1 py-5 space-y-5">
        <header className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="t-headline-md text-ink inline-flex items-center gap-2">
              <Icon name="mic" size={24} />
              <span>{t('record_visit')}</span>
            </h1>
            <Link
              to="/"
              className="min-h-[48px] px-3 rounded bg-container border border-ink/10 inline-flex items-center text-[13px] font-medium text-ink hover:bg-sand transition-colors"
            >
              Quick voice
            </Link>
          </div>

          {caps.loaded && !caps.llm && (
            <Notice tone="lavender" icon="info">
              LLM key not set, using offline extractor
            </Notice>
          )}
        </header>

        {/* -------------------- Person picker -------------------- */}
        <Card variant="plain" className="space-y-3">
          <label className="block space-y-1.5">
            <span className="t-label text-ink">{t('pick_person')}</span>
            <select
              value={personId}
              onChange={(e) => setPersonId(e.target.value)}
              className="w-full min-h-[56px] border-[1.5px] border-outline rounded-md px-3.5 bg-alabaster text-ink t-body focus:border-ink"
            >
              <option value="">— {t('select_person')} —</option>
              {persons.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          {selectedPerson && (
            <p className="t-body-md text-muted tabular-nums">
              {selectedPerson.category}
              {selectedPerson.edd ? ` · EDD ${selectedPerson.edd}` : ''}
              {selectedPerson.dob ? ` · DOB ${selectedPerson.dob}` : ''}
            </p>
          )}

          <button
            type="button"
            onClick={() => setShowNewPerson((v) => !v)}
            className="min-h-[48px] px-3 rounded bg-container border border-ink/10 text-ink t-label inline-flex items-center gap-1.5 hover:bg-sand transition-colors"
          >
            <Icon name={showNewPerson ? 'x' : 'plus'} size={16} />
            <span>{t('new_person')}</span>
          </button>

          {showNewPerson && (
            <PersonForm
              defaultCategory={
                visitType === 'anc'
                  ? 'pregnant'
                  : visitType === 'postnatal'
                    ? 'mother'
                    : visitType === 'newborn'
                      ? 'newborn'
                      : visitType === 'child'
                        ? 'child'
                        : 'other'
              }
              onSave={addNewPerson}
              onCancel={() => setShowNewPerson(false)}
            />
          )}
        </Card>

        {/* -------------------- Visit type -------------------- */}
        <section className="space-y-2">
          <p className="t-label text-ink">{t('pick_visit_type')}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(VISIT_TYPE_LABELS) as VisitType[]).map((code) => {
              const info = VISIT_TYPE_LABELS[code];
              const active = visitType === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setVisitType(code)}
                  className={[
                    'p-4 rounded-lg border-2 text-left transition-colors min-h-[84px] flex flex-col justify-between gap-2',
                    active
                      ? `${VISIT_CARD_BG[code]} border-ink`
                      : 'border-ink/10 bg-field text-ink hover:bg-container',
                  ].join(' ')}
                >
                  <Icon name={VISIT_TYPE_ICONS[code]} size={22} />
                  <span className="t-label leading-tight">{info[uiLang]}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* -------------------- Voice / type -------------------- */}
        <Card variant="plain" className="space-y-3">
          <p className="t-label text-ink">{t('speak_now')}</p>

          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => void handleMicToggle()}
              disabled={busy || !speechSupported}
              aria-pressed={listening}
              aria-label={
                !speechSupported
                  ? 'Microphone unavailable'
                  : listening
                    ? 'Stop voice input'
                    : 'Start voice input'
              }
              className={[
                'h-16 w-16 min-h-[64px] min-w-[64px] shrink-0 rounded-full flex items-center justify-center transition-transform duration-120 active:scale-95',
                listening
                  ? 'bg-lavender text-ink ring-2 ring-ink'
                  : !speechSupported
                    ? 'bg-surface-variant text-muted cursor-not-allowed'
                    : 'bg-ink text-alabaster hover:opacity-95',
              ].join(' ')}
            >
              <Icon name={!speechSupported ? 'micOff' : 'mic'} size={28} />
            </button>

            <div className="flex-1 min-w-0 space-y-1.5">
              <p className={`text-[13px] font-medium ${listening ? 'text-danger-ink' : 'text-muted'}`}>
                {listening ? t('voice_recording') : t('live_transcript')}
              </p>
              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                rows={5}
                placeholder={t('type_instead')}
                className="w-full border-[1.5px] border-outline rounded-md p-3.5 t-body bg-alabaster text-ink placeholder:text-muted focus:border-ink"
              />
              {cleanTranscript && (
                <button
                  type="button"
                  onClick={() => setTranscript('')}
                  className="min-h-[48px] px-2 text-[13px] font-medium text-muted underline"
                >
                  {t('clear')}
                </button>
              )}
            </div>
          </div>

          {micNote && (
            <Notice tone="warn" icon="alert">
              {micNote}
            </Notice>
          )}
          <p className="text-[12px] text-muted">{t('mic_tip')}</p>
        </Card>

        {/* -------------------- Demo transcripts -------------------- */}
        <details className="rounded-lg bg-field text-ink border border-ink/10 p-5">
          <summary className="cursor-pointer t-label text-ink flex items-center gap-2 select-none">
            <Icon name="fileText" size={18} />
            <span>{t('demo_transcripts')}</span>
          </summary>
          <div className="mt-3 space-y-2">
            {DEMO_TRANSCRIPTS.map((d, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setTranscript(d.text);
                  setVisitType(d.visit_type);
                }}
                className="block w-full text-left p-3.5 rounded-lg border border-ink/10 bg-container hover:bg-sand transition-colors"
              >
                <p className="t-title-md text-ink">{d.label}</p>
                <p className="t-body-md text-muted mt-1 line-clamp-2">
                  {d.text}
                </p>
              </button>
            ))}
          </div>
        </details>

        {/* -------------------- Review CTA -------------------- */}
        <div className="space-y-2 pb-2">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={busy || !cleanTranscript}
            onClick={() => void doReview()}
          >
            {busy ? t('analysing') : t('review')}
          </Button>

          <p className="text-center text-[12px] text-muted">
            {t('settings_notice')}
          </p>
        </div>
      </div>
    </div>
  );
}
