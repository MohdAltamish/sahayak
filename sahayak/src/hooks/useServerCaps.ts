import { useEffect, useState } from 'react';

export type ServerCaps = {
  llm: boolean;
  stt: boolean;
  tts: boolean;
};

const DEFAULT_CAPS: ServerCaps = { llm: false, stt: false, tts: false };

let cachedCaps: ServerCaps | null = null;
let inflight: Promise<ServerCaps> | null = null;

export async function getServerCaps(): Promise<ServerCaps> {
  if (cachedCaps) return cachedCaps;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) return DEFAULT_CAPS;
      const data = await res.json();
      const caps: ServerCaps = {
        llm: Boolean(data?.llm),
        stt: Boolean(data?.stt),
        tts: Boolean(data?.tts),
      };
      cachedCaps = caps;
      return caps;
    } catch {
      return DEFAULT_CAPS;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export function resetServerCapsCache(): void {
  cachedCaps = null;
  inflight = null;
}

export function useServerCaps(): ServerCaps & { loaded: boolean } {
  const [caps, setCaps] = useState<ServerCaps>(cachedCaps ?? DEFAULT_CAPS);
  const [loaded, setLoaded] = useState<boolean>(cachedCaps !== null);

  useEffect(() => {
    let cancelled = false;
    void getServerCaps().then((next) => {
      if (cancelled) return;
      setCaps(next);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { ...caps, loaded };
}
