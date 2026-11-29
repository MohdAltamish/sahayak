import { describe, it, expect } from 'vitest';
import { buildReadback } from './readback';
import { emptyExtraction } from '../ai/schemas';

describe('readback', () => {
  it('builds a one-line readback with digits and only existing fields', () => {
    const ext = {
      ...emptyExtraction('anc'),
      patient_name: 'Sunita Devi',
      age_or_pregnancy_month: '8 months pregnant',
      is_pregnant: true,
      vitals: { bp_systolic: 150, bp_diastolic: 100 },
      other_symptoms: ['headache for 2 days'],
      medicines_given: ['iron tablets'],
    };

    const line = buildReadback(ext, 'hi');
    expect(line).toContain('Sunita Devi');
    expect(line).toContain('150');
    expect(line).toContain('100');
    expect(line).toContain('सही है?');
    expect(line.split('\n')).toHaveLength(1);
  });

  it('omits missing fields instead of inventing values', () => {
    const ext = {
      ...emptyExtraction('anc'),
      patient_name: 'Kavita',
      vitals: { bp_systolic: 110, bp_diastolic: 70 },
    };

    const mrLine = buildReadback(ext, 'mr');
    expect(mrLine).toContain('Kavita');
    expect(mrLine).toContain('110');
    expect(mrLine).toContain('70');
    expect(mrLine).toContain('बरोबर आहे का?');
    expect(mrLine).not.toContain('undefined');
    expect(mrLine).not.toContain('null');

    const taLine = buildReadback(ext, 'ta');
    expect(taLine).toContain('சரியா?');
  });
});
