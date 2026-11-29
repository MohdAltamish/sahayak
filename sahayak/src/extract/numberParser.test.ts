import { describe, it, expect } from 'vitest';
import { parseSpokenNumber, parseMonthsPhrase } from './numberParser';

describe('numberParser', () => {
  it('parses Hindi spoken compounds and fractions', () => {
    expect(parseSpokenNumber('dedh sau')).toBe(150);
    expect(parseSpokenNumber('डेढ़ सौ')).toBe(150);
    expect(parseSpokenNumber('dhai')).toBe(2.5);
    expect(parseSpokenNumber('ढाई')).toBe(2.5);
    expect(parseSpokenNumber('ek sau chalis')).toBe(140);
    expect(parseSpokenNumber('एक सौ चालीस')).toBe(140);
    expect(parseSpokenNumber('sau')).toBe(100);
    expect(parseSpokenNumber('ek hazaar')).toBe(1000);
  });

  it('parses Marathi and Tamil spoken numbers', () => {
    expect(parseSpokenNumber('दीडशे')).toBe(150);
    expect(parseSpokenNumber('अडीच')).toBe(2.5);
    expect(parseSpokenNumber('एकशे चाळीस')).toBe(140);
    expect(parseSpokenNumber('शंभर')).toBe(100);
    expect(parseSpokenNumber('நூற்று நாற்பது')).toBe(140);
    expect(parseSpokenNumber('நூற்று ஐம்பது')).toBe(150);
    expect(parseSpokenNumber('nootri naarpadhu')).toBe(140);
  });

  it('parses digits said one by one', () => {
    expect(parseSpokenNumber('one five zero')).toBe(150);
    expect(parseSpokenNumber('one four zero')).toBe(140);
    expect(parseSpokenNumber('ek paanch shunya')).toBe(150);
  });

  it('parses plain digits and Devanagari/Tamil numerals', () => {
    expect(parseSpokenNumber('150')).toBe(150);
    expect(parseSpokenNumber('37.5')).toBe(37.5);
    expect(parseSpokenNumber('१४०')).toBe(140);
  });

  it('parses month duration phrases like aath mahine', () => {
    expect(parseMonthsPhrase('aath mahine')).toBe('8 months');
    expect(parseMonthsPhrase('आठ महीने')).toBe('8 months');
    expect(parseMonthsPhrase('सातवा महिना')).toBe('7 months');
    expect(parseMonthsPhrase('எட்டு மாதம்')).toBe('8 months');
  });

  it('returns null on garbage or non-numeric text', () => {
    expect(parseSpokenNumber('hello world')).toBeNull();
    expect(parseSpokenNumber('hmm uh')).toBeNull();
    expect(parseSpokenNumber('')).toBeNull();
    expect(parseMonthsPhrase('hello')).toBeNull();
  });
});
