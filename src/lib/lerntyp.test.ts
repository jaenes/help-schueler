import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ermittleLernTyp, formatWert } from './lerntyp.ts';
import type { CheckIn } from './types.ts';

const basis: CheckIn = {
  id: '1', checkInDate: '2026-01-01', sequence: 1, fach: 0, methoden: 0, sozial: 0, personal: 0, helpLevel: 0,
  goodLearning: null, keepDoing: null, challenges: null, changePlan: null, actionSteps: null, developmentGoal: null,
};

test('Sozial vor Personal ergibt Teamkluger Macher', () => {
  const t = ermittleLernTyp({ ...basis, fach: 3.5, methoden: 3.6, sozial: 4, personal: 3.8 });
  assert.equal(t?.name, 'Teamkluger Macher');
  assert.equal(t?.impuls, 'vertiefe deine fachlichen Grundlagen');
  assert.equal(t?.uneindeutig, false);
});

test('Gleichstand auf Platz 2/3 wird markiert, Reihenfolge wie Power App', () => {
  const t = ermittleLernTyp({ ...basis, fach: 4, methoden: 3, sozial: 3, personal: 1 });
  assert.equal(t?.name, 'Kopfklarer Planer');
  assert.equal(t?.uneindeutig, true);
});

test('ohne CheckIn kein Typ', () => {
  assert.equal(ermittleLernTyp(undefined), null);
});

test('Format mit deutschem Komma', () => {
  assert.equal(formatWert(3.66), '3,7');
  assert.equal(formatWert(null), '-/-');
});
