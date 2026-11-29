import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { loadVoicePrefs } from '../store/preferences';
import { stopSpeaking } from './SpeechOutput';
import { checkClipSize, mimeFromUri } from './audioClip';

export type RecordedClip = { base64: string; mime: string; uri: string };

export type StopResult =
  | { ok: true; clip: RecordedClip }
  | { ok: false; error: string };

/**
 * Microphone recorder built on expo-audio (SDK 58 replacement for expo-av).
 * Stops any text-to-speech first so the mic never listens while the app speaks.
 */
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const activeRef = useRef(false);

  useEffect(() => {
    return () => {
      if (activeRef.current) {
        activeRef.current = false;
        void recorder.stop().catch(() => {});
      }
      void setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
  }, [recorder]);

  const start = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const prefs = await loadVoicePrefs();
    if (!prefs.cloudVoice) {
      return {
        ok: false,
        error:
          'Cloud voice is off. Recording sends audio to the Sahayak server for transcription. Turn on "Cloud voice" in Settings, or type the visit below.',
      };
    }
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        return { ok: false, error: 'Microphone permission is needed to record visit audio.' };
      }
      stopSpeaking();
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      activeRef.current = true;
      setRecording(true);
      return { ok: true };
    } catch {
      activeRef.current = false;
      setRecording(false);
      return {
        ok: false,
        error: 'Microphone unavailable in this environment. Type below or tap a sample.',
      };
    }
  }, [recorder]);

  const stop = useCallback(async (): Promise<StopResult> => {
    activeRef.current = false;
    setRecording(false);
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
      return { ok: true, clip: { base64, mime: mimeFromUri(uri), uri } };
    } catch (err: any) {
      return { ok: false, error: String(err?.message || 'Microphone stop error.') };
    }
  }, [recorder]);

  return { recording, start, stop };
}
