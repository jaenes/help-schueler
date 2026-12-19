import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aktuell, alsAbschluss, leererAbschluss, leereReflexion, leeresZiel, leseKonfiguration, methodenListe, METHODE_PLAN, METHODE_SONSTIGES, METHODENBOX_EINGEBAUT, offeneRueckgabe,
  alsAnmeldung, hatRaster, leseAnmeldung, OHNE_RASTER, pruefeAbschluss, pruefeAnmeldung, pruefeReflexion, pruefeZiel, saetze, stand, type Eintrag, type Prozessnote,
} from './prozessnote.ts';

const pn = (k: Record<string, unknown> = {}): Prozessnote => ({
  id: '5', titel: 'Bruchrechnung · 11a', kursName: '11a', status: 'aktiv',
  k: leseKonfiguration({
    format: 'help-prozessnote/1', fach: 'Mathe', thema: 'Bruchrechnung', skala: 'mss', kompetenzen: ['F1', 'F8', 'M4', 'P5', 'X9'], anzahlPlan: 3,
    lernaufgaben: [
      { id: 'a', nummer: '1', stufe: 0, titel: 'Frage 1?', sozialform: 'Einzelarbeit', faellig: 1000 },
      { id: 'av', nummer: '1.1', stufe: 1, titel: 'Vertiefung?', sozialform: 'frei' },
      { id: 'b', nummer: '2', stufe: 0, titel: 'Frage 2?', sozialform: 'frei', faellig: 5000 },
    ],
    mitglieder: [{ name: 'Ada', mail: 'Ada@Schule' }, { name: 'Ben', mail: 'ben@schule' }],
    ...k,
  }),
});
let n = 0;
const e = (art: Eintrag['art'], laId = '', status: Eintrag['status'] = 'abgegeben', t = ++n): Eintrag => ({ id: String(t), pnId: '5', art, laId, inhalt: {}, status, rueck: '', t });

test('Konfiguration: unbekannte Codes fliegen raus, Mails klein, Anzahl höchstens so viele wie Codes', () => {
  const k = pn().k;
  assert.deepEqual(k.kompetenzen, ['F1', 'F8', 'M4', 'P5']);
  assert.equal(k.anzahlPlan, 3);
  assert.equal(k.mitglieder[0].mail, 'ada@schule');
  assert.equal(k.lernaufgaben[1].faellig, null);
  assert.equal(pn({ kompetenzen: ['F1', 'M2'] }).k.anzahlPlan, 2);
});

test('Stand: ohne Zielvereinbarung sind die Lernaufgaben gesperrt', () => {
  const s = stand(pn(), []);
  assert.equal(s.ziel, 'offen');
  assert.equal(s.la.a, 'gesperrt');
  assert.equal(s.abschluss, 'gesperrt');
  assert.equal(s.gesamt, 4);
  assert.equal(s.naechstes?.art, 'ziel');
});

test('Stand: Abschluss erst nach allen Pflicht-Lernaufgaben, Vertiefungen zählen extra', () => {
  const p = pn();
  let s = stand(p, [e('ziel'), e('la', 'a'), e('la', 'av')]);
  assert.equal(s.reflektiert, 1);
  assert.equal(s.vertiefungen, 1);
  assert.equal(s.abschluss, 'gesperrt');
  assert.equal(s.naechstes?.laId, 'b');
  s = stand(p, [e('ziel'), e('la', 'a'), e('la', 'b')]);
  assert.equal(s.abschluss, 'offen');
  assert.equal(s.erledigt, 3);
  s = stand(p, [e('ziel'), e('la', 'a'), e('la', 'b'), e('abschluss')]);
  assert.equal(s.erledigt, 4);
  assert.equal(s.naechstes, null);
});

test('Zurückgegeben: neu zu schreiben, bis ein neuer Eintrag da ist', () => {
  const alt = e('la', 'a', 'zurueckgegeben', 10);
  const l = [e('ziel', '', 'abgegeben', 5), alt];
  assert.equal(aktuell(l, 'la', 'a'), null);
  assert.equal(offeneRueckgabe(l, 'la', 'a'), alt);
  const s = stand(pn(), l);
  assert.equal(s.la.a, 'zurueckgegeben');
  assert.match(s.naechstes!.text, /überarbeiten/);
  const neu = e('la', 'a', 'abgegeben', 11);
  assert.equal(aktuell([...l, neu], 'la', 'a'), neu);
  assert.equal(offeneRueckgabe([...l, neu], 'la', 'a'), null);
});

test('Abgeschlossene Prozessnote: kein nächster Schritt', () => {
  assert.equal(stand({ ...pn(), status: 'abgeschlossen' }, []).naechstes, null);
});

