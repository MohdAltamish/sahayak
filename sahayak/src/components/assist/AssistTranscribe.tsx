import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Icon from '../Icon';
import { transcribeAudioClip } from '../../ai/client';
import { WebSpeechInput } from '../../speech/WebSpeechInput';
import { ALL_VOICE_LANGS, type VoiceLang } from '../../voice/langs';
import { Notice } from '../../ui/Notice';
import { ASSIST_STRINGS } from './assistLocales';

type Props = {
  lang: VoiceLang;
  hasSttKey: boolean;
  onSendToChat: (text: string) => void;
};

const MAX_RAW_AUDIO_BYTES = 2.8 * 1024 * 1024;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed reading audio file'));
    reader.readAsDataURL(blob);
  });
}

export default function AssistTranscribe({ lang, hasSttKey, onSendToChat }: Props) {
  const navigate = useNavigate();
  const strings = ASSIST_STRINGS[lang] ?? ASSIST_STRINGS.en;
  const langMeta = ALL_VOICE_LANGS.find((l) => l.code === lang) ?? ALL_VOICE_LANGS[0];

  const [transcript, setTranscript] = useState('');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<WebSpeechInput | null>(null);

  useEffect(() => {
    return () => {
      speechRef.current?.abort();
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        mediaRecRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleRecordClick = async () => {
    if (recording) {
      speechRef.current?.stop();
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        mediaRecRef.current.stop();
      }
      setRecording(false);
      return;
    }

    setNotice(null);

    // Prefer MediaRecorder -> server STT when STT/Gemini key is configured
    if (hasSttKey && typeof MediaRecorder !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        rec.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        rec.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          if (blob.size > MAX_RAW_AUDIO_BYTES) {
            setNotice('Recording exceeds ~2 minutes limit. Keep clips short.');
            return;
          }
          setBusy(true);
          try {
            const b64 = await blobToBase64(blob);
            const res = await transcribeAudioClip({
              audioBase64: b64,
              mime: blob.type || 'audio/webm',
              language: lang,
            });
            if (res.ok && res.text) {
              setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${res.text}` : res.text!));
            } else {
              setNotice(res.error || 'Could not transcribe recording.');
            }
          } finally {
            setBusy(false);
          }
        };
        mediaRecRef.current = rec;
        rec.start();
        setRecording(true);
        return;
      } catch {
        setNotice('Could not access microphone for audio recording.');
        return;
      }
    }

    // Keyless / browser fallback: WebSpeechInput in the chosen regional language
    if (!WebSpeechInput.isSupported()) {
      setNotice('Browser speech dictation unavailable here. Upload an audio clip with a server STT key, or type below.');
      return;
    }

    const base = transcript.trim();
    const input = new WebSpeechInput();
    speechRef.current = input;
    setRecording(true);
    try {
      const res = await input.listen(lang, {
        onProgress: (fin, inter) => {
          const heard = [fin, inter].filter(Boolean).join(' ').trim();
          if (heard) setTranscript(base ? `${base} ${heard}` : heard);
        },
      });
      if (res.text.trim()) {
        setTranscript(base ? `${base} ${res.text.trim()}` : res.text.trim());
      }
    } catch (err: any) {
      if (!err?.aborted) {
        setNotice(`Speech recognition interrupted for ${langMeta.native}. Check mic permission or type directly.`);
      }
    } finally {
      speechRef.current = null;
      setRecording(false);
    }
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setNotice(null);
    if (file.size > MAX_RAW_AUDIO_BYTES) {
      setNotice('Audio file is too large (keep clips under ~2.8 MB).');
      return;
    }
    if (!hasSttKey) {
      setNotice(
        `Uploaded audio transcription needs GEMINI_API_KEY or LLM_API_KEY configured on the server. Tap "${strings.recordAudio}" for browser dictation in ${langMeta.native}.`,
      );
      return;
    }
    setBusy(true);
    try {
      const b64 = await blobToBase64(file);
      const res = await transcribeAudioClip({
        audioBase64: b64,
        mime: file.type || 'audio/webm',
        language: lang,
      });
      if (res.ok && res.text) {
        setTranscript((prev) => (prev.trim() ? `${prev.trim()} ${res.text}` : res.text!));
      } else {
        setNotice(res.error || 'Could not transcribe uploaded audio.');
      }
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-4">
      {/* Powder Sky Transcribe Card (Screenshot 3) */}
      <div className="rounded-lg bg-sky text-ink p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="t-title text-ink">{strings.transcribeTitle}</h2>
          <p className="t-body-md text-muted">
            Record from your microphone or upload a voice clip to transcribe in {langMeta.native} ({langMeta.label}).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRecordClick()}
            className={[
              'min-h-[56px] rounded-md px-5 inline-flex items-center justify-center gap-2 t-label transition-transform duration-120 active:scale-[0.98] disabled:opacity-50',
              recording ? 'bg-danger text-white' : 'bg-ink text-alabaster hover:opacity-95',
            ].join(' ')}
          >
            <Icon name={recording ? 'stop' : 'mic'} size={20} />
            <span>{recording ? strings.stopRecording : strings.recordAudio}</span>
          </button>

          <button
            type="button"
            disabled={busy || recording}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[56px] rounded-md border-[1.5px] border-ink bg-field text-ink px-5 inline-flex items-center justify-center gap-2 t-label hover:bg-container transition-colors disabled:opacity-50"
          >
            <Icon name="upload" size={20} />
            <span>{busy ? 'Transcribing…' : strings.uploadAudio}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
          />
        </div>
      </div>

      {notice && (
        <Notice tone="warn" icon="info">
          {notice}
        </Notice>
      )}

      {/* Transcript box */}
      <div className="space-y-2">
        <label htmlFor="assist-transcript-box" className="block t-label text-ink">
          Transcript · {hasSttKey ? 'Cloud Speech AI' : 'Regional Speech'} ({langMeta.native})
        </label>
        <textarea
          id="assist-transcript-box"
          rows={5}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={strings.transcriptPlaceholder}
          className="w-full rounded-lg border-[1.5px] border-outline bg-field p-4 t-body text-ink placeholder:text-muted focus:border-ink"
        />

        {transcript.trim() && (
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSendToChat(transcript.trim())}
              className="min-h-[48px] px-4 rounded-md bg-ink text-alabaster t-label inline-flex items-center gap-1.5"
            >
              <Icon name="chat" size={16} />
              <span>Ask in Chat</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('prefill_transcript', transcript.trim());
                navigate('/record');
              }}
              className="min-h-[48px] px-4 rounded-md border-[1.5px] border-ink text-ink t-label inline-flex items-center gap-1.5 hover:bg-ink/5"
            >
              <Icon name="clipboard" size={16} />
              <span>Use in Record Visit</span>
            </button>
            <button
              type="button"
              onClick={() => setTranscript('')}
              className="min-h-[48px] px-3 text-[13px] font-medium text-muted underline"
            >
              Clear
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
