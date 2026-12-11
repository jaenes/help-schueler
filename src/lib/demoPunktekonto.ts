import { isoVon, leseKonfiguration, termine, type Anwesenheit, type Eintrag, type Konto, type Teilnahme } from './punktekonto';
import type { KontoDaten } from './punktekontoGraph';

/** Testdaten für ?demo=1 – immer relativ zu heute, damit Countdown und Wochenlimit passen. */
const tag = (tage: number, aufFreitag = false) => {
  const d = new Date();
  d.setDate(d.getDate() + tage);
  // Ende auf den nächsten Freitag legen, damit das Konto mit einem Unterrichtstag endet
  if (aufFreitag) d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return isoVon(d);
};

export const DEMO_ICH = 'demo.schueler@schule.example';

export function demoPunktekonto(): KontoDaten[] {
  const konto: Konto = {
    id: '1',
    titel: 'Ausdauer · Sport 11a',
    kursName: 'Sport 11a',
    beginn: tag(-38),
    ende: tag(24, true),
    status: 'aktiv',
    k: leseKonfiguration({
      format: 'help-punktekonto/1',
      fach: 'Sport',
      thema: 'Ausdauer',
      skala: 'mss',
      wochenlimit: 2,
      anwesenheitPflicht: true,
      ideeMaxEp: 10,
      rhythmus: [
        { wochentag: 1, beginn: '08:00', ende: '09:30' },
        { wochentag: 3, beginn: '09:45', ende: '11:15' },
        { wochentag: 5, beginn: '11:30', ende: '13:00' },
      ],
      ausfall: [],
      challenges: [
        ['mitarbeit', 'starter', '⚡', 'Mitarbeit/aktive Teilnahme', 6, 7, false, 'Pünktlich da, stellt Rückfragen, startet direkt in die Übungszeit, hält durch, beachtet Regeln und Sicherheit, fair.'],
        ['manager', 'starter', '🛠', 'Manager-Rolle', 4, 7, false, 'Auf- und Abbau, Schiedsrichter, Zeitnehmer, Regelwärter – zu Beginn bei der Lehrkraft melden.'],
        ['support', 'starter', '🤝', 'Support-Crew', 2, 7, false, 'Mitschüler:innen beim Üben unterstützen.'],
        ['aufwaermen', 'wildcard', '🔥', 'Aufwärmprogramm', 8, 2, true, 'Zum Thema ein passendes Aufwärmprogramm ausarbeiten und anleiten.'],
        ['protokoll', 'wildcard', '🗒', 'Stundenprotokoll', 6, 2, false, 'Stundeninhalt, was habe ich gelernt, woran muss ich noch arbeiten? (1 Seite, handschriftlich)'],
        ['ausarbeitung', 'wildcard', '📚', 'Ausarbeitung', 10, 2, true, 'Zu einem Bereich passend zum Thema, mit kurzer Vorstellung.'],
        ['spiel', 'wildcard', '🎮', 'Spiel', 6, 2, true, 'Zum Thema ein passendes Spiel ausarbeiten und anleiten.'],
        ['idee', 'idee', '💡', 'Deine Idee', null, 1, true, 'Deine Idee passt zum Thema und bringt den Unterricht voran.'],
      ].map(([id, kategorie, icon, name, ep, max, absprache, beschreibung]) => ({ id, kategorie, icon, name, ep, max, absprache, beschreibung })),
      notentabelle: [[95, 999, 15], [90, 94, 14], [85, 89, 13], [80, 84, 12], [75, 79, 11], [70, 74, 10], [65, 69, 9], [60, 64, 8], [55, 59, 7], [52, 54, 6], [48, 51, 5], [45, 47, 4], [38, 44, 3], [31, 37, 2], [21, 30, 1], [0, 20, 0]]
        .map(([min, max, note]) => ({ min, max, note })),
    }),
  };

  // Anwesenheit für alle vergangenen Termine außer dem heutigen: einmal entschuldigt, einmal unentschuldigt gefehlt
  const vergangen = termine(konto, tag(-1));
  const anw: Record<string, Anwesenheit> = {};
  vergangen.forEach((d, i) => (anw[d] = i === 4 ? false : i === 9 ? 'u' : true));
  const teil: Teilnahme = { id: 't1', kontoId: konto.id, anw };

  let n = 0;
  const eintrag = (challengeId: string, datum: string, status: Eintrag['status'], extra: Partial<Eintrag> = {}): Eintrag => {
    const c = konto.k.challenges.find((x) => x.id === challengeId)!;
    return {
      id: `d${++n}`, kontoId: konto.id, mail: DEMO_ICH, titel: c.name, challengeId, ep: c.ep, datum, notiz: '', status, grund: '',
      t: new Date(datum).getTime() + 3600e3, von: DEMO_ICH, vonId: 'ich', geaendertId: status === 'eingereicht' ? 'ich' : 'lehrkraft', ...extra,
    };
  };
  const da = vergangen.filter((d) => anw[d]);
  const eintraege: Eintrag[] = [
    eintrag('mitarbeit', da[0], 'bestaetigt', { notiz: 'Die ganze Stunde mitgelaufen' }),
    eintrag('manager', da[1], 'bestaetigt', { notiz: 'Hütchen aufgebaut' }),
    eintrag('mitarbeit', da[2], 'bestaetigt'),
    eintrag('aufwaermen', da[3], 'bestaetigt', { notiz: 'Aufwärmen mit Musik angeleitet' }),
    eintrag('support', da[4], 'abgelehnt', { notiz: 'Lea geholfen', grund: 'An dem Tag hattet ihr Einzeltraining – bitte konkreter beschreiben.' }),
    eintrag('mitarbeit', da[5], 'bestaetigt'),
    eintrag('protokoll', da[6], 'bestaetigt', { notiz: 'Protokoll liegt im Ordner' }),
    eintrag('manager', da[da.length - 2], 'bestaetigt'),
    eintrag('mitarbeit', da[da.length - 1], 'eingereicht', { notiz: 'Habe heute die Zeit gestoppt und mitgemacht' }),
  ].filter((e) => e.datum);
  return [{ konto, teil, eintraege }, zweitesKonto()];
}