test('Zielvereinbarung: genau 3 aus dem Plan, 1–2 andere aus dem Raster, Begründungen', () => {
  const k = pn().k;
  const z = { ...leeresZiel(), plan: [{ code: 'F1', wie: 'mit eigenen Beispielen üben' }, { code: 'F8', wie: 'drei Aufgaben selbst rechnen' }], zusatz: [{ code: 'F1', wie: 'noch mehr üben dazu' }], methoden: ['Mindmap'], methodenWarum: 'gut', sozialformen: [], sozialWarum: '' };
  const f = pruefeZiel(z, k);
  assert.ok(f.some((x) => x.includes('genau 3')));
  assert.ok(f.some((x) => x.includes('nicht schon im Plan')));
  assert.ok(f.some((x) => x.includes('Begründe, warum du diese Methoden')));
  assert.ok(f.some((x) => x.includes('Sozialform')));
  const ok = { ...z, plan: [...z.plan, { code: 'M4', wie: 'eine Übersicht für alles' }], zusatz: [{ code: 'S7', wie: 'im Team fair bleiben' }], methodenWarum: 'Damit behalte ich den Überblick.', sozialformen: ['EA' as const], sozialWarum: 'Ich arbeite gern allein.' };
  assert.deepEqual(pruefeZiel(ok, k), []);
});

test('Reflexion: Partner bei PA genau einer, bei GA mindestens zwei, Sonstiges braucht Text', () => {
  const r = { ...leereReflexion(), antwort: 'Der Nenner teilt das Ganze.', methode: METHODE_SONSTIGES, methodeWarum: 'Das passte am besten.', sozialform: 'PA' as const, mitWem: [], sozialWarum: 'Zu zweit geht es schneller.' };
  let f = pruefeReflexion(r);
  assert.ok(f.some((x) => x.includes('Sonstiges')));
  assert.ok(f.some((x) => x.includes('Partnerarbeit')));
  f = pruefeReflexion({ ...r, methodeSonstiges: 'Comic', sozialform: 'GA', mitWem: ['Ada'] });
  assert.ok(f.some((x) => x.includes('mindestens zwei')));
  assert.deepEqual(pruefeReflexion({ ...r, methode: METHODE_PLAN, sozialform: 'GA', mitWem: ['Ada', 'Ben'] }), []);
  // vorgegebene Methode: keine Begründung nötig
  assert.deepEqual(pruefeReflexion({ ...r, methode: METHODE_PLAN, methodeWarum: '', sozialform: 'GA', mitWem: ['Ada', 'Ben'] }), []);
  assert.ok(pruefeReflexion({ ...r, methode: 'Mindmap', methodeWarum: '', sozialform: 'GA', mitWem: ['Ada', 'Ben'] }).some((x) => x.includes('Methode entschieden')));
  assert.ok(pruefeReflexion({ ...r, antwort: 'weiß nicht' }).some((x) => x.includes('1 bis 3 Sätzen')));
});

test('Abschluss: Selbsteinschätzung passend zur Skala', () => {
  const a = {
    gelernt: 'Brüche addieren mit kgV', gutFunktioniert: 'Die Zeitplanung hat geklappt', andersMachen: 'Früher Fragen stellen', inhaltlich: 'Kürzen ändert den Wert nicht',
    konsolidierung: 'ja' as const, konsolidierungWie: 'Ergebnis vorgestellt, Feedback geholt', handlungsprodukt: 'teilweise' as const, handlungsproduktWie: 'Ein Beispiel ergänzt', selbstnote: 12,
  };
  assert.deepEqual(pruefeAbschluss(a, 'mss'), []);
  assert.ok(pruefeAbschluss(a, 'note').some((x) => x.includes('Arbeitsprozess')));
  assert.deepEqual(pruefeAbschluss({ ...a, selbstnote: 2 }, 'note'), []);
  assert.ok(pruefeAbschluss({ ...a, selbstnote: null }, 'mss').length === 1);
});

test('Abschluss: Konsolidierung und Handlungsprodukt brauchen Einschätzung und Beispiel', () => {
  const a = { ...leererAbschluss(), gelernt: 'Brüche addieren mit kgV', gutFunktioniert: 'Die Zeitplanung hat geklappt', andersMachen: 'Früher Fragen stellen', inhaltlich: 'Kürzen ändert den Wert nicht', selbstnote: 12 };
  assert.equal(pruefeAbschluss(a, 'mss').length, 2);
  assert.equal(pruefeAbschluss({ ...a, konsolidierung: 'nein', handlungsprodukt: 'ja' }, 'mss').length, 2);
  assert.deepEqual(pruefeAbschluss({ ...a, konsolidierung: 'nein', konsolidierungWie: 'Ich war in beiden Phasen krank', handlungsprodukt: 'ja', handlungsproduktWie: 'Beispiel mit Nennern ergänzt' }, 'mss'), []);
  // alte Abschlussreflexionen ohne die neuen Felder lassen sich weiter lesen
  assert.equal(alsAbschluss({ gelernt: 'x', selbstnote: 10 }).konsolidierung, '');
});

