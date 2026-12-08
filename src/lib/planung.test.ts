import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bereinigen, eigeneLoeschen, eigeneSpeichern, faelligText, kalenderwoche, leerePlanung, mappeAssignment,
  montagVon, nichtAbgegeben, pruefePlanung, quadrant, setzeEintrag, wochentage, zusammenfuehren,
  type TeamsAufgabe,
} from './planung.ts';

const jetzt = new Date(2026, 11, 8, 9, 0); // Di 08.12.2026

const teams = (id: string, faellig: Date | null, abgabe: TeamsAufgabe['abgabe'] = 'offen'): TeamsAufgabe => ({
  id, titel: `Aufgabe ${id}`, klasse: 'BWL', faellig: faellig?.toISOString() ?? null, abgabe, webUrl: null, schliesst: null,
});

test('Eisenhower-Quadranten', () => {
  assert.equal(quadrant({ wichtig: true, dringend: true }), 'A');
  assert.equal(quadrant({ wichtig: true, dringend: false }), 'B');
  assert.equal(quadrant({ wichtig: false, dringend: true }), 'C');
  assert.equal(quadrant({ wichtig: false, dringend: false }), 'D');
  assert.equal(quadrant({ wichtig: true, dringend: null }), null);
});

test('Abgegebene Teams-Aufgabe ist immer erledigt und nicht verschiebbar', () => {
  let plan = setzeEintrag(leerePlanung(), 't:1', { spalte: 'geplant' });
  const [a] = zusammenfuehren([teams('1', new Date(2026, 11, 10), 'abgegeben')], plan, jetzt);
  assert.equal(a.spalte, 'erledigt');
  assert.equal(a.spalteFest, true);
  plan = setzeEintrag(plan, 't:2', { spalte: 'erledigt' });
  const [b] = zusammenfuehren([teams('2', new Date(2026, 11, 10))], plan, jetzt);
  assert.equal(b.spalte, 'erledigt');
  assert.equal(nichtAbgegeben(b), true);
});

test('Alte abgegebene Aufgaben werden ausgeblendet, alte offene nicht', () => {
  const alt = new Date(2026, 10, 1);
  const liste = zusammenfuehren([teams('1', alt, 'abgegeben'), teams('2', alt)], leerePlanung(), jetzt);
  assert.deepEqual(liste.map((a) => a.id), ['t:2']);
});

test('Sortierung: A vor B vor unsortiert vor D, dann nach Fälligkeit', () => {
  let plan = leerePlanung();
  plan = setzeEintrag(plan, 't:d', { wichtig: false, dringend: false });
  plan = setzeEintrag(plan, 't:b', { wichtig: true, dringend: false });
  plan = setzeEintrag(plan, 't:a', { wichtig: true, dringend: true });
  const liste = zusammenfuehren(
    [teams('d', null), teams('x2', new Date(2026, 11, 20)), teams('b', null), teams('x1', new Date(2026, 11, 9)), teams('a', null)],
    plan, jetzt,
  );
  assert.deepEqual(liste.map((a) => a.id), ['t:a', 't:b', 't:x1', 't:x2', 't:d']);
});

test('Eigene Aufgaben anlegen, ändern, löschen', () => {
  let plan = eigeneSpeichern(leerePlanung(), { id: 'e:1', titel: '  Ausweis vorbereiten ', notiz: '', faellig: '2026-12-11' }, jetzt);
  plan = setzeEintrag(plan, 'e:1', { spalte: 'inArbeit', wichtig: true });
  plan = eigeneSpeichern(plan, { id: 'e:1', titel: 'Ausweis abholen', notiz: 'Raum 204', faellig: null }, jetzt);
  const [a] = zusammenfuehren([], plan, jetzt);
  assert.equal(a.titel, 'Ausweis abholen');
  assert.equal(a.spalte, 'inArbeit');
  assert.equal(a.faellig, null);
  plan = eigeneLoeschen(plan, 'e:1');
  assert.equal(plan.eigene.length, 0);
  assert.equal(plan.eintraege['e:1'], undefined);
});

test('Bereinigen entfernt nur verschwundene Teams-Aufgaben', () => {
  let plan = setzeEintrag(leerePlanung(), 't:weg', { wichtig: true });
  plan = setzeEintrag(plan, 't:da', { wichtig: true });
  plan = setzeEintrag(plan, 'e:1', { wichtig: true });
  assert.deepEqual(Object.keys(bereinigen(plan, ['da'])).length, 4);
  assert.deepEqual(Object.keys(bereinigen(plan, ['da']).eintraege).sort(), ['e:1', 't:da']);
});

test('Datei prüfen: Müll wird verworfen, Felder bereinigt', () => {
  assert.equal(pruefePlanung(null), null);
  assert.equal(pruefePlanung({ version: 2 }), null);
  const p = pruefePlanung({
    version: 1, geaendert: 'x',
    eintraege: { 't:1': { spalte: 'quatsch', wichtig: 'ja', dringend: true } },
    eigene: [{ id: 'e:1', titel: 'ok', faellig: '11.12.2026' }, { titel: 'ohne id' }],
  });
  assert.deepEqual(p?.eintraege['t:1'], { spalte: 'geplant', wichtig: null, dringend: true, verworfen: null });
  assert.equal(p?.eigene.length, 1);
  assert.equal(p?.eigene[0].faellig, null);
});

