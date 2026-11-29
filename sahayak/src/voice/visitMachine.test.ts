import { describe, it, expect } from 'vitest';
import { createInitialVisitState, step, type VisitMachineState } from './visitMachine';

function runEvents(events: Parameters<typeof step>[1][], start?: VisitMachineState) {
  let state = start ?? createInitialVisitState('hi');
  const allEffects: ReturnType<typeof step>['effects'] = [];
  for (const ev of events) {
    const res = step(state, ev);
    state = res.state;
    allEffects.push(...res.effects);
  }
  return { state, effects: allEffects };
}

describe('visitMachine', () => {
  it('never emits save on an unconfirmed or rejected draft', () => {
    const { state, effects } = runEvents([
      { type: 'TAP_MIC' },
      { type: 'TTS_DONE' },
      {
        type: 'SPEECH_RESULT',
        text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, iron ki goli di.',
        confidence: 0.9,
      },
      { type: 'TTS_DONE' },
      { type: 'TAP_REJECT' },
    ]);

    expect(state.phase).toBe('idle');
    expect(state.draft).toBeNull();
    expect(effects.some((e) => e.type === 'save')).toBe(false);
  });

  it('applies correction to BP only, re-reads, then saves on haan and fires red alert before nextVisit', () => {
    const step1 = runEvents([
      {
        type: 'TYPED_SUBMIT',
        text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
        confidence: 1,
      },
      { type: 'TTS_DONE' },
    ]);
    expect(step1.state.phase).toBe('awaitingConfirm');
    expect(step1.state.draft?.vitals.bp_systolic).toBe(150);

    // Voice correction
    const step2 = runEvents(
      [
        { type: 'SPEECH_RESULT', text: 'Nahi, BP 140 by 90', confidence: 0.9 },
        { type: 'TTS_DONE' },
      ],
      step1.state,
    );
    expect(step2.state.phase).toBe('awaitingConfirm');
    expect(step2.state.draft?.vitals.bp_systolic).toBe(140);
    expect(step2.state.draft?.vitals.bp_diastolic).toBe(90);
    expect(step2.state.draft?.patient_name).toBe('Sunita Devi');
    expect(step2.effects.some((e) => e.type === 'save')).toBe(false);

    // Confirm with haan -> saves immediately and enters alert BEFORE askNextVisit
    const step3 = step(step2.state, { type: 'SPEECH_RESULT', text: 'haan', confidence: 0.9 });
    expect(step3.state.phase).toBe('alert');
    expect(step3.effects.some((e) => e.type === 'save')).toBe(true);
    expect(step3.effects.some((e) => e.type === 'speak' && e.lineKey === 'danger')).toBe(true);

    // Dismiss alert -> asks next visit since next_visit was empty
    const step4 = step(step3.state, { type: 'DISMISS_ALERT' });
    expect(step4.state.phase).toBe('askNextVisit');
    expect(step4.effects.some((e) => e.type === 'speak' && e.lineKey === 'nextVisit')).toBe(true);

    // Answer next visit -> emits updateNextVisit and speaks saved
    const step5 = step(step4.state, { type: 'SPEECH_RESULT', text: 'agle hafte', confidence: 0.9 });
    expect(step5.state.phase).toBe('saved');
    expect(
      step5.effects.some((e) => e.type === 'updateNextVisit' && e.value === 'next week'),
    ).toBe(true);
    expect(step5.effects.some((e) => e.type === 'speak' && e.lineKey === 'saved')).toBe(true);
  });

  it('reaches tapFallback after two failed hears and never emits save', () => {
    const r1 = runEvents([
      { type: 'TAP_MIC' },
      { type: 'SPEECH_RESULT', text: 'hmm uh', confidence: 0.2 },
    ]);
    expect(r1.state.phase).toBe('listening');
    expect(r1.state.failedTries).toBe(1);
    expect(r1.effects.some((e) => e.type === 'speak' && e.lineKey === 'notHeard')).toBe(true);

    const r2 = step(r1.state, { type: 'SPEECH_RESULT', text: 'a', confidence: 0.2 });
    expect(r2.state.phase).toBe('tapFallback');
    expect(r2.state.failedTries).toBe(2);
    expect(r2.effects.some((e) => e.type === 'save')).toBe(false);
  });

  it('cycles language on bhasha badlo and speaks start line in new language', () => {
    const r = runEvents([
      { type: 'TAP_MIC' },
      { type: 'SPEECH_RESULT', text: 'bhasha badlo', confidence: 0.9 },
    ]);
    expect(r.state.lang).toBe('mr');
    expect(r.effects).toContainEqual({ type: 'switchLang', lang: 'mr' });
    expect(r.effects).toContainEqual({ type: 'speak', lineKey: 'start', lang: 'mr' });
  });
});
