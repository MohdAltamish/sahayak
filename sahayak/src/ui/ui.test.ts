import { describe, it, expect } from 'vitest';
import { getInitials } from './Initials';
import { VISIT_CARD_BG, VISIT_TYPE_TAG } from './Card';
import { resolveTheme } from '../store/theme';
import { mapFirebaseAuthError, readValidFirebaseConfig } from '../store/firebaseAuth';

describe('CareClose UI helpers', () => {
  it('derives two-letter initials cleanly without storing photos', () => {
    expect(getInitials('Sunita Devi')).toBe('SD');
    expect(getInitials('Meena')).toBe('ME');
    expect(getInitials('')).toBe('AS');
  });

  it('maps every visit type to a flat pastel fill and explicit text label', () => {
    expect(VISIT_CARD_BG.anc).toContain('bg-pink');
    expect(VISIT_CARD_BG.newborn).toContain('bg-sky');
    expect(VISIT_CARD_BG.postnatal).toContain('bg-lavender');
    expect(VISIT_CARD_BG.child).toContain('bg-sand');
    expect(VISIT_CARD_BG.unknown).toContain('bg-surface-variant');
    expect(VISIT_TYPE_TAG.anc).toBe('Pregnancy');
    expect(VISIT_TYPE_TAG.newborn).toBe('Newborn');
  });

  it('resolves light, dark, and system theme preferences cleanly', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('validates Firebase web configs and maps auth error codes clearly', () => {
    expect(readValidFirebaseConfig({ apiKey: '', authDomain: 'a', projectId: 'b' })).toBeNull();
    expect(
      readValidFirebaseConfig({
        apiKey: 'AIzaTestKey',
        authDomain: 'sahayak.firebaseapp.com',
        projectId: 'sahayak-demo',
      }),
    ).toEqual({
      apiKey: 'AIzaTestKey',
      authDomain: 'sahayak.firebaseapp.com',
      projectId: 'sahayak-demo',
    });
    expect(mapFirebaseAuthError({ code: 'auth/unauthorized-domain' })).toContain('localhost');
    expect(mapFirebaseAuthError({ code: 'auth/wrong-password' })).toContain('Incorrect email');
  });
});
