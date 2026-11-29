import { describe, it, expect } from 'vitest';
import { mergeLlmExtraction } from './mergeLlmExtraction';
import { emptyExtraction } from '../ai/schemas';
import { voiceExtract } from './voiceExtract';

describe('mergeLlmExtraction', () => {
  it('fills only empty fields and never overwrites patient_name or non-empty rule fields', () => {
    const rule = voiceExtract(
      'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
      'hi',
    );
    const llm = {
      ...emptyExtraction('anc'),
      patient_name: 'Sunita Kumari',
      age_or_pregnancy_month: '9 months pregnant',
      is_pregnant: true,
      vitals: { bp_systolic: 120, bp_diastolic: 80, sugar: 135, weight_kg: 58 },
      symptoms: ['severe_headache'],
      other_symptoms: ['something else'],
      medicines_given: ['calcium tablets'],
      next_visit: 'next Friday',
      summary_en: 'Pregnant woman with headache and high BP.',
    };

    const merged = mergeLlmExtraction(rule, llm);

    expect(merged.patient_name).toBe('Sunita Devi');
    expect(merged.age_or_pregnancy_month).toBe('8 months pregnant');
    expect(merged.vitals.bp_systolic).toBe(150);
    expect(merged.vitals.bp_diastolic).toBe(100);
    // Empty rule vitals get filled from LLM
    expect(merged.vitals.sugar).toBe(135);
    expect(merged.vitals.weight_kg).toBe(58);
    // Rule had other_symptoms and medicines_given -> kept
    expect(merged.other_symptoms).toEqual(['headache for 2 days']);
    expect(merged.medicines_given).toEqual(['iron tablets']);
    // Rule had empty next_visit and summary_en -> filled
    expect(merged.next_visit).toBe('next Friday');
    expect(merged.summary_en).toBe('Pregnant woman with headache and high BP.');
  });

  it('fills symptoms when voiceExtract found none', () => {
    const rule = emptyExtraction('anc');
    const llm = {
      ...emptyExtraction('anc'),
      symptoms: ['blurred_vision'],
      vitals: { bp_systolic: 145, bp_diastolic: 95 },
    };

    const merged = mergeLlmExtraction(rule, llm);
    expect(merged.symptoms).toEqual(['blurred_vision']);
    expect(merged.vitals.bp_systolic).toBe(145);
    expect(merged.patient_name).toBe('');
  });
});
