import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { extractVisit } from '../ai/client';
import { getSettings } from '../db';
import { useServerCaps } from '../hooks/useServerCaps';
import { useAuth } from '../store/firebaseAuth';
import type { Symptom } from '../rules/vocabulary';
import { formatDangerReason } from '../safety/voiceDanger';
import { speak, stopSpeaking } from '../speech/SpeechOutput';
import { TypedInput } from '../speech/TypedInput';
import { WebSpeechInput, type SpeechErrorReason } from '../speech/WebSpeechInput';
import { useSyncState, syncPending } from '../store/syncQueue';
import { saveConfirmedVisit, updateVoiceVisitNextVisit } from '../store/voiceVisits';
import { ALL_VOICE_LANGS, toUiLang, type VoiceLang } from '../voice/langs';
import { SPOKEN_LINES, VOICE_UI } from '../voice/lines';
import {
  createInitialVisitState,
  step,
  type VisitMachineEffect,
  type VisitMachineEvent,
  type VisitMachineState,
} from '../voice/visitMachine';
import AppHeader, { readStoredVoiceLang } from '../components/AppHeader';
import Icon from '../components/Icon';
import { AlertScreen } from '../ui/AlertScreen';
import { BottomSheet } from '../ui/BottomSheet';
import { Button, IconButton } from '../ui/Button';
import { Card, VISIT_TYPE_TAG } from '../ui/Card';
import { Initials } from '../ui/Initials';
import { MicButton2 } from '../ui/MicButton2';
import { Notice } from '../ui/Notice';
import { StatusPill } from '../ui/StatusPill';
import { TranscriptCard } from '../ui/TranscriptCard';

const SAMPLE_PHRASES: {
  lang: VoiceLang;
  label: string;
  text: string;
  confidence?: number;
}[] = [
  {
    lang: 'hi',
    label: 'Sunita Devi…',
    text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
  },
  {
    lang: 'mr',
    label: 'Marathi',
    text: 'Kavita Patil, सातवा महिना गरोदर, BP 110 by 70, वजन 54 किलो, iron tablet दिली.',
  },
  {
    lang: 'ta',
    label: 'Tamil',
    text: 'Meena, எட்டு மாதம் கர்ப்பிணி, BP 130 by 85, இரண்டு நாளாக தலைவலி, iron tablet.',
  },
  {
    lang: 'hi',
    label: 'Mumble',
    text: 'hmm uh',
    confidence: 0.2,
  },
];

const QUICK_SYMPTOMS: { code: Symptom; label: string }[] = [
  { code: 'fever', label: 'Fever' },
  { code: 'severe_headache', label: 'Severe headache' },
  { code: 'vaginal_bleeding', label: 'Bleeding' },
  { code: 'swelling_face_hands', label: 'Swelling' },
  { code: 'convulsions', label: 'Fits' },
  { code: 'difficulty_breathing', label: 'Breathing' },
];

const typedInput = new TypedInput();

