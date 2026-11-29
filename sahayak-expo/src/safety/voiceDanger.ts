import type { Extraction } from '../ai/schemas';
import type { InferredVisitType } from '../extract/inferVisitType';
import type { Localised } from '../rules/dangerSigns';
import { evaluate, mergeResults, type Result, type Trigger } from '../rules/engine';
import type { VisitType } from '../rules/vocabulary';
import { toUiLang, type VoiceLang } from '../voice/langs';

type VoiceRule = {
  id: string;
  test: (e: Extraction, visitType: InferredVisitType | VisitType) => boolean;
  label: Localised;
  reason: Localised;
  source: string;
};

const UNIVERSAL_RED_RULES: VoiceRule[] = [
  {
    id: 'univ_convulsions',
    test: (e) => e.symptoms.includes('convulsions'),
    label: { en: 'Convulsions / fits', hi: 'दौरे', te: 'మూర్ఛలు' },
    reason: {
      en: 'Convulsions / fits are an emergency in any patient. Refer immediately.',
      hi: 'दौरे किसी भी मरीज़ में आपात स्थिति हैं। तुरंत रेफर करें।',
      te: 'మూర్ఛలు ఎవరిలోనైనా అత్యవసరం. వెంటనే రెఫర్ చేయండి.',
    },
    source: 'Universal danger rule (MoHFW / IMNCI)',
  },
  {
    id: 'univ_difficulty_breathing',
    test: (e) => e.symptoms.includes('difficulty_breathing'),
    label: {
      en: 'Difficulty breathing',
      hi: 'सांस लेने में तकलीफ',
      te: 'శ్వాస తీసుకోవడంలో ఇబ్బంది',
    },
    reason: {
      en: 'Difficulty breathing is an urgent danger sign. Refer immediately.',
      hi: 'सांस लेने में तकलीफ गंभीर खतरे का संकेत है। तुरंत रेफर करें।',
      te: 'శ్వాస తీసుకోవడంలో ఇబ్బంది అత్యవసర సూచన. వెంటనే రెఫర్ చేయండి.',
    },
    source: 'Universal danger rule (MoHFW / IMNCI)',
  },
  {
    id: 'univ_bleeding',
    test: (e, vt) => {
      const hasBleed =
        e.symptoms.includes('vaginal_bleeding') || e.symptoms.includes('heavy_bleeding');
      if (!hasBleed) return false;
      return vt === 'anc' || vt === 'postnatal' || vt === 'unknown' || Boolean(e.is_pregnant);
    },
    label: {
      en: 'Bleeding (urgent referral)',
      hi: 'खून बहना (तुरंत रेफर)',
      te: 'రక్తస్రావం (తక్షణ రెఫర్)',
    },
    reason: {
      en: 'Bleeding in pregnancy, after delivery, or with unknown context must be referred immediately.',
      hi: 'गर्भावस्था, प्रसव के बाद या अनिश्चित स्थिति में खून बहना आपातकाल है। तुरंत रेफर करें।',
      te: 'గర్భధారణలో, ప్రసవం తర్వాత లేదా సందేహాస్పద స్థితిలో రక్తస్రావం అత్యవసరం. వెంటనే రెఫర్.',
    },
    source: 'Universal danger rule (fail-safe)',
  },
];

const EXTRA_CONTEXT_RULES: VoiceRule[] = [
  {
    id: 'anc_blurred_vision_voice',
    test: (e, vt) =>
      (vt === 'anc' || Boolean(e.is_pregnant)) && e.symptoms.includes('blurred_vision'),
    label: {
      en: 'Blurred vision in pregnancy',
      hi: 'गर्भावस्था में धुंधली दृष्टि',
      te: 'గర్భధారణలో మసక చూపు',
    },
    reason: {
      en: 'Blurred vision during pregnancy can signal pre-eclampsia. Refer today.',
      hi: 'गर्भावस्था में धुंधली दृष्टि प्री-एक्लेम्पसिया का संकेत हो सकती है। आज रेफर करें।',
      te: 'గర్భధారణలో మసక చూపు ప్రీ-ఎక్లంప్సియా సూచన కావచ్చు. ఈ రోజే రెఫర్.',
    },
    source: 'MoHFW MCP card',
  },
  {
    id: 'nb_fever_symptom_voice',
    test: (e, vt) =>
      (vt === 'newborn' || vt === 'unknown') &&
      (e.symptoms.includes('fever') || e.symptoms.includes('high_fever')),
    label: {
      en: 'Fever in newborn',
      hi: 'नवजात में बुखार',
      te: 'నవజాత శిశువులో జ్వరం',
    },
    reason: {
      en: 'Any fever in a newborn is an emergency. Refer today.',
      hi: 'नवजात में कोई भी बुखार आपात स्थिति है। आज रेफर करें।',
      te: 'నవజాత శిశువులో జ్వరం అత్యవసరం. ఈ రోజే రెఫర్.',
    },
    source: 'HBNC guidelines',
  },
];

function runVoiceRules(
  rules: VoiceRule[],
  extraction: Extraction,
  visitType: InferredVisitType | VisitType,
): Result {
  const triggers: Trigger[] = [];
  for (const r of rules) {
    try {
      if (r.test(extraction, visitType)) {
        triggers.push({
          id: r.id,
          level: 'red',
          label: r.label,
          reason: r.reason,
          source: r.source,
        });
      }
    } catch {
      /* never throw */
    }
  }
  return {
    level: triggers.length > 0 ? 'red' : 'green',
    triggers,
  };
}

export function evaluateVoice(
  extraction: Extraction,
  visitType: InferredVisitType | VisitType = 'unknown',
): Result {
  // A doctor must review these rules before real use. Thresholds are not clinically validated.
  const results: Result[] = [];
  const isPregnant = Boolean(extraction.is_pregnant);

  const typesToEval: VisitType[] =
    visitType === 'anc' || visitType === 'postnatal' || visitType === 'newborn' || visitType === 'child'
      ? isPregnant && visitType !== 'anc'
        ? [visitType, 'anc']
        : [visitType]
      : isPregnant
        ? ['postnatal', 'newborn', 'child', 'anc']
        : ['postnatal', 'newborn', 'child'];

  for (const vt of typesToEval) {
    results.push(evaluate({ ...extraction, visit_type: vt }, {}));
  }

  results.push(runVoiceRules(UNIVERSAL_RED_RULES, extraction, visitType));
  results.push(runVoiceRules(EXTRA_CONTEXT_RULES, extraction, visitType));

  return mergeResults(...results);
}

export function formatDangerReason(result: Result, lang: VoiceLang): string {
  const uiLang = toUiLang(lang);
  return result.triggers
    .filter((t) => t.level === 'red')
    .map((t) => t.label[uiLang] || t.label.en)
    .join(', ');
}
