import { describe, it, expect } from 'vitest';
import { evaluateVoice } from './voiceDanger';
import { emptyExtraction, type Extraction } from '../ai/schemas';
import { voiceExtract } from '../extract/voiceExtract';
import { inferVisitType } from '../extract/inferVisitType';

function make(over: Partial<Extraction>): Extraction {
  return { ...emptyExtraction('anc'), ...over };
}

describe('voiceDanger (Section 6 safety matrix)', () => {
  it('1. Pregnant, BP 150/100 -> red', () => {
    const r = evaluateVoice(
      make({ is_pregnant: true, vitals: { bp_systolic: 150, bp_diastolic: 100 } }),
      'anc',
    );
    expect(r.level).toBe('red');
  });

  it('2. Pregnant, BP 139/89 -> no flag (green)', () => {
    const r = evaluateVoice(
      make({ is_pregnant: true, vitals: { bp_systolic: 139, bp_diastolic: 89 } }),
      'anc',
    );
    expect(r.level).toBe('green');
    expect(r.triggers).toHaveLength(0);
  });

  it('3. Pregnant, BP exactly 140/90 -> red', () => {
    const r = evaluateVoice(
      make({ is_pregnant: true, vitals: { bp_systolic: 140, bp_diastolic: 90 } }),
      'anc',
    );
    expect(r.level).toBe('red');
  });

  it('4. Not pregnant, BP 150/100 -> no pregnancy flag', () => {
    const r = evaluateVoice(
      make({
        visit_type: 'other',
        is_pregnant: false,
        vitals: { bp_systolic: 150, bp_diastolic: 100 },
      }),
      'unknown',
    );
    expect(r.triggers.map((t) => t.id)).not.toContain('anc_bp_high');
    expect(r.level).toBe('green');
  });

  it('5. Pregnant, blurred vision, no BP -> red', () => {
    const r = evaluateVoice(
      make({ is_pregnant: true, symptoms: ['blurred_vision'] }),
      'anc',
    );
    expect(r.level).toBe('red');
  });

  it('6. Pregnant, severe headache + face swelling -> red', () => {
    const r = evaluateVoice(
      make({
        is_pregnant: true,
        symptoms: ['severe_headache', 'swelling_face_hands'],
      }),
      'anc',
    );
    expect(r.level).toBe('red');
  });

  it('7. Bleeding after delivery -> red', () => {
    const r = evaluateVoice(
      make({ visit_type: 'postnatal', symptoms: ['vaginal_bleeding'] }),
      'postnatal',
    );
    expect(r.level).toBe('red');
  });

  it('8. Newborn, fever -> red', () => {
    const r = evaluateVoice(
      make({ visit_type: 'newborn', symptoms: ['fever'] }),
      'newborn',
    );
    expect(r.level).toBe('red');
  });

  it('9. Newborn not feeding -> red', () => {
    const r = evaluateVoice(
      make({ visit_type: 'newborn', symptoms: ['not_feeding'] }),
      'newborn',
    );
    expect(r.level).toBe('red');
  });

  it('10. Fits or convulsions, any context -> red', () => {
    expect(evaluateVoice(make({ symptoms: ['convulsions'] }), 'unknown').level).toBe('red');
    expect(evaluateVoice(make({ symptoms: ['convulsions'] }), 'child').level).toBe('red');
    expect(evaluateVoice(make({ symptoms: ['convulsions'] }), 'anc').level).toBe('red');
  });

  it('11. Difficulty breathing, any context -> red', () => {
    expect(evaluateVoice(make({ symptoms: ['difficulty_breathing'] }), 'unknown').level).toBe(
      'red',
    );
    expect(evaluateVoice(make({ symptoms: ['difficulty_breathing'] }), 'child').level).toBe('red');
  });

  it('12. Visit type unknown, symptom is bleeding -> red (fail safe)', () => {
    const r = evaluateVoice(
      make({ visit_type: 'other', symptoms: ['vaginal_bleeding'] }),
      'unknown',
    );
    expect(r.level).toBe('red');
  });

  it('13. Normal visit -> green', () => {
    const ext = voiceExtract('Seema, 5 months pregnant, BP 110 by 70, weight 55 kg.', 'hi');
    const vt = inferVisitType('Seema, 5 months pregnant, BP 110 by 70, weight 55 kg.', ext);
    const r = evaluateVoice(ext, vt);
    expect(r.level).toBe('green');
  });

  it('14. bp missing -> no throw, no invented number', () => {
    const ext = make({ is_pregnant: true, vitals: { bp_systolic: null, bp_diastolic: null } });
    expect(() => evaluateVoice(ext, 'anc')).not.toThrow();
    const r = evaluateVoice(ext, 'anc');
    expect(r.level).toBe('green');
    expect(ext.vitals.bp_systolic).toBeNull();
  });

  it('Sunita Devi demo sentence raises red alert', () => {
    const text =
      'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.';
    const ext = voiceExtract(text, 'hi');
    const vt = inferVisitType(text, ext);
    const r = evaluateVoice(ext, vt);
    expect(vt).toBe('anc');
    expect(r.level).toBe('red');
  });
});
