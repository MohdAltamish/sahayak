import type { Extraction } from '../ai/schemas';
import { inferVisitType, type InferredVisitType } from '../extract/inferVisitType';
import { mergeLlmExtraction } from '../extract/mergeLlmExtraction';
import { voiceExtract } from '../extract/voiceExtract';
import type { Result } from '../rules/engine';
import { evaluateVoice } from '../safety/voiceDanger';
import type { SpeechErrorReason } from '../speech/WebSpeechInput';
import { buildConfirmedVoiceVisit, type VoiceVisit } from '../store/voiceVisits';
import {
  applyCorrection,
  hasCorrectionPatch,
  isOutOfScopeQuestion,
  parseConfirm,
  parseCorrection,
  parseLanguageSwitch,
} from './intent';
import { nextVoiceLang, type VoiceLang } from './langs';
import type { SpokenLineKey } from './lines';
import { buildReadback } from './readback';

export type VoicePhase =
  | 'idle'
  | 'listening'
  | 'readback'
  | 'awaitingConfirm'
  | 'alert'
  | 'askNextVisit'
  | 'saved'
  | 'tapFallback';

export type VisitMachineState = {
  phase: VoicePhase;
  lang: VoiceLang;
  rawTranscript: string;
  draft: Extraction | null;
  visitType: InferredVisitType;
  safetyResult: Result | null;
  readback: string;
  failedTries: number;
  lastSavedVisit: VoiceVisit | null;
  fallbackReason: SpeechErrorReason | 'low_confidence' | null;
};

export type VisitMachineEvent =
  | { type: 'TAP_MIC' }
  | { type: 'SPEECH_RESULT'; text: string; confidence: number | null }
  | { type: 'TYPED_SUBMIT'; text: string; confidence?: number | null }
  | { type: 'TTS_DONE' }
  | { type: 'TAP_CONFIRM' }
  | { type: 'TAP_REJECT' }
  | { type: 'TAP_FILL_MISSING'; patch: Partial<Extraction> }
  | { type: 'LLM_MERGE'; extraction: Extraction }
  | { type: 'DISMISS_ALERT' }
  | { type: 'SET_LANG'; lang: VoiceLang }
  | { type: 'MIC_ERROR'; reason: SpeechErrorReason }
  | { type: 'RESET' };

export type VisitMachineEffect =
  | { type: 'speak'; lineKey?: SpokenLineKey; text?: string; lang: VoiceLang }
  | { type: 'listen'; lang: VoiceLang }
  | { type: 'save'; visit: VoiceVisit }
  | { type: 'updateNextVisit'; visitId: string; value: string }
  | { type: 'switchLang'; lang: VoiceLang };

export function createInitialVisitState(lang: VoiceLang = 'hi'): VisitMachineState {
  return {
    phase: 'idle',
    lang,
    rawTranscript: '',
    draft: null,
    visitType: 'unknown',
    safetyResult: null,
    readback: '',
    failedTries: 0,
    lastSavedVisit: null,
    fallbackReason: null,
  };
}

function isNotHeard(text: string, confidence: number | null | undefined): boolean {
  if (text.trim().length < 3) return true;
  if (confidence !== null && confidence !== undefined && confidence < 0.5) return true;
  return false;
}

function buildDraftState(
  state: VisitMachineState,
  draft: Extraction,
  rawText: string,
): { state: VisitMachineState; effects: VisitMachineEffect[] } {
  const vt = inferVisitType(rawText, draft);
  const enriched: Extraction = {
    ...draft,
    visit_type: vt === 'unknown' ? 'other' : vt,
  };
  const safety = evaluateVoice(enriched, vt);
  const readback = buildReadback(enriched, state.lang);

  return {
    state: {
      ...state,
      phase: 'readback',
      rawTranscript: rawText,
      draft: enriched,
      visitType: vt,
      safetyResult: safety,
      readback,
      failedTries: 0,
      fallbackReason: null,
    },
    effects: [{ type: 'speak', text: readback, lang: state.lang }],
  };
}

