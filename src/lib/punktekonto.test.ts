import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  angepassteTabelle, einreichTage, leseKonfiguration, noteFuer, pruefeEinreichung, restTermine, stand, termine, wocheVon, zaehlt,
  type Eintrag, type Konto, type Teilnahme,
} from './punktekonto.ts';

const tabelle = [[95, 999, 15], [90, 94, 14], [85, 89, 13], [80, 84, 12], [75, 79, 11], [70, 74, 10], [65, 69, 9], [60, 64, 8], [55, 59, 7], [52, 54, 6], [48, 51, 5], [45, 47, 4], [38, 44, 3], [31, 37, 2], [21, 30, 1], [0, 20, 0]]
  .map(([min, max, note]) => ({ min, max, note }));

const konto = (k: Record<string, unknown> = {}): Konto => ({
  id: '7', titel: 'Ausdauer · 11a', kursName: '11a', beginn: '2026-11-02', ende: '2027-01-29', status: 'aktiv',
  k: leseKonfiguration({
    format: 'help-punktekonto/1', thema: 'Ausdauer', skala: 'mss', wochenlimit: 2, anwesenheitPflicht: true, ideeMaxEp: 10,
    rhythmus: [{ wochentag: 1, beginn: '08:00', ende: '09:30' }, { wochentag: 4, beginn: '08:00', ende: '09:30' }],
    ausfall: [['2026-12-24', '2026-12-28', '2026-12-31', '2027-01-04', '2027-01-07'].map((datum) => ({ datum, grund: 'Weihnachtsferien' }))].flat(),
    challenges: [
      { id: 'mitarbeit', kategorie: 'starter', name: 'Mitarbeit', icon: '⚡', ep: 6, max: 7 },
      { id: 'aufwaermen', kategorie: 'wildcard', name: 'Aufwärmprogramm', icon: '🔥', ep: 8, max: 2, absprache: true },
      { id: 'idee', kategorie: 'idee', name: 'Deine Idee', icon: '💡', ep: null, max: 1, absprache: true },
    ],
    notentabelle: tabelle,
    ...k,
  }),
});

const e = (challengeId: string, datum: string, status: Eintrag['status'], extra: Partial<Eintrag> = {}): Eintrag => ({
  id: Math.random().toString(36), kontoId: '7', mail: 'a@s.de', titel: '', challengeId, ep: challengeId === 'aufwaermen' ? 8 : 6, datum, notiz: '', status, grund: '',
  t: 0, von: 'a@s.de', vonId: 'ich', geaendertId: status === 'eingereicht' ? 'ich' : 'lk', ...extra,
});

test('Termine: Mo und Do, ohne Ferien (wie in HeLP Desk: 21 Termine)', () => {
  const t = termine(konto());
  assert.equal(t.length, 21);
  assert.equal(t[0], '2026-11-02');
  assert.ok(!t.includes('2026-12-24'));
  assert.equal(restTermine(konto(), '2027-01-25'), 2);
});

test('Nur bestätigte, von der Lehrkraft geänderte Einträge zählen', () => {
  assert.equal(zaehlt(e('mitarbeit', '2026-11-02', 'bestaetigt')), true);
  assert.equal(zaehlt(e('mitarbeit', '2026-11-02', 'bestaetigt', { geaendertId: 'ich' })), false, 'selbst bestätigt');
  assert.equal(zaehlt(e('mitarbeit', '2026-11-02', 'bestaetigt', { von: 'b@s.de' })), false, 'fremdes Konto');
  assert.equal(zaehlt(e('mitarbeit', '2026-11-02', 'eingereicht')), false);
});

test('Stand, Note und nächste Stufe', () => {
  const liste = [e('mitarbeit', '2026-11-02', 'bestaetigt'), e('aufwaermen', '2026-11-05', 'bestaetigt'), e('mitarbeit', '2026-11-09', 'eingereicht'), e('mitarbeit', '2026-11-12', 'abgelehnt')];
  const s = stand(konto(), liste, null);
  assert.equal(s.summe, 14);
  assert.equal(s.note, 0);
  assert.equal(s.naechste?.note, 1);
  assert.equal(s.fehlen, 7);
  assert.equal(s.offen, 1);
  assert.equal(s.abgelehnt, 1);
  assert.equal(s.quote, 1);
});

