import { describe, it, expect } from 'vitest';
import { voiceExtract } from './voiceExtract';

describe('voiceExtract', () => {
  it('extracts the Sunita Devi Hindi/English mixed sentence accurately', () => {
    const ext = voiceExtract(
      'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
      'hi',
    );
    expect(ext.patient_name).toBe('Sunita Devi');
    expect(ext.age_or_pregnancy_month).toBe('8 months pregnant');
    expect(ext.is_pregnant).toBe(true);
    expect(ext.vitals.bp_systolic).toBe(150);
    expect(ext.vitals.bp_diastolic).toBe(100);
    expect(ext.other_symptoms).toContain('headache for 2 days');
    expect(ext.symptoms).not.toContain('severe_headache');
    expect(ext.medicines_given).toContain('iron tablets');
    expect(ext.next_visit).toBe('');
    expect(ext.vitals.sugar ?? null).toBeNull();
  });

  it('never alters patient name casing or spelling', () => {
    const ext = voiceExtract('sUNIta   deVI, BP 120 by 80', 'hi');
    expect(ext.patient_name).toBe('sUNIta   deVI');
  });

  it('leaves unmentioned fields empty or null without guessing', () => {
    const ext = voiceExtract('bukhar hai', 'hi');
    expect(ext.patient_name).toBe('');
    expect(ext.age_or_pregnancy_month).toBe('');
    expect(ext.is_pregnant).toBe(false);
    expect(ext.vitals.bp_systolic ?? null).toBeNull();
    expect(ext.vitals.bp_diastolic ?? null).toBeNull();
    expect(ext.vitals.weight_kg ?? null).toBeNull();
    expect(ext.vitals.temperature_c ?? null).toBeNull();
    expect(ext.vitals.sugar ?? null).toBeNull();
    expect(ext.medicines_given).toEqual([]);
    expect(ext.next_visit).toBe('');
  });

  it('extracts spoken BP numbers, sugar, weight, temperature, and next visit', () => {
    const ext = voiceExtract(
      'Meena ko BP dedh sau by sau, sugar 145, weight 54 kg, temperature 37.5 C, agle hafte aana',
      'hi',
    );
    expect(ext.patient_name).toBe('Meena');
    expect(ext.vitals.bp_systolic).toBe(150);
    expect(ext.vitals.bp_diastolic).toBe(100);
    expect(ext.vitals.sugar).toBe(145);
    expect(ext.vitals.weight_kg).toBe(54);
    expect(ext.vitals.temperature_c).toBe(37.5);
    expect(ext.next_visit).toBe('next week');
  });

  it('handles English words mixed inside Marathi and Tamil sentences', () => {
    const mr = voiceExtract(
      'Kavita Patil, satva mahina pregnant, BP 110 by 70, iron tablet dili, parso checkup.',
      'mr',
    );
    expect(mr.patient_name).toBe('Kavita Patil');
    expect(mr.is_pregnant).toBe(true);
    expect(mr.age_or_pregnancy_month).toBe('7 months pregnant');
    expect(mr.vitals.bp_systolic).toBe(110);
    expect(mr.vitals.bp_diastolic).toBe(70);
    expect(mr.medicines_given).toContain('iron tablets');

    const ta = voiceExtract(
      'Lakshmi, BP 130/85, காய்ச்சல் இரண்டு நாளாக, ORS கொடுத்தேன்.',
      'ta',
    );
    expect(ta.patient_name).toBe('Lakshmi');
    expect(ta.vitals.bp_systolic).toBe(130);
    expect(ta.vitals.bp_diastolic).toBe(85);
    expect(ta.symptoms).toContain('fever');
    expect(ta.medicines_given).toContain('ORS');
  });

  it('extracts demo Marathi normal visit and Tamil visit accurately', () => {
    const mrNormal = voiceExtract(
      'Kavita Patil, सातवा महिना गरोदर, BP 110 by 70, वजन 54 किलो, iron tablet दिली.',
      'mr',
    );
    expect(mrNormal.patient_name).toBe('Kavita Patil');
    expect(mrNormal.is_pregnant).toBe(true);
    expect(mrNormal.age_or_pregnancy_month).toBe('7 months pregnant');
    expect(mrNormal.vitals.bp_systolic).toBe(110);
    expect(mrNormal.vitals.bp_diastolic).toBe(70);
    expect(mrNormal.vitals.weight_kg).toBe(54);
    expect(mrNormal.medicines_given).toContain('iron tablets');
    expect(mrNormal.symptoms).toEqual([]);

    const taDemo = voiceExtract(
      'Meena, எட்டு மாதம் கர்ப்பிணி, BP 130 by 85, இரண்டு நாளாக தலைவலி, iron tablet.',
      'ta',
    );
    expect(taDemo.patient_name).toBe('Meena');
    expect(taDemo.is_pregnant).toBe(true);
    expect(taDemo.age_or_pregnancy_month).toBe('8 months pregnant');
    expect(taDemo.vitals.bp_systolic).toBe(130);
    expect(taDemo.vitals.bp_diastolic).toBe(85);
    expect(taDemo.other_symptoms).toContain('headache for 2 days');
    expect(taDemo.medicines_given).toContain('iron tablets');
  });

  it('extracts patient name from unpunctuated speech and explicit name phrases', () => {
    const unpunctuated = voiceExtract(
      'Sunita Devi 4 months pregnant BP 150 by 80 fever abdominal pain',
      'en',
    );
    expect(unpunctuated.patient_name).toBe('Sunita Devi');
    expect(unpunctuated.age_or_pregnancy_month).toBe('4 months pregnant');
    expect(unpunctuated.vitals.bp_systolic).toBe(150);

    const labeledEn = voiceExtract(
      '4 months pregnant BP 150 by 80 patient name Kavita Patil fever',
      'en',
    );
    expect(labeledEn.patient_name).toBe('Kavita Patil');

    const labeledHi = voiceExtract(
      'मरीज का नाम सुनीता देवी 4 महीने गर्भवती BP 140 by 90',
      'hi',
    );
    expect(labeledHi.patient_name).toBe('सुनीता देवी');

    const noName = voiceExtract(
      '4 months pregnant BP 150 by 80 fever abdominal pain',
      'en',
    );
    expect(noName.patient_name).toBe('');
  });
});