/** Zweites Konto, damit die Kartenliste in der Demo zu sehen ist: Noten 1–6, kein Wochenlimit. */
function zweitesKonto(): KontoDaten {
  const konto: Konto = {
    id: '2',
    titel: 'Bruchrechnung · Mathe 11a',
    kursName: 'Mathe 11a',
    beginn: tag(-20),
    ende: tag(30, true),
    status: 'aktiv',
    k: leseKonfiguration({
      format: 'help-punktekonto/1',
      fach: 'Mathe',
      thema: 'Bruchrechnung',
      skala: 'note',
      wochenlimit: null,
      anwesenheitPflicht: true,
      ideeMaxEp: 8,
      rhythmus: [
        { wochentag: 2, beginn: '08:00', ende: '09:30' },
        { wochentag: 4, beginn: '11:30', ende: '13:00' },
      ],
      ausfall: [],
      challenges: [
        ['mitarbeit', 'starter', '⚡', 'Mitarbeit', 4, 10, false, 'Aktiv dabei, fragt nach, arbeitet die Übungszeit durch.'],
        ['erklaeren', 'starter', '🤝', 'Erklär-Profi', 3, 5, false, 'Einer Mitschülerin oder einem Mitschüler einen Rechenweg erklärt.'],
        ['erklaervideo', 'wildcard', '🎬', 'Erklärvideo', 10, 1, true, 'Kurzes Video zu einer Rechenregel, max. 3 Minuten.'],
        ['idee', 'idee', '💡', 'Deine Idee', null, 1, true, 'Deine Idee passt zum Thema und bringt den Unterricht voran.'],
      ].map(([id, kategorie, icon, name, ep, max, absprache, beschreibung]) => ({ id, kategorie, icon, name, ep, max, absprache, beschreibung })),
      notentabelle: [[40, 999, 1], [32, 39, 2], [24, 31, 3], [16, 23, 4], [8, 15, 5], [0, 7, 6]].map(([min, max, note]) => ({ min, max, note })),
    }),
  };
  const vergangen = termine(konto, tag(-1));
  const anw: Record<string, boolean> = {};
  vergangen.forEach((d) => (anw[d] = true));
  let n = 100;
  const eintrag = (challengeId: string, datum: string, status: Eintrag['status']): Eintrag => {
    const c = konto.k.challenges.find((x) => x.id === challengeId)!;
    return {
      id: `d${++n}`, kontoId: konto.id, mail: DEMO_ICH, titel: c.name, challengeId, ep: c.ep, datum, notiz: '', status, grund: '',
      t: new Date(datum).getTime() + 3600e3, von: DEMO_ICH, vonId: 'ich', geaendertId: status === 'eingereicht' ? 'ich' : 'lehrkraft',
    };
  };
  const eintraege: Eintrag[] = [
    eintrag('mitarbeit', vergangen[0], 'bestaetigt'),
    eintrag('erklaeren', vergangen[1], 'bestaetigt'),
    eintrag('mitarbeit', vergangen[2], 'bestaetigt'),
    eintrag('mitarbeit', vergangen[vergangen.length - 1], 'eingereicht'),
    eintrag('erklaeren', vergangen[vergangen.length - 1], 'eingereicht'),
  ].filter((e) => e.datum);
  return { konto, teil: { id: 't2', kontoId: konto.id, anw }, eintraege };
}
