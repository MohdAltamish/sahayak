import type { Extraction } from '../ai/schemas';

/**
 * Merge optional LLM extraction onto the local rule extraction.
 * - Never overwrites patient_name.
 * - Fills fields only where rule extraction found nothing.
 * - Never lets the model set danger flags (computed separately by voiceDanger).
 */
export function mergeLlmExtraction(ruleExt: Extraction, llmExt: Extraction): Extraction {
  const rv = ruleExt.vitals;
  const lv = llmExt.vitals ?? {};

  const ruleFoundSymptoms =
    ruleExt.symptoms.length > 0 || ruleExt.other_symptoms.length > 0;

  return {
    ...ruleExt,
    // Never overwrite patient_name from the model
    patient_name: ruleExt.patient_name,
    age_or_pregnancy_month:
      ruleExt.age_or_pregnancy_month || llmExt.age_or_pregnancy_month || '',
    is_pregnant: ruleExt.is_pregnant || Boolean(llmExt.is_pregnant),
    vitals: {
      bp_systolic: rv.bp_systolic ?? lv.bp_systolic ?? null,
      bp_diastolic: rv.bp_diastolic ?? lv.bp_diastolic ?? null,
      weight_kg: rv.weight_kg ?? lv.weight_kg ?? null,
      temperature_c: rv.temperature_c ?? lv.temperature_c ?? null,
      pulse: rv.pulse ?? lv.pulse ?? null,
      respiratory_rate: rv.respiratory_rate ?? lv.respiratory_rate ?? null,
      sugar: rv.sugar ?? lv.sugar ?? null,
    },
    symptoms: ruleFoundSymptoms ? [...ruleExt.symptoms] : [...(llmExt.symptoms ?? [])],
    other_symptoms:
      ruleExt.other_symptoms.length > 0
        ? [...ruleExt.other_symptoms]
        : [...(llmExt.other_symptoms ?? [])],
    medicines_given:
      ruleExt.medicines_given.length > 0
        ? [...ruleExt.medicines_given]
        : [...(llmExt.medicines_given ?? [])],
    next_visit: ruleExt.next_visit || llmExt.next_visit || '',
    unclear:
      ruleExt.unclear.length > 0 ? [...ruleExt.unclear] : [...(llmExt.unclear ?? [])],
    summary_en: ruleExt.summary_en || llmExt.summary_en || '',
  };
}
