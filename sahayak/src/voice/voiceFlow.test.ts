import { describe, it, expect } from 'vitest';
import { createInitialVisitState, step, type VisitMachineEffect } from './visitMachine';
import type { VoiceVisit } from '../store/voiceVisits';

function runMachineWithFakeStore(
  events: Parameters<typeof step>[1][],
): { saved: VoiceVisit[]; effects: VisitMachineEffect[] } {
  const saved: VoiceVisit[] = [];
  const effects: VisitMachineEffect[] = [];
  let state = createInitialVisitState('hi');

  for (const ev of events) {
    const res = step(state, ev);
    state = res.state;
    effects.push(...res.effects);
    for (const eff of res.effects) {
      if (eff.type === 'save') saved.push(eff.visit);
      if (eff.type === 'updateNextVisit') {
        const target = saved.find((v) => v.id === eff.visitId);
        if (target) target.next_visit = eff.value;
      }
    }
  }
  return { saved, effects };
}

describe('voice flow integration', () => {
  it('unconfirmed draft is never saved even with multiple corrections', () => {
    const { saved } = runMachineWithFakeStore([
      {
        type: 'TYPED_SUBMIT',
        text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
      },
      { type: 'TTS_DONE' },
      { type: 'SPEECH_RESULT', text: 'nahi, BP 140 by 90', confidence: 0.9 },
      { type: 'TTS_DONE' },
      { type: 'TAP_REJECT' },
    ]);
    expect(saved).toHaveLength(0);
  });

  it('typed Sunita Devi -> BP correction -> haan saves 1 confirmed red-flagged visit', () => {
    const { saved } = runMachineWithFakeStore([
      {
        type: 'TYPED_SUBMIT',
        text: 'Sunita Devi, aath mahine ki pregnant, BP 150 by 100, do din se sar dard, iron ki goli di.',
      },
      { type: 'TTS_DONE' },
      { type: 'SPEECH_RESULT', text: 'Nahi, BP 140 by 90', confidence: 0.9 },
      { type: 'TTS_DONE' },
      { type: 'SPEECH_RESULT', text: 'haan', confidence: 0.9 },
      { type: 'DISMISS_ALERT' },
      { type: 'SPEECH_RESULT', text: 'agle hafte', confidence: 0.9 },
    ]);

    expect(saved).toHaveLength(1);
    expect(saved[0].patient_name).toBe('Sunita Devi');
    expect(saved[0].readings.bp).toBe('140/90');
    expect(saved[0].given).toEqual(['iron tablets']);
    expect(saved[0].danger_flag).toBe(true);
    expect(saved[0].referral_advised).toBe(true);
    expect(saved[0].confirmed_by_user).toBe(true);
    expect(saved[0].next_visit).toBe('next week');
  });

  it('normal Marathi sample produces readback and no danger alert', () => {
    const state1 = step(createInitialVisitState('mr'), {
      type: 'TYPED_SUBMIT',
      text: 'Kavita Patil, सातवा महिना गरोदर, BP 110 by 70, वजन 54 किलो, iron tablet दिली.',
      confidence: 1,
    });
    expect(state1.state.phase).toBe('readback');
    expect(state1.state.readback).toContain('Kavita Patil');
    expect(state1.state.readback).toContain('बरोबर आहे का?');
    expect(state1.state.safetyResult?.level).toBe('green');
  });

  it('mumbled input says notHeard twice, shows tapFallback with nothing saved, then tap fill works', () => {
    const saved: VoiceVisit[] = [];
    let s = createInitialVisitState('hi');

    const r1 = step(s, { type: 'TYPED_SUBMIT', text: 'hmm uh', confidence: 0.2 });
    s = r1.state;
    expect(s.failedTries).toBe(1);
    expect(r1.effects).toContainEqual({ type: 'speak', lineKey: 'notHeard', lang: 'hi' });
    expect(r1.effects.some((e) => e.type === 'save')).toBe(false);

    const r2 = step(s, { type: 'TYPED_SUBMIT', text: 'hmm uh', confidence: 0.2 });
    s = r2.state;
    expect(s.phase).toBe('tapFallback');
    expect(s.failedTries).toBe(2);
    expect(r2.effects).toContainEqual({ type: 'speak', lineKey: 'notHeard', lang: 'hi' });
    expect(saved).toHaveLength(0);

    const r3 = step(s, {
      type: 'TAP_FILL_MISSING',
      patch: {
        patient_name: 'Sunita Devi',
        is_pregnant: true,
        vitals: { bp_systolic: 150, bp_diastolic: 100 },
      },
    });
    s = r3.state;
    expect(s.phase).toBe('readback');
    expect(s.failedTries).toBe(0);
    expect(s.safetyResult?.level).toBe('red');
  });
});
