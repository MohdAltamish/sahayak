export type SpeechResult = {
  text: string;
  confidence: number | null;
  rawConfidence: number;
};

export function createTypedResult(
  text: string,
  simulatedConfidence: number | null = 1,
): SpeechResult {
  const clean = text.trim();
  const raw = simulatedConfidence ?? 0;
  return {
    text: clean,
    confidence: simulatedConfidence,
    rawConfidence: raw,
  };
}

export class TypedInput {
  isSupported(): boolean {
    return true;
  }

  submit(text: string, simulatedConfidence: number | null = 1): SpeechResult {
    return createTypedResult(text, simulatedConfidence);
  }
}