test('Fehlzeiten senken die Tabelle anteilig, oberstes max bleibt', () => {
  const t = angepassteTabelle(tabelle, 0.8);
  assert.equal(t[0].min, 76);
  assert.equal(t[0].max, 999);
  assert.equal(t[1].max, 75);
  assert.equal(noteFuer(76, t), 15);
  const teil: Teilnahme = { id: 't', kontoId: '7', anw: { '2026-11-02': true, '2026-11-05': true, '2026-11-09': true, '2026-11-12': true, '2026-11-16': false } };
  assert.equal(stand(konto(), [], teil).quote, 0.8);
});

test('Anwesenheit: nur entschuldigte Fehltage senken die Tabelle', () => {
  const anw = { '2026-11-02': true, '2026-11-05': 'u', '2026-11-09': true, '2026-11-12': false, '2026-11-16': 'u' } as const;
  const s = stand(konto(), [], { id: 't', kontoId: '7', anw });
  assert.equal(s.anwesend, 2);
  assert.equal(s.entschuldigt, 1);
  assert.equal(s.unentschuldigt, 2);
  assert.equal(s.erfasst, 5);
  assert.equal(s.quote, 0.8);
  // nur unentschuldigt gefehlt: volle Tabelle
  assert.equal(stand(konto(), [], { id: 't', kontoId: '7', anw: { '2026-11-02': 'u', '2026-11-05': true } }).quote, 1);
  // an unentschuldigten Tagen kann man nichts einreichen
  const teil: Teilnahme = { id: 't', kontoId: '7', anw: { '2026-11-09': 'u' } };
  assert.match(pruefeEinreichung(konto(), [], teil, { challengeId: 'mitarbeit', datum: '2026-11-09', ep: null, notiz: '' }, '2026-11-13').fehler.join(), /abwesend/);
  assert.ok(!einreichTage(konto(), teil, '2026-11-13').includes('2026-11-09'));
});

test('Mindestanwesenheit: Tabelle sinkt höchstens bis 50 %, darunter keine Note', () => {
  const tage = (da: number, ents: number) => Object.fromEntries([...Array(da + ents)].map((_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, i < da]));
  // 1 von 20 da, Rest entschuldigt: nicht bewertbar, auch mit Punkten
  const wenig = stand(konto(), [], { id: 't', kontoId: '7', anw: tage(1, 19) });
  assert.equal(wenig.bewertbar, false);
  assert.equal(wenig.note, null);
  assert.equal(wenig.tabQuote, 0.5);
  // alles entschuldigt: keine Note (früher die oberste Stufe)
  assert.equal(stand(konto(), [], { id: 't', kontoId: '7', anw: tage(0, 4) }).note, null);
  // genau 50 %: bewertbar, Tabelle auf 50 %
  const haelfte = stand(konto(), [], { id: 't', kontoId: '7', anw: tage(10, 10) });
  assert.equal(haelfte.bewertbar, true);
  assert.equal(haelfte.tabQuote, 0.5);
  // ausgeschaltet: wie bisher anteilig, aber nie Note ohne einen einzigen Anwesenheitstag
  const aus = konto({ mindestAnwesenheit: 0 });
  assert.equal(stand(aus, [], { id: 't', kontoId: '7', anw: tage(1, 19) }).bewertbar, true);
  assert.equal(stand(aus, [], { id: 't', kontoId: '7', anw: tage(1, 19) }).tabQuote, 0.05);
  // unentschuldigte Fehltage machen nicht „nicht bewertbar“, sie zählen wie bisher gegen die Punkte
  assert.equal(stand(konto(), [], { id: 't', kontoId: '7', anw: { '2026-11-02': true, '2026-11-05': 'u', '2026-11-09': 'u', '2026-11-12': 'u' } }).bewertbar, true);
  assert.equal(leseKonfiguration({}).mindestAnwesenheit, 50);
});