function confirmAndSave(state: VisitMachineState): {
  state: VisitMachineState;
  effects: VisitMachineEffect[];
} {
  if (state.phase !== 'awaitingConfirm' || !state.draft) {
    return { state, effects: [] };
  }

  const safety = state.safetyResult ?? evaluateVoice(state.draft, state.visitType);
  const visit = buildConfirmedVoiceVisit({
    extraction: state.draft,
    language: state.lang,
    safetyResult: safety,
    confirmed: true,
  });

  const effects: VisitMachineEffect[] = [{ type: 'save', visit }];

  if (safety.level === 'red') {
    effects.push({ type: 'speak', lineKey: 'danger', lang: state.lang });
    return {
      state: {
        ...state,
        phase: 'alert',
        lastSavedVisit: visit,
      },
      effects,
    };
  }

  if (!visit.next_visit.trim()) {
    effects.push({ type: 'speak', lineKey: 'nextVisit', lang: state.lang });
    effects.push({ type: 'listen', lang: state.lang });
    return {
      state: {
        ...state,
        phase: 'askNextVisit',
        lastSavedVisit: visit,
      },
      effects,
    };
  }

  effects.push({ type: 'speak', lineKey: 'saved', lang: state.lang });
  return {
    state: {
      ...state,
      phase: 'saved',
      draft: null,
      safetyResult: null,
      readback: '',
      lastSavedVisit: visit,
    },
    effects,
  };
}

