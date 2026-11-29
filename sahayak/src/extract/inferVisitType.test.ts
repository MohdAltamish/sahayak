import { describe, it, expect } from 'vitest';
import { inferVisitType } from './inferVisitType';
import { emptyExtraction } from '../ai/schemas';

describe('inferVisitType', () => {
  it('infers anc from pregnancy words or is_pregnant', () => {
    expect(inferVisitType('aath mahine ki pregnant', emptyExtraction('other'))).toBe('anc');
    expect(
      inferVisitType('Sunita Devi, BP 150 by 100', {
        ...emptyExtraction('other'),
        is_pregnant: true,
        age_or_pregnancy_month: '8 months pregnant',
      }),
    ).toBe('anc');
  });

  it('infers newborn from newborn words or N din ka baccha', () => {
    expect(inferVisitType('7 din ka baccha doodh nahi pee raha', emptyExtraction('other'))).toBe(
      'newborn',
    );
    expect(inferVisitType('newborn baby fever', emptyExtraction('other'))).toBe('newborn');
  });

  it('infers postnatal from after delivery words', () => {
    expect(inferVisitType('delivery ke baad khoon aa raha hai', emptyExtraction('other'))).toBe(
      'postnatal',
    );
    expect(inferVisitType('bleeding after delivery', emptyExtraction('other'))).toBe('postnatal');
  });

  it('infers child from older child words', () => {
    expect(inferVisitType('3 saal ka baccha ulti kar raha hai', emptyExtraction('other'))).toBe(
      'child',
    );
  });

  it('returns unknown when context cannot be inferred', () => {
    expect(inferVisitType('khoon aa raha hai', emptyExtraction('other'))).toBe('unknown');
  });
});
