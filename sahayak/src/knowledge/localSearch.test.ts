import { describe, it, expect } from 'vitest';
import { answerFromLocalKnowledge, getBundledKnowledgeDocs } from './localSearch';

describe('browser local knowledge search fallback', () => {
  it('bundles all 9 ASHA knowledge markdown guides', () => {
    const docs = getBundledKnowledgeDocs();
    const names = docs.map((d) => d.source);
    expect(names).toEqual([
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

  it('answers general field questions across guides without network', () => {
    const kmc = answerFromLocalKnowledge({
      question: 'How to do Kangaroo Mother Care for low birth weight newborn?',
      language: 'en',
    });
    expect(kmc.mode).toBe('offline');
    expect(kmc.sources).toContain('newborn.md');
    expect(kmc.answer.toLowerCase()).toContain('skin-to-skin');

    const muac = answerFromLocalKnowledge({
      question: 'What is the MUAC red band cutoff for SAM malnutrition?',
      language: 'en',
    });
    expect(muac.mode).toBe('offline');
    expect(muac.answer).toContain('11.5 cm');

    const jssk = answerFromLocalKnowledge({
      question: 'What is free under JSSK scheme and 102 ambulance?',
      language: 'en',
    });
    expect(jssk.mode).toBe('offline');
    expect(jssk.sources).toContain('entitlements_workflow.md');
  });

  it('still refuses medicine dose queries offline', () => {
    const ref = answerFromLocalKnowledge({
      question: 'How many mg of paracetamol should I give for fever?',
      language: 'en',
    });
    expect(ref.refused).toBe(true);
    expect(ref.mode).toBe('refused');
    expect(ref.sources).toEqual([]);
  });
});
