import type { MeineDaten } from './types';

/** Testdaten, angelehnt an den Screenshot (5 CheckIns, letzter HeLP-Level 3,7). */
export const DEMO_DATEN: MeineDaten = {
  displayName: 'Demo Schüler:in',
  profil: { ordnungsdienst1: true, ordnungsdienst2: false, strike: null },
  checkIns: [
    ci(1, '2026-09-08', 2.5, 2.3, 3.5, 1.3, 2.4, {
      aussagen: {
        PK_1: 1, PK_2: 1, PK_3: 2, PK_4: 1,
        MK_1: 3, MK_2: 3, MK_3: 2, MK_4: 1,
        SK_1: 3, SK_2: 4, SK_3: 4, SK_4: 3,
        FK_1: 3, FK_2: 3, FK_3: 2, FK_4: 2,
      },
    }),
    ci(2, '2026-09-29', 3.0, 2.0, 3.0, 2.3, 2.6),
    ci(3, '2026-10-20', 4.0, 3.7, 4.3, 3.5, 3.9),
    ci(4, '2026-11-10', 1.3, 1.1, 1.5, 0.5, 1.1),
    ci(5, '2026-12-01', 3.5, 3.5, 4.0, 3.8, 3.7, {
      begruendung: 'Deutlich strukturierter als im November. Hilfe holst du dir noch zu spät.',
      aussagen: {
        PK_1: 4, PK_2: 4, PK_3: 3, PK_4: 4,
        MK_1: 4, MK_2: 4, MK_3: 4, MK_4: 2,
        SK_1: 4, SK_2: 5, SK_3: 4, SK_4: 3,
        FK_1: 4, FK_2: 4, FK_3: 3, FK_4: 3,
      },
      goodLearning: 'Die Gruppenarbeit zur Kostenrechnung lief strukturiert, wir haben die Rollen früh verteilt.',
      keepDoing: 'Ich schreibe mir am Anfang der Stunde ein Tagesziel auf.',
      challenges: 'Bei den Übungsaufgaben zur Deckungsbeitragsrechnung habe ich zu spät nach Hilfe gefragt.',
      changePlan: 'Ich will schneller merken, wenn ich festhänge.',
      actionSteps: 'Nach 10 Minuten ohne Fortschritt frage ich ein Teammitglied oder nutze die Lernprofi-Sprechstunde.',
      developmentGoal: 'Fachlich sicherer werden in der Kosten- und Leistungsrechnung.',
    }),
  ],
};

function ci(
  seq: number,
  datum: string,
  fach: number,
  methoden: number,
  sozial: number,
  personal: number,
  help: number,
  texte: Partial<MeineDaten['checkIns'][number]> = {},
): MeineDaten['checkIns'][number] {
  return {
    id: String(seq),
    checkInDate: datum,
    sequence: seq,
    fach,
    methoden,
    sozial,
    personal,
    helpLevel: help,
    goodLearning: null,
    keepDoing: null,
    challenges: null,
    changePlan: null,
    actionSteps: null,
    developmentGoal: null,
    begruendung: null,
    aussagen: {},
    ...texte,
  };
}