test('Einreichen: Wochenlimit, Höchstzahl, Anwesenheit, Zeitraum, Idee', () => {
  const teil: Teilnahme = { id: 't', kontoId: '7', anw: { '2026-11-09': true, '2026-11-12': false } };
  const heute = '2026-11-13';
  const ok = pruefeEinreichung(konto(), [], teil, { challengeId: 'mitarbeit', datum: '2026-11-09', ep: null, notiz: '' }, heute);
  assert.deepEqual(ok.fehler, []);
  const woche = [e('mitarbeit', '2026-11-09', 'eingereicht'), e('mitarbeit', '2026-11-12', 'bestaetigt')];
  assert.equal(wocheVon('2026-11-09'), wocheVon('2026-11-12'));
  assert.match(pruefeEinreichung(konto(), woche, teil, { challengeId: 'mitarbeit', datum: '2026-11-09', ep: null, notiz: '' }, heute).fehler.join(), /schon 2 Einreichungen/);
  // abgelehnte zählen nicht mit
  const mitAbgelehnt = [e('mitarbeit', '2026-11-09', 'abgelehnt'), e('mitarbeit', '2026-11-12', 'bestaetigt')];
  assert.deepEqual(pruefeEinreichung(konto(), mitAbgelehnt, teil, { challengeId: 'mitarbeit', datum: '2026-11-09', ep: null, notiz: '' }, heute).fehler, []);
  const zweimal = [e('aufwaermen', '2026-11-02', 'bestaetigt'), e('aufwaermen', '2026-11-05', 'eingereicht')];
  assert.match(pruefeEinreichung(konto(), zweimal, teil, { challengeId: 'aufwaermen', datum: '2026-11-09', ep: null, notiz: '' }, heute).fehler.join(), /höchstens 2×/);
  assert.match(pruefeEinreichung(konto(), [], teil, { challengeId: 'mitarbeit', datum: '2026-11-12', ep: null, notiz: '' }, heute).fehler.join(), /abwesend/);
  assert.match(pruefeEinreichung(konto(), [], teil, { challengeId: 'mitarbeit', datum: '2026-11-16', ep: null, notiz: '' }, heute).fehler.join(), /Zukunft/);
  assert.match(pruefeEinreichung(konto(), [], teil, { challengeId: 'mitarbeit', datum: '2026-10-29', ep: null, notiz: '' }, heute).fehler.join(), /außerhalb/);
  assert.match(pruefeEinreichung(konto(), [], teil, { challengeId: 'idee', datum: '2026-11-09', ep: 12, notiz: '' }, heute).fehler.join(), /Höchstens 10/);
  assert.deepEqual(pruefeEinreichung(konto(), [], teil, { challengeId: 'idee', datum: '2026-11-09', ep: 7, notiz: '' }, heute).fehler, []);
  // ohne lesbare Anwesenheit: nur Hinweis, kein Fehler
  const ohne = pruefeEinreichung(konto(), [], null, { challengeId: 'mitarbeit', datum: '2026-11-12', ep: null, notiz: '' }, heute);
  assert.deepEqual(ohne.fehler, []);
  assert.ok(ohne.hinweise.length > 0);
});

test('Einreich-Tage: vergangene Termine, neueste zuerst, ohne Fehltage', () => {
  const teil: Teilnahme = { id: 't', kontoId: '7', anw: { '2026-11-12': false } };
  assert.deepEqual(einreichTage(konto(), teil, '2026-11-13'), ['2026-11-09', '2026-11-05', '2026-11-02']);
  assert.deepEqual(einreichTage(konto({ anwesenheitPflicht: false }), teil, '2026-11-13'), ['2026-11-12', '2026-11-09', '2026-11-05', '2026-11-02']);
});

test('Konfiguration: unbekannte oder kaputte Werte', () => {
  const k = leseKonfiguration({ skala: 'quatsch', wochenlimit: null, challenges: [{ id: 'x' }, { id: 'y', name: 'Y', kategorie: 'foo' }] });
  assert.equal(k.skala, 'mss');
  assert.equal(k.wochenlimit, null);
  assert.equal(k.challenges.length, 1);
  assert.equal(k.challenges[0].kategorie, 'starter');
  assert.equal(leseKonfiguration(null).challenges.length, 0);
});
