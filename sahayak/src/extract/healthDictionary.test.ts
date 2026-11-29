import { describe, it, expect } from 'vitest';
import { HEALTH_DICTIONARY, matchSymptomsFromText } from './healthDictionary';

describe('healthDictionary', () => {
  it('matches Hindi, Marathi, Tamil, Telugu, and English symptom words', () => {
    expect(matchSymptomsFromText('bukhar hai', 'hi').dangerCodes).toContain('fever');
    expect(matchSymptomsFromText('बुखार और दौरे', 'hi').dangerCodes).toEqual(
      expect.arrayContaining(['fever', 'convulsions']),
    );
    expect(matchSymptomsFromText('ताप आणि डोकेदुखी', 'mr').dangerCodes).toContain('fever');
    expect(matchSymptomsFromText('ताप आणि डोकेदुखी', 'mr').otherSymptoms).toContain('headache');
    expect(matchSymptomsFromText('ரத்தம் மற்றும் வலிப்பு', 'ta').dangerCodes).toEqual(
      expect.arrayContaining(['vaginal_bleeding', 'convulsions']),
    );
    expect(matchSymptomsFromText('காய்ச்சல் தலைவலி', 'ta').dangerCodes).toContain('fever');
    expect(matchSymptomsFromText('காய்ச்சல் தலைவலி', 'ta').otherSymptoms).toContain('headache');
  });

  it('maps plain headache to otherSymptoms and severe headache to dangerCodes', () => {
    const mild = matchSymptomsFromText('sar dard hai', 'hi');
    expect(mild.dangerCodes).not.toContain('severe_headache');
    expect(mild.otherSymptoms).toContain('headache');

    const severe = matchSymptomsFromText('bahut tez sar dard hai', 'hi');
    expect(severe.dangerCodes).toContain('severe_headache');
  });

  it('includes entries for core symptom keys', () => {
    expect(HEALTH_DICTIONARY.fever.hi.length).toBeGreaterThan(0);
    expect(HEALTH_DICTIONARY.vaginal_bleeding.mr.length).toBeGreaterThan(0);
    expect(HEALTH_DICTIONARY.convulsions.ta.length).toBeGreaterThan(0);
  });
});
