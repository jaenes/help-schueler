import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mappeCheckIn, mappeProfil, mappeStatus, odataString, selectCheckIns, zahl } from './mapping.ts';

test('Zahlen aus Text mit Komma', () => {
  assert.equal(zahl('3,5'), 3.5);
  assert.equal(zahl(4), 4);
  assert.equal(zahl(''), null);
  assert.equal(zahl('abc'), null);
});

test('CheckIn-Mapping', () => {
  const c = mappeCheckIn('7', { CheckInDate: '2026-12-01T00:00:00Z', CheckInSequence: 5, Fach: '3,5', HeLP_Level: 3.7, GoodLearniing: 'gut' });
  assert.equal(c.fach, 3.5);
  assert.equal(c.helpLevel, 3.7);
  assert.equal(c.methoden, null);
  assert.equal(c.goodLearning, 'gut');
});

test('Profil: unbekannter Strike-Wert wird ignoriert', () => {
  const p = mappeProfil({ Ordnungsdienste: '2026-10-01T00:00:00Z', Strike: 'Irgendwas' });
  assert.deepEqual(p, { ordnungsdienst1: true, ordnungsdienst2: false, strike: null });
});

test('Personenspalte wird nicht mitgelesen', () => {
  assert.ok(!selectCheckIns().split(',').includes('Student'));
});

test('OData-Maskierung', () => {
  assert.equal(odataString("o'brien@schule.de"), "'o''brien@schule.de'");
});

test('Coach wird nie gelesen, Begründung und Einzelaussagen schon', () => {
  const alle = selectCheckIns().split(',');
  assert.ok(!alle.includes('Coach'));
  assert.ok(alle.includes('PK_Comment'));
  assert.ok(alle.includes('PK_1') && alle.includes('FK_4'));
});

test('Einzelaussagen und Begründung werden gemappt', () => {
  const c = mappeCheckIn('1', { PK_1: 3, FK_4: '2', PK_Comment: 'Arbeitet sehr selbstständig.' });
  assert.equal(c.aussagen.PK_1, 3);
  assert.equal(c.aussagen.FK_4, 2);
  assert.equal(c.aussagen.MK_2, null);
  assert.equal(c.begruendung, 'Arbeitet sehr selbstständig.');
});

test('Schülerstatus: Ja/Nein und Strike', () => {
  assert.deepEqual(mappeStatus({ Ordnungsdienst1: true, Ordnungsdienst2: false, Strike: 'Strike 1' }), {
    ordnungsdienst1: true,
    ordnungsdienst2: false,
    strike: 'Strike 1',
  });
});
