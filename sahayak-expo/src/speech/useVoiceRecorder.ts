import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import type {
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition';
import { loadVoicePrefs } from '../store/preferences';
import { isDeviceOnline, refreshNetworkStatus } from '../store/syncQueue';
import { VOICE_SPEECH_LOCALE, type VoiceLang } from '../voice/langs';
import { stopSpeaking } from './SpeechOutput';
import { checkClipSize, mimeFromUri } from './audioClip';
import { mapSpeechError, mergeSpeechChunk, pickBestSpeechLocale } from './offlineSpeech';

export type RecordedClip = { base64: string; mime: string; uri: string };

export type StopResult =
  | { ok: true; kind: 'clip'; clip: RecordedClip }
  | { ok: true; kind: 'text'; text: string }
  | { ok: false; error: string };

export type StartVoiceOptions = {
  lang?: VoiceLang;
  onInterim?: (text: string) => void;
  onAutoFinish?: (result: StopResult) => void;
};

export type OfflinePackResult =
  | { ok: true; status: string; message: string }
  | { ok: false; error: string };

type SpeechModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
type ListenerSub = { remove: () => void };

export function getSpeechModule(): SpeechModule | null {
  try {
    // Loaded dynamically so Expo Go and Jest do not crash if native module is absent.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-speech-recognition');
    return mod?.ExpoSpeechRecognitionModule ?? null;
  } catch {
    return null;
  }
}

export async function checkOfflineVoiceInstalled(lang: VoiceLang): Promise<{
  available: boolean;
  onDeviceSupported: boolean;
  installed: boolean;
  locale: string;
}> {
  const speech = getSpeechModule();
  const desired = VOICE_SPEECH_LOCALE[lang] ?? 'hi-IN';
  if (!speech) {
    return { available: false, onDeviceSupported: false, installed: false, locale: desired };
  }
  const onDeviceSupported = Boolean(speech.supportsOnDeviceRecognition?.());
  if (!onDeviceSupported) {
    return { available: true, onDeviceSupported: false, installed: false, locale: desired };
  }
  try {
    const supported = await speech.getSupportedLocales({});
    const pick = pickBestSpeechLocale(lang, supported.installedLocales);
    return {
      available: true,
      onDeviceSupported: true,
      installed: pick.installedOffline,
      locale: pick.locale,
    };
  } catch {
    return { available: true, onDeviceSupported: true, installed: false, locale: desired };
  }
}

export async function downloadOfflineVoicePack(lang: VoiceLang): Promise<OfflinePackResult> {
  const speech = getSpeechModule();
  if (!speech) {
    return {
      ok: false,
      error: 'Offline voice download needs the Sahayak Android APK build (not Expo Go).',
    };
  }
  if (Platform.OS !== 'android') {
    return { ok: false, error: 'Offline voice pack download is for Android devices.' };
  }
  const locale = VOICE_SPEECH_LOCALE[lang] ?? 'hi-IN';
  try {
    const res = await speech.androidTriggerOfflineModelDownload({ locale });
    return { ok: true, status: res.status, message: res.message };
  } catch (err: any) {
    return {
      ok: false,
      error: String(
        err?.message ||
          'Open Android Settings → Google → Voice → Offline speech recognition to download this language.',
      ),
    };
  }
}

/**
 * Unified voice capture hook:
 * - On-device Android/iOS speech recognition when Cloud voice is off or offline
 * - Cloud audio recording (expo-audio -> /api/transcribe) when Cloud voice is on & online
 */
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);

  const modeRef = useRef<'none' | 'local' | 'cloud'>('none');
  const activeRef = useRef(false);
  const startingRef = useRef(false);
  const subsRef = useRef<ListenerSub[]>([]);
  const committedRef = useRef('');
  const latestRef = useRef('');
  const errorRef = useRef<string | null>(null);
  const endResolveRef = useRef<(() => void) | null>(null);
  const optionsRef = useRef<StartVoiceOptions>({});

  const cleanupSpeechListeners = useCallback(() => {
    for (const sub of subsRef.current) {
      try {
        sub.remove();
      } catch {
        // ignore listener removal error
      }
    }
    subsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      cleanupSpeechListeners();
      if (activeRef.current) {
        activeRef.current = false;
        if (modeRef.current === 'local') {
          try {
            getSpeechModule()?.abort();
          } catch {
            // ignore abort error
          }
        } else if (modeRef.current === 'cloud') {
          void recorder.stop().catch(() => {});
        }
      }
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
  }, [cleanupSpeechListeners, recorder]);

  const buildLocalResult = useCallback((): StopResult => {
    const text = latestRef.current.trim();
    if (text) return { ok: true, kind: 'text', text };
    return {
      ok: false,
      error: errorRef.current || 'No speech was heard. Tap the mic and speak clearly, or type below.',
    };
  }, []);

  const start = useCallback(
    async (opts: StartVoiceOptions = {}): Promise<{ ok: boolean; error?: string }> => {
      if (activeRef.current || startingRef.current) {
        return { ok: false, error: 'Microphone is already active.' };
      }
      startingRef.current = true;
      optionsRef.current = opts;

      try {
        const [prefs, online] = await Promise.all([
          loadVoicePrefs(),
          refreshNetworkStatus().catch(() => isDeviceOnline()),
        ]);

        // Cloud audio capture path (only when user opted into Cloud voice AND online)
        if (prefs.cloudVoice && online) {
          try {
            const perm = await requestRecordingPermissionsAsync();
            if (!perm.granted) {
              return { ok: false, error: 'Microphone permission is needed to record visit audio.' };
            }
            stopSpeaking();
            await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
            await recorder.prepareToRecordAsync();
            recorder.record();
            modeRef.current = 'cloud';
            activeRef.current = true;
            setRecording(true);
            return { ok: true };
          } catch {
            modeRef.current = 'none';
            activeRef.current = false;
            setRecording(false);
            return {
              ok: false,
              error: 'Microphone unavailable in this environment. Type below or tap a sample.',
            };
          }
        }

        // On-device speech recognition path (works offline & with Cloud voice off)
        const speech = getSpeechModule();
        if (!speech) {
          return {
            ok: false,
            error:
              'On-device voice requires the Sahayak Android APK build (not Expo Go). Type below, tap a sample, or turn on Cloud voice in Settings.',
          };
        }

        const perm = await speech.requestPermissionsAsync();
        if (!perm.granted) {
          return { ok: false, error: 'Microphone and speech recognition permissions are required.' };
        }
        if (!speech.isRecognitionAvailable()) {
          return {
            ok: false,
            error: 'Speech recognition service is unavailable on this phone. Type below or tap a sample.',
          };
        }

        // Ensure previous native recognizer instance is not busy before starting a new session.
        const currentState = await speech.getStateAsync().catch(() => 'inactive');
        if (currentState !== 'inactive') {
          try {
            speech.abort();
          } catch {
            // ignore abort error
          }
          await new Promise((r) => setTimeout(r, 80));
        }

        const langCode = opts.lang ?? 'hi';
        let locale = VOICE_SPEECH_LOCALE[langCode] ?? 'hi-IN';
        let useStrictOnDevice = false;

        if (!online && speech.supportsOnDeviceRecognition()) {
          try {
            const supported = await speech.getSupportedLocales({});
            const pick = pickBestSpeechLocale(langCode, supported.installedLocales);
            locale = pick.locale;
            useStrictOnDevice = pick.installedOffline;
          } catch {
            // Some OEMs throw in getSupportedLocales; fall back to EXTRA_PREFER_OFFLINE.
          }
        }

        stopSpeaking();
        cleanupSpeechListeners();
        committedRef.current = '';
        latestRef.current = '';
        errorRef.current = null;
        endResolveRef.current = null;

        subsRef.current = [
          speech.addListener('result', (ev: ExpoSpeechRecognitionResultEvent) => {
            const heard = ev.results?.[0]?.transcript ?? '';
            const merged = mergeSpeechChunk(committedRef.current, heard, Boolean(ev.isFinal));
            committedRef.current = merged.committed;
            latestRef.current = merged.combined;
            if (merged.combined) {
              optionsRef.current.onInterim?.(merged.combined);
            }
          }),
          speech.addListener('error', (ev: ExpoSpeechRecognitionErrorEvent) => {
            if (ev.error === 'aborted') return;
            errorRef.current = mapSpeechError(ev);
          }),
          speech.addListener('end', () => {
            if (endResolveRef.current) {
              const resolve = endResolveRef.current;
              endResolveRef.current = null;
              resolve();
              return;
            }
            // Recognition ended automatically (e.g., pause/silence or error) before user tapped stop.
            if (activeRef.current && modeRef.current === 'local') {
              activeRef.current = false;
              modeRef.current = 'none';
              setRecording(false);
              cleanupSpeechListeners();
              optionsRef.current.onAutoFinish?.(buildLocalResult());
            }
          }),
        ];

        modeRef.current = 'local';
        activeRef.current = true;
        setRecording(true);

        speech.start({
          lang: locale,
          interimResults: true,
          continuous: true,
          addsPunctuation: true,
          requiresOnDeviceRecognition: useStrictOnDevice,
          androidIntentOptions:
            Platform.OS === 'android' && !online && !useStrictOnDevice
              ? ({ EXTRA_PREFER_OFFLINE: true } as any)
              : undefined,
          contextualStrings: ['BP', 'iron', 'fever', 'pregnant', 'headache', 'swelling', 'bleeding'],
        });

        return { ok: true };
      } catch (err: any) {
        cleanupSpeechListeners();
        modeRef.current = 'none';
        activeRef.current = false;
        setRecording(false);
        return {
          ok: false,
          error: String(err?.message || 'Could not start speech recognition on this device.'),
        };
      } finally {
        startingRef.current = false;
      }
    },
    [buildLocalResult, cleanupSpeechListeners, recorder],
  );

  const stop = useCallback(async (): Promise<StopResult> => {
    const mode = modeRef.current;
    activeRef.current = false;
    modeRef.current = 'none';
    setRecording(false);

    if (mode === 'local') {
      const speech = getSpeechModule();
      if (!speech) {
        cleanupSpeechListeners();
        return { ok: false, error: 'Speech recognition module unavailable.' };
      }
      try {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            endResolveRef.current = null;
            // Force native teardown so the recognizer is never left busy for the next tap.
            try {
              speech.abort();
            } catch {
              // ignore abort error
            }
            resolve();
          }, 1800);
          endResolveRef.current = () => {
            clearTimeout(timer);
            resolve();
          };
          speech.stop();
        });
      } catch {
        try {
          speech.abort();
        } catch {
          // ignore abort error
        }
      } finally {
        cleanupSpeechListeners();
      }
      return buildLocalResult();
    }

    if (mode === 'cloud') {
      try {
        await recorder.stop();
        // Switch back to playback mode so text-to-speech uses the loudspeaker.
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
        const uri = recorder.uri;
        if (!uri) return { ok: false, error: 'No audio file captured. Type or pick a sample below.' };
        const base64 = await new File(uri).base64();
        const size = checkClipSize(base64);
        if (!size.ok) {
          return {
            ok: false,
            error:
              size.reason === 'too_short'
                ? 'The recording was too short. Hold on a little longer and speak.'
                : 'The recording is longer than 2 minutes. Please record one visit at a time.',
          };
        }
        return { ok: true, kind: 'clip', clip: { base64, mime: mimeFromUri(uri), uri } };
      } catch (err: any) {
        return { ok: false, error: String(err?.message || 'Microphone stop error.') };
      }
    }

    return { ok: false, error: 'Voice recording is not active.' };
  }, [buildLocalResult, cleanupSpeechListeners, recorder]);

  return { recording, start, stop };
}
