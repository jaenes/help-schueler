import { leseKonfiguration, type Eintrag, type Prozessnote } from './prozessnote';

/** Testdaten für ?demo=1 – Fälligkeiten relativ zu heute. */
export const DEMO_ICH_PN = 'demo.schueler@schule.example';
const tag = (n: number) => Date.now() + n * 864e5;

const KURS = [
  ['Ada Demo', 'ada'], ['Ben Beispiel', 'ben'], ['Cem Muster', 'cem'], ['Dana Probe', 'dana'], ['Emil Test', 'emil'], ['Fiona Fiktiv', 'fiona'], ['Du (Demo)', 'demo.schueler'],
].map(([name, m]) => ({ name, mail: `${m}@schule.example` }));

export function demoProzessnote(): { noten: Prozessnote[]; eintraege: Eintrag[] } {
  const mathe: Prozessnote = {
    id: '1',
    titel: 'Bruchrechnung · Mathe 11a',
    kursName: 'Mathe 11a',
    status: 'aktiv',
    k: leseKonfiguration({
      format: 'help-prozessnote/1', fach: 'Mathe', thema: 'Bruchrechnung', skala: 'mss', kompetenzen: ['F1', 'F5', 'F8', 'M4', 'P5', 'S7'], anzahlPlan: 3,
      lernaufgaben: [
        { id: 'm1', nummer: '1', stufe: 0, titel: 'Wie stelle ich einen Anteil als Bruch dar?', sozialform: 'Einzelarbeit', faellig: tag(-9) },
        { id: 'm1v', nummer: '1.1', stufe: 1, titel: 'Wo begegnen mir Brüche im Alltag?', sozialform: 'Partnerarbeit', faellig: tag(-6) },
        { id: 'm2', nummer: '2', stufe: 0, titel: 'Welcher Anteil ist größer?', sozialform: 'Einzelarbeit', faellig: tag(-2) },
        { id: 'm3', nummer: '3', stufe: 0, titel: 'Wie kann ich Brüche erweitern und kürzen?', sozialform: 'Gruppenarbeit', faellig: tag(4) },
        { id: 'm4', nummer: '4', stufe: 0, titel: 'Wie addiere ich Brüche mit verschiedenen Nennern?', sozialform: 'frei', faellig: tag(9) },
      ],
      mitglieder: KURS,
    }),
  };
  const bwl: Prozessnote = {
    id: '2',
    titel: 'L5 Beschaffung 1 · BWL 11a',
    kursName: 'BWL 11a',
    status: 'aktiv',
    k: leseKonfiguration({
      format: 'help-prozessnote/1', fach: 'BWL', thema: 'L5 Beschaffung 1 – Von der Bedarfsermittlung zum Angebot', skala: 'note', kompetenzen: ['F3', 'F9', 'M2', 'M3', 'S5'], anzahlPlan: 3,
      lernaufgaben: [
        { id: 'b1', nummer: '1', stufe: 0, titel: 'Welche Waren muss die Firma wann bestellen?', sozialform: 'Partnerarbeit', faellig: tag(3) },
        { id: 'b2', nummer: '2', stufe: 0, titel: 'Wo finden wir geeignete Lieferanten?', sozialform: 'Gruppenarbeit', faellig: tag(8) },
        { id: 'b2v', nummer: '2.1', stufe: 1, titel: 'Woran erkenne ich einen seriösen Online-Lieferanten?', sozialform: 'frei', faellig: tag(10) },
        { id: 'b3', nummer: '3', stufe: 0, titel: 'Welches Angebot sollen wir annehmen?', sozialform: 'frei', faellig: tag(14) },
      ],
      mitglieder: KURS,
    }),
  };
  const eintraege: Eintrag[] = [
    {
      id: 'e1', pnId: '1', art: 'ziel', laId: '', status: 'abgegeben', rueck: '', t: tag(-12),
      inhalt: {
        plan: [
          { code: 'F1', wie: 'Ich schreibe mir zu jeder Lernaufgabe die Fachbegriffe auf und erkläre sie mit eigenen Worten.' },
          { code: 'F8', wie: 'Ich rechne zu jeder Regel drei eigene Beispiele.' },
          { code: 'M4', wie: 'Ich mache mir eine Übersicht mit allen Regeln.' },
        ],
        zusatz: [{ code: 'P7', wie: 'Nach jeder Lernaufgabe frage ich mich, was ich noch nicht verstanden habe.' }],
        methoden: ['Mindmap', 'Strukturierte Übersicht (z. B. Tabelle, Vergleich, Schema)'],
        methodenWarum: 'Mit einer Mindmap behalte ich den Überblick, mit einer Tabelle kann ich Regeln vergleichen.',
        sozialformen: ['EA', 'PA'],
        sozialWarum: 'Allein verstehe ich es am besten, zu zweit kann ich prüfen, ob ich richtig liege.',
      },
    },
    {
      id: 'e2', pnId: '1', art: 'la', laId: 'm1', status: 'abgegeben', rueck: '', t: tag(-9),
      inhalt: {
        antwort: 'Ein Bruch zeigt einen Teil von einem Ganzen. Der Nenner sagt, in wie viele Teile geteilt wird, der Zähler, wie viele davon gemeint sind.',
        methode: 'Mindmap', methodeSonstiges: '', methodeWarum: 'So konnte ich Zähler und Nenner mit Beispielen nebeneinander stellen.',
        sozialform: 'EA', mitWem: [], sozialWarum: 'Ich wollte es erst allein verstehen.',
      },
    },
    {
      id: 'e3', pnId: '1', art: 'la', laId: 'm2', status: 'zurueckgegeben', rueck: 'Bitte begründe, warum du so vergleichst – ein Beispiel reicht.', t: tag(-2),
      inhalt: { antwort: 'Durch Vergleichen.', methode: 'Stichpunkte / Fließtext', methodeSonstiges: '', methodeWarum: 'Ging schnell.', sozialform: 'EA', mitWem: [], sozialWarum: 'Wollte allein.' },
    },
  ];
  return { noten: [mathe, bwl], eintraege };
}