export default function VoiceHome() {
  const caps = useServerCaps();
  const sync = useSyncState();
  const auth = useAuth();

  const [machine, setMachine] = useState<VisitMachineState>(() =>
    createInitialVisitState(readStoredVoiceLang()),
  );
  const machineRef = useRef<VisitMachineState>(machine);
  machineRef.current = machine;

  const [ashaName, setAshaName] = useState('ASHA');
  const [voiceRate, setVoiceRate] = useState(0.85);
  const [typedText, setTypedText] = useState('');
  const [nameEditOpen, setNameEditOpen] = useState(false);
  const [editedName, setEditedName] = useState('');

  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [silenceSeq, setSilenceSeq] = useState(0);

  const [spokenFallbackText, setSpokenFallbackText] = useState('');
  const [alertSpeechDone, setAlertSpeechDone] = useState(true);
  const [correctedHighlight, setCorrectedHighlight] = useState(false);
  const [lastSampleLabel, setLastSampleLabel] = useState('');

  // Tap fallback state (at most 3 fields)
  const [tapName, setTapName] = useState('');
  const [tapBpSys, setTapBpSys] = useState(120);
  const [tapBpDia, setTapBpDia] = useState(80);
  const [tapBpTouched, setTapBpTouched] = useState(false);
  const [tapSymptoms, setTapSymptoms] = useState<Symptom[]>([]);

  const typedBoxRef = useRef<HTMLTextAreaElement | null>(null);
  const voiceActiveRef = useRef(false);
  const speechInputRef = useRef<WebSpeechInput | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const speechSupported = WebSpeechInput.isSupported();

  const ui = VOICE_UI[machine.lang];
  const activeLangMeta = ALL_VOICE_LANGS.find((l) => l.code === machine.lang) ?? ALL_VOICE_LANGS[0];
  const greetingName =
    ashaName !== 'ASHA' ? ashaName : auth.user?.displayName || ashaName;

  useEffect(() => {
    void getSettings().then((s) => {
      if (s?.voice_rate) setVoiceRate(s.voice_rate);
      if (s?.asha_name) setAshaName(s.asha_name);
    });
    return () => {
      speechInputRef.current?.abort();
      stopSpeaking();
      window.dispatchEvent(new CustomEvent('sahayak-nav-visibility', { detail: { hidden: false } }));
    };
  }, []);

  // Hide BottomNav on active voice states (listening, readback, awaitingConfirm, alert, askNextVisit, saved, tapFallback)
  useEffect(() => {
    const hidden = machine.phase !== 'idle';
    window.dispatchEvent(new CustomEvent('sahayak-nav-visibility', { detail: { hidden } }));
  }, [machine.phase]);

  // Keep <html lang> aligned with selected voice language for Indic typography & screen readers
  useEffect(() => {
    document.documentElement.lang = machine.lang;
  }, [machine.lang]);

  // Auto-return from Saved screen after 1.5s
  useEffect(() => {
    if (machine.phase !== 'saved') return;
    const id = window.setTimeout(() => {
      dispatchRef.current({ type: 'RESET' });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [machine.phase]);

  const dispatchRef = useRef<(ev: VisitMachineEvent) => void>(() => {});

  const runSingleEffect = useCallback(
    async (eff: VisitMachineEffect) => {
      if (eff.type === 'save') {
        await saveConfirmedVisit(eff.visit);
        void syncPending();
        return;
      }

      if (eff.type === 'updateNextVisit') {
        await updateVoiceVisitNextVisit(eff.visitId, eff.value);
        void syncPending();
        return;
      }

      if (eff.type === 'switchLang') {
        return;
      }

      if (eff.type === 'speak') {
        const line = eff.text ?? (eff.lineKey ? SPOKEN_LINES[eff.lang][eff.lineKey] : '');
        if (!line) return;
        const isDangerSpeak = eff.lineKey === 'danger';
        let failsafeTimer: number | undefined;
        if (isDangerSpeak) {
          setAlertSpeechDone(false);
          // Failsafe so "Continue" never stays hidden if browser TTS stalls
          failsafeTimer = window.setTimeout(() => setAlertSpeechDone(true), 4000);
        }

        await speak(line, eff.lang, {
          rate: voiceRate,
          onNoVoice: (shown) => setSpokenFallbackText(shown),
        });

        if (failsafeTimer) window.clearTimeout(failsafeTimer);
        if (isDangerSpeak) setAlertSpeechDone(true);
        if (machineRef.current.phase === 'readback') {
          dispatchRef.current({ type: 'TTS_DONE' });
        }
        return;
      }

      if (eff.type === 'listen') {
        if (!voiceActiveRef.current) return;
        if (!WebSpeechInput.isSupported()) {
          dispatchRef.current({ type: 'MIC_ERROR', reason: 'unsupported' });
          return;
        }
        const input = new WebSpeechInput();
        speechInputRef.current = input;
        setFinalTranscript('');
        setInterimTranscript('');
        try {
          const res = await input.listen(eff.lang, {
            onProgress: (fin, inter) => {
              setFinalTranscript(fin);
              setInterimTranscript(inter);
              setSilenceSeq((n) => n + 1);
            },
          });
          speechInputRef.current = null;
          dispatchRef.current({
            type: 'SPEECH_RESULT',
            text: res.text,
            confidence: res.confidence,
          });
        } catch (err: any) {
          speechInputRef.current = null;
          if (err?.aborted) return;
          const reason = (err?.reason as SpeechErrorReason) || 'other';
          dispatchRef.current({ type: 'MIC_ERROR', reason });
        }
      }
    },
    [voiceRate],
  );

  const dispatch = useCallback(
    (ev: VisitMachineEvent) => {
      const prevDraft = machineRef.current.draft;
      const prevPhase = machineRef.current.phase;
      const { state: next, effects } = step(machineRef.current, ev);
      machineRef.current = next;
      setMachine(next);

      // Highlight updated field for 1.5s after a correction
      if (prevPhase === 'awaitingConfirm' && next.phase === 'readback' && prevDraft && next.draft) {
        setCorrectedHighlight(true);
        window.setTimeout(() => setCorrectedHighlight(false), 1500);
      }

      // Focus typed box when mic is unsupported or denied
      if (next.phase === 'tapFallback' && (next.fallbackReason === 'unsupported' || next.fallbackReason === 'denied')) {
        window.setTimeout(() => typedBoxRef.current?.focus(), 60);
      }

      // Optional LLM enrichment when key is configured
      if (
        (ev.type === 'SPEECH_RESULT' || ev.type === 'TYPED_SUBMIT') &&
        next.phase === 'readback' &&
        next.draft &&
        caps.llm &&
        navigator.onLine
      ) {
        const draftSnapshot = next.draft;
        const transcriptSnapshot = next.rawTranscript;
        const langSnapshot = next.lang;
        void extractVisit({
          transcript: transcriptSnapshot,
          visit_type: draftSnapshot.visit_type,
          language: langSnapshot,
          context: {},
          knownNames: draftSnapshot.patient_name ? [draftSnapshot.patient_name] : [],
          offline: false,
        }).then((res) => {
          if (!res.usedFallback) {
            dispatchRef.current({ type: 'LLM_MERGE', extraction: res.extraction });
          }
        });
      }

      if (effects.length > 0) {
        queueRef.current = queueRef.current.then(async () => {
          for (const eff of effects) {
            await runSingleEffect(eff);
          }
        });
      }
    },
    [runSingleEffect, caps.llm],
  );

  dispatchRef.current = dispatch;

  const handleMicTap = () => {
    if (machine.phase === 'listening') {
      speechInputRef.current?.stop();
      return;
    }
    if (!WebSpeechInput.isSupported()) {
      dispatch({ type: 'MIC_ERROR', reason: 'unsupported' });
      return;
    }
    voiceActiveRef.current = true;
    setSpokenFallbackText('');
    setFinalTranscript('');
    setInterimTranscript('');
    dispatch({ type: 'TAP_MIC' });
  };

  const handleTypedSubmit = (raw?: string, simulatedConfidence?: number | null) => {
    const res = typedInput.submit(raw ?? typedText, simulatedConfidence ?? 1);
    if (!res.text) return;
    voiceActiveRef.current = false;
    stopSpeaking();
    setSpokenFallbackText('');
    dispatch({ type: 'TYPED_SUBMIT', text: res.text, confidence: res.confidence });
    if (!raw) setTypedText('');
  };

  const handleConfirmTap = () => {
    stopSpeaking();
    if (machineRef.current.phase === 'readback') {
      dispatch({ type: 'TTS_DONE' });
    }
    dispatch({ type: 'TAP_CONFIRM' });
  };

  const handleCancelTap = () => {
    voiceActiveRef.current = false;
    speechInputRef.current?.abort();
    stopSpeaking();
    setFinalTranscript('');
    setInterimTranscript('');
    dispatch({ type: 'TAP_REJECT' });
  };

  const handleTapFallbackSubmit = () => {
    dispatch({
      type: 'TAP_FILL_MISSING',
      patch: {
        ...(tapName.trim() ? { patient_name: tapName.trim() } : {}),
        ...(tapBpTouched ? { vitals: { bp_systolic: tapBpSys, bp_diastolic: tapBpDia } } : {}),
        ...(tapSymptoms.length > 0 ? { symptoms: tapSymptoms } : {}),
      },
    });
    setTapName('');
    setTapBpTouched(false);
    setTapSymptoms([]);
  };

  const fallbackReasonText = (() => {
    if (!speechSupported) return ui.unsupportedMic;
    if (machine.fallbackReason === 'denied') return ui.deniedMic;
    if (machine.fallbackReason === 'unsupported' || machine.fallbackReason === 'language') {
      return ui.unsupportedMic;
    }
    if (machine.fallbackReason === 'network') return ui.networkMic;
    return '';
  })();

  const draft = machine.draft;
  const safety = machine.safetyResult;

  // =====================================================================
  // STATE: LISTENING (5.2)
  // =====================================================================
  if (machine.phase === 'listening') {
    return (
      <div className="min-h-[calc(100vh-2rem)] flex-1 flex flex-col justify-between py-4">
        <header className="h-14 flex items-center justify-between shrink-0">
          <IconButton icon="x" tone="subtle" label="Cancel recording" onClick={handleCancelTap} />
          <div className="inline-flex items-center rounded bg-sand text-ink px-4 min-h-[40px]">
            <span className="t-label">{activeLangMeta.native}</span>
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 py-5">
          <div className="flex flex-col items-center gap-4">
            <MicButton2
              state="listening"
              onClick={handleMicTap}
              labelStop="Stop recording"
            />
            <p aria-live="polite" className="t-title text-ink">
              {ui.listening}
            </p>
          </div>

          <TranscriptCard
            finalText={finalTranscript}
            interimText={interimTranscript}
            silenceKey={String(silenceSeq)}
            showSilenceBar
          />
        </div>

        <footer className="pb-2 shrink-0">
          <Button variant="outline" size="lg" icon="stop" fullWidth onClick={handleMicTap}>
            Stop
          </Button>
        </footer>
      </div>
    );
  }

  // =====================================================================
  // STATE: CONFIRM / READBACK (5.3)
  // =====================================================================
  if ((machine.phase === 'readback' || machine.phase === 'awaitingConfirm') && draft) {
    const missingFields: string[] = [];
    if (!draft.patient_name) missingFields.push('name');
    if (draft.vitals.bp_systolic == null) missingFields.push('BP');
    if (!draft.next_visit) missingFields.push('next visit');

    const readings: string[] = [];
    if (draft.vitals.bp_systolic != null && draft.vitals.bp_diastolic != null) {
      readings.push(`BP ${draft.vitals.bp_systolic}/${draft.vitals.bp_diastolic}`);
    }
    if (draft.vitals.weight_kg != null) readings.push(`${draft.vitals.weight_kg} kg`);
    if (draft.vitals.temperature_c != null) readings.push(`${draft.vitals.temperature_c} °C`);
    if (draft.vitals.sugar != null) readings.push(`Sugar ${draft.vitals.sugar}`);

    const allSymptoms = [...draft.symptoms, ...draft.other_symptoms];

    return (
      <div className="min-h-[calc(100vh-2rem)] flex-1 flex flex-col justify-between gap-4 py-4">
        <div className="space-y-4">
          <header className="pt-2 pb-1 flex items-center justify-between gap-3">
            <h1 className="t-headline-md text-ink">{SPOKEN_LINES[machine.lang].confirmQ}</h1>
            <StatusPill
              kind="listening"
              label={machine.phase === 'readback' ? 'Speaking' : 'Listening'}
            />
          </header>

          {spokenFallbackText && (
            <Notice tone="lavender" icon="volume" title={ui.noVoiceFallback}>
              <span className="t-title text-ink block mt-1">{spokenFallbackText}</span>
            </Notice>
          )}

          {/* Pastel visit card coded by visit type + explicit text tag */}
          <Card variant="visit" visitType={machine.visitType} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditedName(draft.patient_name);
                  setNameEditOpen(true);
                }}
                className="flex items-center gap-3 text-left min-h-[56px] rounded"
                aria-label="Edit patient name"
              >
                <Initials name={draft.patient_name || 'Patient'} />
                <div>
                  <p className="t-title-md text-ink">
                    {draft.patient_name || 'Unnamed patient'}
                  </p>
                  <p className="t-body text-muted">
                    {draft.age_or_pregnancy_month || VISIT_TYPE_TAG[machine.visitType]}
                  </p>
                </div>
              </button>

              <span className="rounded-full bg-field px-3 py-1 text-[13px] font-medium text-ink shrink-0">
                {VISIT_TYPE_TAG[machine.visitType]}
              </span>
            </div>

            <div className="border-t hairline-divider pt-4 space-y-3">
              {(readings.length > 0 || allSymptoms.length > 0) && (
                <div className="flex flex-wrap gap-2">
                  {readings.map((r) => {
                    const isDangerBp = r.startsWith('BP') && safety?.level === 'red';
                    return (
                      <div
                        key={r}
                        className={[
                          'rounded bg-field px-3.5 py-2 flex items-center gap-1.5 text-ink',
                          correctedHighlight && r.startsWith('BP') ? 'ring-2 ring-sand' : '',
                        ].join(' ')}
                      >
                        <Icon
                          name="activity"
                          size={18}
                          className={isDangerBp ? 'text-danger-ink' : 'text-ink'}
                        />
                        <span className="t-title-md tabular-nums">{r}</span>
                      </div>
                    );
                  })}

                  {allSymptoms.length > 0 && (
                    <div className="rounded bg-field px-3.5 py-2 flex items-center gap-1.5 text-ink">
                      <span className="t-body">{allSymptoms.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}

              {draft.medicines_given.length > 0 && (
                <div className="flex items-center gap-2 text-ink">
                  <Icon name="pill" size={18} />
                  <p className="t-body">Given: {draft.medicines_given.join(', ')}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Amber Watch card (inside Confirm, not a full-screen takeover) */}
          {safety?.level === 'amber' && (
            <Notice tone="warn" icon="clock" title="Watch">
              {safety.triggers
                .map((tr) => tr.label[toUiLang(machine.lang)] || tr.label.en)
                .join(', ')}
            </Notice>
          )}

          {/* Honest empty-field line */}
          {missingFields.length > 0 && (
            <p className="t-body text-muted px-1">
              Not said: {missingFields.join(', ')}
            </p>
          )}

          {/* Screen-reader announcement for read-back line */}
          <p className="sr-only" aria-live="polite">
            {machine.readback}
          </p>
        </div>

        <footer className="space-y-3 pt-4 pb-2 shrink-0">
          <p className="t-body text-muted text-center">
            Say &quot;yes&quot;, or tell me what to change
          </p>

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" icon="x" onClick={handleCancelTap}>
              Change
            </Button>
            <Button variant="primary" size="lg" icon="check" onClick={handleConfirmTap}>
              Yes, save
            </Button>
          </div>
        </footer>

        <BottomSheet
          open={nameEditOpen}
          title="Edit patient name"
          onClose={() => setNameEditOpen(false)}
        >
          <div className="space-y-4">
            <input
              type="text"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
              className="w-full min-h-[56px] rounded-md bg-field border-[1.5px] border-outline px-4 t-body text-ink"
            />
            <Button
              variant="primary"
              fullWidth
              onClick={() => {
                if (editedName.trim()) {
                  dispatch({ type: 'TAP_FILL_MISSING', patch: { patient_name: editedName.trim() } });
                }
                setNameEditOpen(false);
              }}
            >
              Done
            </Button>
          </div>
        </BottomSheet>
      </div>
    );
  }

  // =====================================================================
  // STATE: DANGER ALERT (5.4)
  // =====================================================================
  if (machine.phase === 'alert' && machine.lastSavedVisit && safety) {
    return (
      <AlertScreen
        result={safety}
        lang={machine.lang}
        patientName={machine.lastSavedVisit.patient_name}
        visitId={machine.lastSavedVisit.id}
        symptomsSummary={
          machine.lastSavedVisit.symptoms.join(', ') ||
          formatDangerReason(safety, machine.lang)
        }
        showContinue={alertSpeechDone}
        onClose={() => dispatch({ type: 'DISMISS_ALERT' })}
      />
    );
  }

  // =====================================================================
  // STATE: ASK NEXT VISIT (5.5)
  // =====================================================================
  if (machine.phase === 'askNextVisit') {
    return (
      <div className="min-h-[82vh] flex flex-col justify-between gap-4 py-2">
        <div className="space-y-5 pt-4">
          <Card variant="lavender" className="space-y-2">
            <p className="t-label text-muted">Next visit</p>
            <h1 className="t-headline-md text-ink">{SPOKEN_LINES[machine.lang].nextVisit}</h1>
          </Card>

          <div className="grid gap-3">
            {[
              { label: 'Tomorrow', val: 'kal' },
              { label: 'In 3 days', val: '3 din baad' },
              { label: 'Next week', val: 'agle hafte' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleTypedSubmit(chip.val)}
                className="min-h-[56px] w-full rounded bg-field border border-ink/15 px-5 text-left t-label text-ink active:scale-[0.98] transition-transform duration-120"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <Button variant="outline" size="lg" fullWidth onClick={() => dispatch({ type: 'TAP_REJECT' })}>
          Skip
        </Button>
      </div>
    );
  }

  // =====================================================================
  // STATE: SAVED (5.5)
  // =====================================================================
  if (machine.phase === 'saved') {
    return (
      <div className="min-h-[82vh] flex flex-col justify-between py-6">
        <div className="my-auto flex flex-col items-center text-center gap-4">
          <span
            aria-hidden="true"
            className="h-14 w-14 rounded-full bg-safe text-white flex items-center justify-center"
          >
            <Icon name="check" size={28} strokeWidth={2.5} />
          </span>
          <h1 className="t-headline-md text-ink">Saved</h1>
          {machine.lastSavedVisit?.patient_name && (
            <p className="t-title text-muted">{machine.lastSavedVisit.patient_name}</p>
          )}
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => dispatch({ type: 'RESET' })}
        >
          Done
        </Button>
      </div>
    );
  }

  // =====================================================================
  // STATE: TAP FALLBACK (5.7)
  // =====================================================================
  if (machine.phase === 'tapFallback') {
    const showName = !draft?.patient_name;
    const showBp = draft?.vitals.bp_systolic == null;

    return (
      <div className="min-h-[82vh] flex flex-col justify-between gap-4 py-2">
        <div className="space-y-4">
          <Card variant="lavender" className="space-y-1">
            <h1 className="t-title text-ink">I could not hear that. Tap to fill it in.</h1>
            <p className="t-body-md text-muted">{SPOKEN_LINES[machine.lang].notHeard}</p>
          </Card>

          {/* Max 3 fields on screen */}
          {showName && (
            <label className="block space-y-1.5">
              <span className="t-label text-ink">Patient name</span>
              <input
                type="text"
                value={tapName}
                onChange={(e) => setTapName(e.target.value)}
                placeholder="Sunita Devi"
                className="w-full min-h-[56px] rounded-md bg-field border-[1.5px] border-outline px-4 t-body text-ink"
              />
            </label>
          )}

          {showBp && (
            <div className="space-y-1.5">
              <span className="t-label text-ink">BP (systolic / diastolic)</span>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-md bg-field border-[1.5px] border-outline px-1 min-h-[56px]">
                  <button
                    type="button"
                    aria-label="Decrease systolic BP"
                    onClick={() => {
                      setTapBpTouched(true);
                      setTapBpSys((v) => Math.max(60, v - 5));
                    }}
                    className="h-14 min-h-[56px] min-w-[56px] flex items-center justify-center text-ink"
                  >
                    <Icon name="minus" size={18} />
                  </button>
                  <span className="t-title-md text-ink">{tapBpSys}</span>
                  <button
                    type="button"
                    aria-label="Increase systolic BP"
                    onClick={() => {
                      setTapBpTouched(true);
                      setTapBpSys((v) => Math.min(240, v + 5));
                    }}
                    className="h-14 min-h-[56px] min-w-[56px] flex items-center justify-center text-ink"
                  >
                    <Icon name="plus" size={18} />
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-md bg-field border-[1.5px] border-outline px-1 min-h-[56px]">
                  <button
                    type="button"
                    aria-label="Decrease diastolic BP"
                    onClick={() => {
                      setTapBpTouched(true);
                      setTapBpDia((v) => Math.max(40, v - 5));
                    }}
                    className="h-14 min-h-[56px] min-w-[56px] flex items-center justify-center text-ink"
                  >
                    <Icon name="minus" size={18} />
                  </button>
                  <span className="t-title-md text-ink">{tapBpDia}</span>
                  <button
                    type="button"
                    aria-label="Increase diastolic BP"
                    onClick={() => {
                      setTapBpTouched(true);
                      setTapBpDia((v) => Math.min(160, v + 5));
                    }}
                    className="h-14 min-h-[56px] min-w-[56px] flex items-center justify-center text-ink"
                  >
                    <Icon name="plus" size={18} />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="t-label text-ink">Symptoms</span>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_SYMPTOMS.map((sym) => {
                const active = tapSymptoms.includes(sym.code);
                return (
                  <button
                    key={sym.code}
                    type="button"
                    onClick={() =>
                      setTapSymptoms((prev) =>
                        prev.includes(sym.code)
                          ? prev.filter((c) => c !== sym.code)
                          : [...prev, sym.code],
                      )
                    }
                    className={[
                      'min-h-[56px] rounded px-3 text-left t-label transition-transform duration-120 active:scale-[0.98]',
                      active
                        ? 'bg-sand text-ink border-[1.5px] border-ink'
                        : 'bg-field text-ink border border-ink/15',
                    ].join(' ')}
                  >
                    {sym.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <Button variant="outline" size="md" icon="refresh" fullWidth onClick={handleMicTap}>
            {ui.tapToRepeat}
          </Button>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!tapName.trim() && !tapBpTouched && tapSymptoms.length === 0}
            onClick={handleTapFallbackSubmit}
          >
            Done
          </Button>
        </div>
      </div>
    );
  }

  // =====================================================================
  // STATE: HOME IDLE (5.1)
  // =====================================================================
  return (
    <div className="flex-1 flex flex-col justify-between">
      {/* 56px CareClose App Header */}
      <AppHeader
        lang={machine.lang}
        onSelectLang={(code) => dispatch({ type: 'SET_LANG', lang: code })}
      />

      <div className="flex-1 py-5 flex flex-col justify-between gap-6">
        {/* Greeting + today summary */}
        <section className="space-y-1">
          <h1 className="t-headline text-ink">Namaste, {greetingName}</h1>
          <p className="t-body text-muted tabular-nums">
            {sync.todayCount} {sync.todayCount === 1 ? 'visit' : 'visits'} today ·{' '}
            {sync.flaggedTodayCount} flagged
          </p>
        </section>

        {/* Center mic stage */}
        <section className="py-2 flex flex-col items-center text-center gap-3">
          <MicButton2
            state={speechSupported ? 'idle' : 'unsupported'}
            onClick={handleMicTap}
            labelStart="Start recording"
          />
          <div className="space-y-0.5">
            <h2 className="t-title text-ink">{ui.tapMic}</h2>
            <p className="t-body-md text-muted">Say one visit in one go.</p>
          </div>
        </section>

        {/* Calm fallback notice if mic unsupported or denied */}
        {fallbackReasonText && (
          <Notice tone="lavender" icon="micOff">
            {fallbackReasonText}
          </Notice>
        )}

        {/* Typed path (always visible for no-mic testing) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="voice-typed-input" className="t-label text-ink">
              Or type it
            </label>
            <Link
              to="/record"
              className="min-h-[48px] px-3 rounded bg-container border border-ink/10 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink hover:bg-sand transition-colors"
            >
              <Icon name="clipboard" size={15} />
              <span>Record a visit form</span>
            </Link>
          </div>
          <textarea
            id="voice-typed-input"
            ref={typedBoxRef}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            rows={3}
            placeholder={ui.typePlaceholder}
            className="w-full rounded-md bg-field border-[1.5px] border-outline px-4 py-3 t-body text-ink placeholder:text-muted focus:border-ink"
          />

          {typedText.trim() && (
            <div className="flex gap-2">
              <Button
                variant="primary"
                fullWidth
                onClick={() => handleTypedSubmit()}
              >
                {ui.submitTyped}
              </Button>
              <Button variant="outline" onClick={() => setTypedText('')}>
                {ui.clearText}
              </Button>
            </div>
          )}

          {/* Horizontal scroll sample chips */}
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Sample visit phrases"
          >
            {SAMPLE_PHRASES.map((s) => {
              const active = lastSampleLabel === s.label;
              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setLastSampleLabel(s.label);
                    dispatch({ type: 'SET_LANG', lang: s.lang });
                    window.dispatchEvent(
                      new CustomEvent('sahayak-voice-lang', { detail: { lang: s.lang } }),
                    );
                    setTypedText(s.text);
                    handleTypedSubmit(s.text, s.confidence);
                  }}
                  className={[
                    'shrink-0 min-h-[48px] rounded px-4 t-label border transition-colors duration-120 active:scale-[0.98]',
                    active
                      ? 'bg-sand text-ink border-ink'
                      : 'bg-container text-ink border-ink/10 hover:bg-sand',
                  ].join(' ')}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          {/* Keyless notice */}
          {caps.loaded && !caps.llm && (
            <Notice tone="lavender" icon="info">
              LLM key not set, using offline extractor
            </Notice>
          )}
        </section>
      </div>
    </div>
  );
}
