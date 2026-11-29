import { answerOffline } from './offlineAsk';
import { KNOWLEDGE_DOCS } from '../knowledge/bundle';

describe('Expo offlineAsk knowledge Q&A', () => {
  it('includes all 9 ASHA knowledge docs in the offline bundle', () => {
    expect(KNOWLEDGE_DOCS.map((d) => d.source)).toEqual([
      'anc.md',
      'child.md',
      'communicable_diseases.md',
      'entitlements_workflow.md',
      'immunisation.md',
      'newborn.md',
      'nutrition_anaemia.md',
      'postnatal.md',
      'reproductive_adolescent.md',
    ]);
  });

  it('answers expanded general ASHA questions locally without API server', () => {
    const snake = answerOffline('What should we do for a snake bite?', 'en');
    expect(snake.mode).toBe('offline');
    expect(snake.sources).toContain('communicable_diseases.md');
    expect(snake.answer).toContain('108');

    const ors = answerOffline('How to mix WHO ORS packet in water?', 'en');
    expect(ors.mode).toBe('offline');
    expect(ors.answer).toContain('1 full litre');

    const missedVax = answerOffline(
      'Child missed a vaccine dose, should we restart schedule?',
      'en',
    );
    expect(missedVax.mode).toBe('offline');
    expect(missedVax.sources).toContain('immunisation.md');

    const hiTb = answerOffline('2 हफ्ते से खांसी और टीबी जांच के बारे में बताएं', 'hi');
    expect(hiTb.mode).toBe('offline');
    expect(hiTb.sources).toContain('communicable_diseases.md');
    expect(hiTb.answer).toContain('PHC');
  });

  it('refuses dosing questions offline', () => {
    const res = answerOffline('Give 500 mg paracetamol dosage?', 'en');
    expect(res.refused).toBe(true);
    expect(res.mode).toBe('refused');
    expect(res.sources).toEqual([]);
  });
});