export function step(
  state: VisitMachineState,
  event: VisitMachineEvent,
): { state: VisitMachineState; effects: VisitMachineEffect[] } {
  switch (event.type) {
    case 'SET_LANG': {
      return {
        state: {
          ...state,
          lang: event.lang,
          readback: state.draft ? buildReadback(state.draft, event.lang) : state.readback,
        },
        effects: [{ type: 'switchLang', lang: event.lang }],
      };
    }

    case 'RESET': {
      return {
        state: createInitialVisitState(state.lang),
        effects: [],
      };
    }

    case 'TAP_MIC': {
      return {
        state: {
          ...state,
          phase: 'listening',
          fallbackReason: null,
        },
        effects: [
          { type: 'speak', lineKey: 'start', lang: state.lang },
          { type: 'listen', lang: state.lang },
        ],
      };
    }

    case 'MIC_ERROR': {
      if (state.phase === 'askNextVisit') {
        return {
          state: {
            ...state,
            phase: 'saved',
            draft: null,
            safetyResult: null,
            readback: '',
          },
          effects: [{ type: 'speak', lineKey: 'saved', lang: state.lang }],
        };
      }
      return {
        state: {
          ...state,
          phase: 'tapFallback',
          fallbackReason: event.reason,
        },
        effects: [],
      };
    }

    case 'TTS_DONE': {
      if (state.phase === 'readback') {
        return {
          state: { ...state, phase: 'awaitingConfirm' },
          effects: [{ type: 'listen', lang: state.lang }],
        };
      }
      return { state, effects: [] };
    }

    case 'TAP_CONFIRM': {
      return confirmAndSave(state);
    }

    case 'TAP_REJECT': {
      if (state.phase === 'askNextVisit') {
        return {
          state: {
            ...state,
            phase: 'saved',
            draft: null,
            safetyResult: null,
            readback: '',
          },
          effects: [{ type: 'speak', lineKey: 'saved', lang: state.lang }],
        };
      }
      return {
        state: {
          ...createInitialVisitState(state.lang),
          lastSavedVisit: state.lastSavedVisit,
        },
        effects: [],
      };
    }

    case 'TAP_FILL_MISSING': {
      const base = state.draft ?? {
        ...voiceExtract('', state.lang),
        visit_type: 'other' as const,
      };
      const merged = applyCorrection(base, event.patch);
      return buildDraftState(state, merged, state.rawTranscript || 'manual tap');
    }

    case 'LLM_MERGE': {
      if (!state.draft || (state.phase !== 'readback' && state.phase !== 'awaitingConfirm')) {
        return { state, effects: [] };
      }
      const merged = mergeLlmExtraction(state.draft, event.extraction);
      const vt = inferVisitType(state.rawTranscript, merged);
      const safety = evaluateVoice(merged, vt);
      const readback = buildReadback(merged, state.lang);
      return {
        state: {
          ...state,
          draft: merged,
          visitType: vt,
          safetyResult: safety,
          readback,
        },
        effects: [],
      };
    }

    case 'DISMISS_ALERT': {
      if (state.phase !== 'alert') return { state, effects: [] };
      const visit = state.lastSavedVisit;
      if (visit && !visit.next_visit.trim()) {
        return {
          state: { ...state, phase: 'askNextVisit' },
          effects: [
            { type: 'speak', lineKey: 'nextVisit', lang: state.lang },
            { type: 'listen', lang: state.lang },
          ],
        };
      }
      return {
        state: {
          ...state,
          phase: 'saved',
          draft: null,
          safetyResult: null,
          readback: '',
        },
        effects: [{ type: 'speak', lineKey: 'saved', lang: state.lang }],
      };
    }

    case 'SPEECH_RESULT':
    case 'TYPED_SUBMIT': {
      const text = event.text.trim();
      const confidence = event.confidence === undefined ? 1 : event.confidence;

      // 1. Language switch command works from listening or awaitingConfirm
      if (parseLanguageSwitch(text)) {
        const newLang = nextVoiceLang(state.lang);
        const nextReadback = state.draft ? buildReadback(state.draft, newLang) : '';
        return {
          state: {
            ...state,
            lang: newLang,
            readback: nextReadback,
            phase: state.phase === 'awaitingConfirm' ? 'awaitingConfirm' : 'listening',
          },
          effects: [
            { type: 'switchLang', lang: newLang },
            { type: 'speak', lineKey: 'start', lang: newLang },
            { type: 'listen', lang: newLang },
          ],
        };
      }

      // 2. Answering "When is the next visit?"
      if (state.phase === 'askNextVisit') {
        const visitId = state.lastSavedVisit?.id;
        const decision = parseConfirm(text, state.lang);
        if (!text || decision === 'no' || /^(?:nothing|kuch nahi|koi nahi)$/i.test(text)) {
          return {
            state: {
              ...state,
              phase: 'saved',
              draft: null,
              safetyResult: null,
              readback: '',
            },
            effects: [{ type: 'speak', lineKey: 'saved', lang: state.lang }],
          };
        }
        const extractedNext = voiceExtract(text, state.lang).next_visit || text;
        const effects: VisitMachineEffect[] = [];
        if (visitId && extractedNext) {
          effects.push({ type: 'updateNextVisit', visitId, value: extractedNext });
        }
        effects.push({ type: 'speak', lineKey: 'saved', lang: state.lang });
        return {
          state: {
            ...state,
            phase: 'saved',
            draft: null,
            safetyResult: null,
            readback: '',
            lastSavedVisit: state.lastSavedVisit
              ? { ...state.lastSavedVisit, next_visit: extractedNext }
              : null,
          },
          effects,
        };
      }

      // 3. Low-confidence / noise guard (never extract, never save)
      if (isNotHeard(text, confidence)) {
        const tries = state.failedTries + 1;
        if (tries >= 2) {
          return {
            state: {
              ...state,
              phase: 'tapFallback',
              failedTries: tries,
              fallbackReason: 'low_confidence',
            },
            effects: [{ type: 'speak', lineKey: 'notHeard', lang: state.lang }],
          };
        }
        return {
          state: {
            ...state,
            phase: state.phase === 'awaitingConfirm' ? 'awaitingConfirm' : 'listening',
            failedTries: tries,
          },
          effects: [
            { type: 'speak', lineKey: 'notHeard', lang: state.lang },
            { type: 'listen', lang: state.lang },
          ],
        };
      }

      // 4. Out-of-scope dose / diagnosis question
      if (isOutOfScopeQuestion(text)) {
        return {
          state: {
            ...state,
            phase: 'idle',
            failedTries: 0,
          },
          effects: [{ type: 'speak', lineKey: 'outOfScope', lang: state.lang }],
        };
      }

      // 5. Confirmation or correction while awaitingConfirm
      if (state.phase === 'awaitingConfirm' && state.draft) {
        const decision = parseConfirm(text, state.lang);
        const patch = parseCorrection(text, state.lang);

        if (decision === 'yes' && !hasCorrectionPatch(patch)) {
          return confirmAndSave({ ...state, failedTries: 0 });
        }

        if (hasCorrectionPatch(patch)) {
          const updatedDraft = applyCorrection(state.draft, patch);
          const combinedRaw = [state.rawTranscript, text].filter(Boolean).join('. ');
          return buildDraftState({ ...state, failedTries: 0 }, updatedDraft, combinedRaw);
        }

        if (decision === 'no') {
          return {
            state: { ...state, failedTries: 0 },
            effects: [
              { type: 'speak', lineKey: 'start', lang: state.lang },
              { type: 'listen', lang: state.lang },
            ],
          };
        }
      }

      // 6. Fresh intake extraction
      const extracted = voiceExtract(text, state.lang);
      return buildDraftState(state, extracted, text);
    }
  }
}
