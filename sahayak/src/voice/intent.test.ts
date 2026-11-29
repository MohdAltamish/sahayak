import { describe, it, expect } from 'vitest';
import {
  applyCorrection,
  parseConfirm,
  parseCorrection,
  parseLanguageSwitch,
  isOutOfScopeQuestion,
} from './intent';
import { voiceExtract } from '../extract/voiceExtract';

describe('intent parsing', () => {
  it('parses yes/no across hi, mr, ta, and en', () => {
    expect(parseConfirm('haan', 'hi')).toBe('yes');
    expect(parseConfirm('हाँ सही है', 'hi')).toBe('yes');
    expect(parseConfirm('जी ठीक है', 'hi')).toBe('yes');
    expect(parseConfirm('nahi', 'hi')).toBe('no');
    expect(parseConfirm('नहीं ग़लत', 'hi')).toBe('no');

    expect(parseConfirm('होय बरोबर', 'mr')).toBe('yes');
    expect(parseConfirm('नाही चूक', 'mr')).toBe('no');

    expect(parseConfirm('ஆம் சரி', 'ta')).toBe('yes');
    expect(parseConfirm('இல்லை தவறு', 'ta')).toBe('no');

    expect(parseConfirm('yes correct', 'en')).toBe('yes');
    expect(parseConfirm('no wrong', 'en')).toBe('no');

    expect(parseConfirm('bukhar hai', 'hi')).toBe('unknown');
  });

  it('correction touches only the corrected field and keeps prior fields + first correction', () => {
    const initial = voiceExtract(
      'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
      'hi',
    );

    const patch1 = parseCorrection('nahi, BP 140 by 90', 'hi');
    expect(patch1.vitals?.bp_systolic).toBe(140);
    expect(patch1.vitals?.bp_diastolic).toBe(90);
    expect(patch1.patient_name).toBeUndefined();
    expect(patch1.medicines_given).toBeUndefined();

    const afterFirst = applyCorrection(initial, patch1);
    expect(afterFirst.patient_name).toBe('Sunita Devi');
    expect(afterFirst.age_or_pregnancy_month).toBe('8 months pregnant');
    expect(afterFirst.vitals.bp_systolic).toBe(140);
    expect(afterFirst.vitals.bp_diastolic).toBe(90);
    expect(afterFirst.other_symptoms).toContain('headache for 2 days');
    expect(afterFirst.medicines_given).toEqual(['iron tablets']);

    const patch2 = parseCorrection('nahi, weight 56 kg', 'hi');
    const afterSecond = applyCorrection(afterFirst, patch2);
    expect(afterSecond.vitals.bp_systolic).toBe(140);
    expect(afterSecond.vitals.bp_diastolic).toBe(90);
    expect(afterSecond.vitals.weight_kg).toBe(56);
    expect(afterSecond.patient_name).toBe('Sunita Devi');
  });

  it('never alters patient name on correction unless user gives a name marker', () => {
    const initial = voiceExtract('Sunita Devi, BP 150 by 100', 'hi');
    const patchNoMarker = parseCorrection('nahi, Kavita, BP 120 by 80', 'hi');
    const merged1 = applyCorrection(initial, patchNoMarker);
    expect(merged1.patient_name).toBe('Sunita Devi');
    expect(merged1.vitals.bp_systolic).toBe(120);

    const patchWithMarker = parseCorrection('nahi, Kavita ko BP 120 by 80', 'hi');
    const merged2 = applyCorrection(initial, patchWithMarker);
    expect(merged2.patient_name).toBe('Kavita');
  });

  it('detects language-switch phrases', () => {
    expect(parseLanguageSwitch('bhasha badlo')).toBe(true);
    expect(parseLanguageSwitch('भाषा बदलो')).toBe(true);
    expect(parseLanguageSwitch('भाषा बदला')).toBe(true);
    expect(parseLanguageSwitch('மொழி மாற்று')).toBe(true);
    expect(parseLanguageSwitch('change language')).toBe(true);
    expect(parseLanguageSwitch('BP 120 by 80')).toBe(false);
  });

  it('detects out-of-scope dose/medicine/diagnosis questions', () => {
    expect(isOutOfScopeQuestion('kitni mg paracetamol dose dein?')).toBe(true);
    expect(isOutOfScopeQuestion('which antibiotic tablet should I give')).toBe(true);
    expect(isOutOfScopeQuestion('Sunita Devi BP 150 by 100 iron ki goli di')).toBe(false);
  });
});
