import { isoTag, leerePlanung, plusTage, setzeEintrag, eigeneSpeichern, teamsId, type Planung, type TeamsAufgabe } from './planung';

/** Testdaten für ?demo=1 – immer relativ zu heute, damit Board und Kalender gefüllt sind. */
function zeitpunkt(tage: number, stunde = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + tage);
  d.setHours(stunde, minute, 0, 0);
  return d.toISOString();
}

export function demoTeamsAufgaben(): TeamsAufgabe[] {
  return [
    { id: 'd1', titel: 'Deckungsbeitragsrechnung: Übungsblatt 3', klasse: 'BWL 11a', faellig: zeitpunkt(1), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd2', titel: 'Bewerbungsschreiben überarbeiten', klasse: 'Deutsch 11a', faellig: zeitpunkt(3, 8, 0), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd3', titel: 'Präsentation Marketing-Mix (Gruppe 2)', klasse: 'BWL 11a', faellig: zeitpunkt(6), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd4', titel: 'Vokabeltest vorbereiten: Business Letters', klasse: 'Englisch 11a', faellig: zeitpunkt(2), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd5', titel: 'Kalkulationsschema Handelswaren', klasse: 'BWL 11a', faellig: zeitpunkt(-1), abgabe: 'abgegeben', webUrl: null, schliesst: null },
    { id: 'd6', titel: 'Reflexion Gruppenarbeit', klasse: 'HeLP', faellig: zeitpunkt(-2), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd8', titel: 'Fallstudie Beschaffung', klasse: 'BWL 11a', faellig: zeitpunkt(-20), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd9', titel: 'Wortliste Unit 3', klasse: 'Englisch 11a', faellig: zeitpunkt(-30), abgabe: 'offen', webUrl: null, schliesst: null },
    { id: 'd10', titel: 'Geschlossene Aufgabe (wird nicht angezeigt)', klasse: 'BWL 11a', faellig: zeitpunkt(-5), abgabe: 'offen', webUrl: null, schliesst: zeitpunkt(-4) },
    { id: 'd7', titel: 'Excel: Diagramme zur Umsatzentwicklung', klasse: 'Wirtschaftsinformatik', faellig: zeitpunkt(9), abgabe: 'offen', webUrl: null, schliesst: null },
  ];
}

export function demoPlanung(): Planung {
  const heute = isoTag(new Date());
  let p = leerePlanung();
  p = setzeEintrag(p, teamsId('d1'), { spalte: 'inArbeit', wichtig: true, dringend: true });
  p = setzeEintrag(p, teamsId('d2'), { spalte: 'geplant', wichtig: true, dringend: false });
  p = setzeEintrag(p, teamsId('d4'), { spalte: 'geplant', wichtig: false, dringend: true });
  p = setzeEintrag(p, teamsId('d6'), { spalte: 'erledigt', wichtig: true, dringend: true });
  p = eigeneSpeichern(p, { id: 'e:demo1', titel: 'Lernprofi-Ausweis vorbereiten', notiz: 'Foto mitbringen, Unterschrift der Eltern', faellig: plusTage(heute, 4) });
  p = setzeEintrag(p, 'e:demo1', { spalte: 'geplant', wichtig: true, dringend: false });
  p = eigeneSpeichern(p, { id: 'e:demo2', titel: 'Lernzettel KLR zusammenfassen', notiz: '', faellig: plusTage(heute, 5) });
  p = setzeEintrag(p, 'e:demo2', { spalte: 'inArbeit', wichtig: true, dringend: null });
  p = setzeEintrag(p, teamsId('d9'), { verworfen: new Date().toISOString() });
  p = eigeneSpeichern(p, { id: 'e:demo3', titel: 'Ordner sortieren', notiz: '', faellig: null });
  return p;
}