test('Methodenliste: Plan zuerst, Sonstiges zuletzt, keine Doppelten aus der Methodenbox', () => {
  const l = methodenListe([...METHODENBOX_EINGEBAUT, { titel: 'Mindmap', kategorie: 'produkt' }, { titel: 'Erklärvideo', kategorie: 'produkt' }, { titel: 'Präsentation', kategorie: 'produkt' }]);
  assert.equal(l[0].name, METHODE_PLAN);
  assert.equal(l.at(-1)!.name, METHODE_SONSTIGES);
  assert.equal(l.filter((m) => m.name === 'Mindmap').length, 1);
  assert.equal(l.filter((m) => m.name === 'Präsentation').length, 1);
  assert.ok(l.some((m) => m.name === 'Lernplakat' && m.gruppe === 'produkt'));
  assert.ok(l.some((m) => m.name === 'Kanban' && m.gruppe === 'organisation'));
});

test('Sätze zählen', () => {
  assert.equal(saetze(''), 0);
  assert.equal(saetze('Eins. Zwei! Drei? Vier'), 4);
  assert.equal(saetze('Nur ein Satz ohne Punkt'), 1);
});

test('Konsolidierung: Anmeldung braucht nur Methode, Sozialform und Team – keine Antwort', () => {
  const r = { ...leereReflexion(), methode: 'Podcast', sozialform: 'GA' as const, mitWem: ['Ada'] };
  assert.deepEqual(pruefeAnmeldung(r), ['Wähle alle aus deiner Gruppe (mindestens zwei).']);
  assert.deepEqual(pruefeAnmeldung({ ...r, mitWem: ['Ada', 'Ben'] }), []);
  assert.equal(pruefeAnmeldung({ ...r, sozialform: 'EA' }).length, 0);
  assert.equal(pruefeAnmeldung({ ...r, sozialform: 'EA', methode: METHODE_SONSTIGES }).length, 1);
  assert.deepEqual(alsAnmeldung({ ...r, sozialform: 'EA', methodeSonstiges: 'alt' }, '2026-12-21'), { methode: 'Podcast', methodeSonstiges: '', sozialform: 'EA', mitWem: [], wann: '2026-12-21' });
});

test('Konsolidierung: eigener Eintrag je Lernaufgabe, zählt nicht als Reflexion, mehrere je Plan', () => {
  const p = pn();
  const s = stand(p, [e('ziel'), e('kons', 'a'), e('kons', 'b'), e('kons', 'av', 'zurueckgegeben')]);
  assert.deepEqual(s.kons, { a: true, b: true });
  assert.equal(s.la.a, 'offen');
  assert.equal(s.reflektiert, 0);
  assert.equal(s.erledigt, 1);
  assert.equal(aktuell([e('kons', 'a')], 'kons', 'b'), null);
});

test('Konsolidierung: Wunschtermin ist optional, aber nicht in der Vergangenheit', () => {
  const r = { ...leereReflexion(), methode: 'Podcast', sozialform: 'EA' as const };
  assert.deepEqual(pruefeAnmeldung(r, '', '2026-12-18'), []);
  assert.deepEqual(pruefeAnmeldung(r, '2026-12-18', '2026-12-18'), []);
  assert.equal(pruefeAnmeldung(r, '2026-12-17', '2026-12-18').length, 1);
  assert.equal(leseAnmeldung({ methode: 'Podcast', wann: '21.12.' }).wann, '');
  assert.equal(leseAnmeldung({ wann: '2026-12-21' }).wann, '2026-12-21');
});

test('Konsolidierung: nur Methoden mit Bewertungsraster', () => {
  const box = [{ titel: 'Podcast', kategorie: 'produkt', raster: true }, { titel: 'Wandzeitung', kategorie: 'produkt', raster: true }, { titel: '5-Schritt-Lesemethode', kategorie: 'lernen', raster: false }];
  const m = methodenListe(box);
  assert.equal(hatRaster(m, 'Podcast'), true, 'Grundform erbt das Raster der Methodenbox');
  assert.equal(hatRaster(m, 'Wandzeitung'), true);
  assert.equal(hatRaster(m, '5-Schritt-Lesemethode'), false);
  assert.equal(hatRaster(m, 'Stichpunkte / Fließtext'), false);
  assert.equal(hatRaster(m, 'Sonstiges'), false);
  assert.equal(hatRaster(m, METHODE_PLAN), true, 'Plan-Methode entscheidet die Lehrkraft');
  const r = { methode: '5-Schritt-Lesemethode', methodeSonstiges: '', sozialform: 'EA' as const, mitWem: [] };
  assert.deepEqual(pruefeAnmeldung(r, '', '', m), [OHNE_RASTER]);
  assert.deepEqual(pruefeAnmeldung({ ...r, methode: 'Wandzeitung' }, '', '', m), []);
  assert.deepEqual(pruefeAnmeldung(r), [], 'ohne Methodenliste keine Rasterprüfung');
  const fall = methodenListe(METHODENBOX_EINGEBAUT);
  assert.equal(hatRaster(fall, 'Erklärvideo'), true);
  assert.equal(hatRaster(fall, 'Lernkarten'), false);
});