test('Graph-Assignment mit Abgabestatus', () => {
  const t = mappeAssignment(
    { id: 'x', displayName: 'Bilanz', classId: 'c1', dueDateTime: '2026-12-10T22:59:00Z', status: 'assigned', submissions: [{ status: 'submitted' }] },
    { c1: 'BWL 11a' },
  );
  assert.equal(t?.abgabe, 'abgegeben');
  assert.equal(t?.klasse, 'BWL 11a');
  assert.equal(mappeAssignment({ id: 'y', status: 'draft' }, {}), null);
  assert.equal(mappeAssignment({ id: 'z', submissions: [{ status: 'reassigned' }] }, {})?.abgabe, 'offen');
});

test('Woche und Kalenderwoche', () => {
  assert.equal(montagVon('2026-12-08'), '2026-12-07');
  assert.equal(montagVon('2026-12-13'), '2026-12-07');
  assert.equal(wochentage('2026-12-07')[6], '2026-12-13');
  assert.equal(kalenderwoche('2026-12-08'), 50);
  assert.equal(kalenderwoche('2027-01-01'), 53);
  assert.equal(kalenderwoche('2027-01-04'), 1);
  assert.equal(faelligText('2026-12-08', '2026-12-08'), 'heute fällig');
  assert.equal(faelligText('2026-12-05', '2026-12-08'), 'seit 3 Tagen überfällig');
});

test('Geschlossene, nicht abgegebene Teams-Aufgaben verschwinden', () => {
  const zu = { ...teams('zu', new Date(2026, 11, 1)), schliesst: new Date(2026, 11, 2).toISOString() };
  const nochOffen = { ...teams('auf', new Date(2026, 11, 1)), schliesst: new Date(2026, 11, 20).toISOString() };
  const abgegeben = { ...teams('ab', new Date(2026, 11, 1), 'abgegeben'), schliesst: new Date(2026, 11, 2).toISOString() };
  const liste = zusammenfuehren([zu, nochOffen, abgegeben], leerePlanung(), jetzt);
  assert.deepEqual(liste.map((a) => a.id).sort(), ['t:ab', 't:auf']);
});

test('Ohne verspätete Abgabe schließt die Aufgabe zur Fälligkeit', () => {
  const t = mappeAssignment({ id: 'x', dueDateTime: '2026-12-01T10:00:00Z', allowLateSubmissions: false }, {});
  assert.equal(t?.schliesst, '2026-12-01T10:00:00Z');
  assert.equal(mappeAssignment({ id: 'y', dueDateTime: '2026-12-01T10:00:00Z', allowLateSubmissions: true }, {})?.schliesst, null);
});

test('Bis 14 Tage überfällig aktiv, danach eingeklappt', () => {
  const plan = setzeEintrag(leerePlanung(), 't:c', { spalte: 'erledigt' }); // erledigt geschoben, aber nicht abgegeben
  const liste = zusammenfuehren(
    [teams('a', new Date(2026, 10, 24)), teams('b', new Date(2026, 10, 23)), teams('c', new Date(2026, 10, 1))],
    plan, jetzt,
  );
  const bereich = Object.fromEntries(liste.map((a) => [a.id, a.bereich]));
  assert.deepEqual(bereich, { 't:a': 'aktiv', 't:b': 'altUeberfaellig', 't:c': 'altUeberfaellig' });
});

test('Nicht mehr bearbeiten: eigener Bereich, Abgabe in Teams geht vor, bleibt beim Bearbeiten erhalten', () => {
  let plan = setzeEintrag(leerePlanung(), 't:1', { verworfen: jetzt.toISOString() });
  plan = setzeEintrag(plan, 't:2', { verworfen: jetzt.toISOString() });
  plan = setzeEintrag(plan, 't:1', { wichtig: true, dringend: false }); // Dialog speichert ohne verworfen
  const liste = zusammenfuehren([teams('1', new Date(2026, 11, 10)), teams('2', new Date(2026, 11, 10), 'abgegeben')], plan, jetzt);
  assert.equal(liste.find((a) => a.id === 't:1')?.bereich, 'verworfen');
  assert.equal(liste.find((a) => a.id === 't:2')?.bereich, 'aktiv');
  plan = setzeEintrag(plan, 't:1', { verworfen: null });
  assert.equal(zusammenfuehren([teams('1', new Date(2026, 11, 10))], plan, jetzt)[0].bereich, 'aktiv');
  assert.equal(pruefePlanung(JSON.parse(JSON.stringify(setzeEintrag(plan, 't:3', { verworfen: 'x' }))))?.eintraege['t:3'].verworfen, 'x');
});
