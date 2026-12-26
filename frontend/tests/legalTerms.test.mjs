import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LEGAL_EFFECTIVE_DATE_ISO,
  LEGAL_TERMS_VERSION,
  legalTermsByLanguage,
} from '../src/content/legalTerms.ts';
import { createTranslator, translateFeedback } from '../src/i18n/messages.ts';

test('provides complete, structurally matching English and Spanish legal terms', () => {
  const en = legalTermsByLanguage.en;
  const es = legalTermsByLanguage.es;

  assert.match(LEGAL_EFFECTIVE_DATE_ISO, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(LEGAL_TERMS_VERSION.length > 0);
  assert.ok(en.sections.length >= 8);
  assert.equal(en.sections.length, es.sections.length);
  assert.equal(en.summaryPoints.length, es.summaryPoints.length);

  for (let i = 0; i < en.sections.length; i += 1) {
    assert.equal(en.sections[i].id, es.sections[i].id);
    assert.equal(en.sections[i].number, es.sections[i].number);
    assert.ok(en.sections[i].title.trim().length > 0);
    assert.ok(es.sections[i].title.trim().length > 0);
    assert.ok(en.sections[i].paragraphs.length > 0);
    assert.equal(en.sections[i].paragraphs.length, es.sections[i].paragraphs.length);
    assert.equal(
      en.sections[i].bullets?.length ?? 0,
      es.sections[i].bullets?.length ?? 0
    );
  }
});

test('translates Terms & Conditions labels and registration consent validation feedback', () => {
  const tEn = createTranslator('en');
  const tEs = createTranslator('es');

  assert.equal(tEn('Terms & Conditions'), 'Terms & Conditions');
  assert.equal(tEs('Terms & Conditions'), 'Términos y condiciones');
  assert.equal(
    translateFeedback('es', 'Please accept the Terms & Conditions to create an account.'),
    'Acepta los Términos y condiciones para crear una cuenta.'
  );
});
