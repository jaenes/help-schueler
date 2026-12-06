/**
 * Interne SharePoint-Spaltennamen – am 06.12.2026 aus der HeLP-Site ausgelesen.
 * Achtung: Interne Namen weichen teils vom Anzeigenamen ab (Tippfehler/Umbenennungen bleiben intern erhalten).
 */
export const FELDER = {
  checkIns: {
    student: 'Student', // Person -> Graph liefert StudentLookupId
    datum: 'CheckInDate',
    sequenz: 'CheckInSequence',
    fach: 'Fach',
    methoden: 'Methoden',
    sozial: 'Sozial',
    personal: 'Personal',
    helpLevel: 'HeLP_Level',
    goodLearning: 'GoodLearniing', // sic! interner Name mit doppeltem i
    keepDoing: 'KeepDoing',
    challenges: 'Challenges',
    changePlan: 'ChangePlan',
    actionSteps: 'ActionSteps',
    developmentGoal: 'DevelopmentGoal',
    // Anzeigename "AssessmentNote" (Begründung der Einschätzung). Interner Name laut Spaltenliste vom 06.12.: PK_Comment.
    begruendung: 'PK_Comment',
    // Textspalte, die der Flow „HeLP CheckIn freigeben“ füllt (kleingeschriebene E-Mail des Schülers).
    studentEmail: 'StudentEmail',
  },
  /** Liste „HeLP Schülerstatus“: vom Flow gepflegte Kopie ohne Bemerkungen/Unterschrift. */
  schuelerstatus: {
    studentEmail: 'StudentEmail',
    ordnungsdienst1: 'Ordnungsdienst1', // Ja/Nein
    ordnungsdienst2: 'Ordnungsdienst2', // Ja/Nein
    strike: 'Strike', // Text
  },
  lernprofis: {
    name: 'Name', // Person -> NameLookupId
    ordnungsdienst1: 'Ordnungsdienste', // Anzeigename "Ordnungsdienst 1", Datum
    ordnungsdienst2: 'Ordnungsdienst2', // Anzeigename "Ordnungsdienst 2", Datum
    strike: 'Strike', // Auswahl
  },
} as const;

type Felder = Record<string, unknown>;

/** SharePoint liefert Zahlen je nach Spaltentyp als number oder Text ("3,5"). */
export function zahl(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function text(v: unknown): string | null {
  return v === null || v === undefined || v === '' ? null : String(v);
}

const STRIKES = ['Strike 1', 'Strike 2', 'Ausweis eingezogen', 'Probezeit'] as const;

/** Einzelaussagen PK_1 … FK_4 (Zahlenspalten 0–5). */
export const AUSSAGE_SPALTEN = (['PK', 'MK', 'SK', 'FK'] as const).flatMap((b) => [1, 2, 3, 4].map((n) => `${b}_${n}`));

export function mappeCheckIn(id: string, f: Felder) {
  const F = FELDER.checkIns;
  const aussagen: Record<string, number | null> = {};
  for (const k of AUSSAGE_SPALTEN) aussagen[k] = zahl(f[k]);
  return {
    id,
    checkInDate: text(f[F.datum]) ?? '',
    sequence: zahl(f[F.sequenz]) ?? 0,
    fach: zahl(f[F.fach]),
    methoden: zahl(f[F.methoden]),
    sozial: zahl(f[F.sozial]),
    personal: zahl(f[F.personal]),
    helpLevel: zahl(f[F.helpLevel]),
    goodLearning: text(f[F.goodLearning]),
    keepDoing: text(f[F.keepDoing]),
    challenges: text(f[F.challenges]),
    changePlan: text(f[F.changePlan]),
    actionSteps: text(f[F.actionSteps]),
    developmentGoal: text(f[F.developmentGoal]),
    begruendung: text(f[F.begruendung]),
    aussagen,
  };
}

export function mappeProfil(f: Felder) {
  const F = FELDER.lernprofis;
  const strike = text(f[F.strike]);
  return {
    // Power App prüft nur !IsBlank(...) – jeder Wert gilt als "erledigt"
    ordnungsdienst1: f[F.ordnungsdienst1] !== null && f[F.ordnungsdienst1] !== undefined && f[F.ordnungsdienst1] !== '',
    ordnungsdienst2: f[F.ordnungsdienst2] !== null && f[F.ordnungsdienst2] !== undefined && f[F.ordnungsdienst2] !== '',
    strike: (STRIKES as readonly string[]).includes(strike ?? '') ? (strike as (typeof STRIKES)[number]) : null,
  };
}

/** Ja/Nein-Spalte oder Datum: jeder gesetzte Wert außer false gilt als erledigt. */
function gesetzt(v: unknown): boolean {
  return v !== null && v !== undefined && v !== '' && v !== false;
}

export function mappeStatus(f: Felder) {
  const F = FELDER.schuelerstatus;
  const strike = text(f[F.strike]);
  return {
    ordnungsdienst1: gesetzt(f[F.ordnungsdienst1]),
    ordnungsdienst2: gesetzt(f[F.ordnungsdienst2]),
    strike: (STRIKES as readonly string[]).includes(strike ?? '') ? (strike as (typeof STRIKES)[number]) : null,
  };
}

export function selectStatus(): string {
  const { studentEmail, ...rest } = FELDER.schuelerstatus;
  return Object.values(rest).join(',');
}

/** Felder, die überhaupt aus SharePoint gelesen werden (Datensparsamkeit: kein Coach, keine Personenspalte). */
export function selectCheckIns(): string {
  const { student, studentEmail, ...rest } = FELDER.checkIns;
  return [...Object.values(rest), ...AUSSAGE_SPALTEN].join(',');
}

export function selectLernprofis(): string {
  const { name, ...rest } = FELDER.lernprofis;
  return Object.values(rest).join(',');
}

/** OData-String sicher maskieren (verhindert Filter-Injection über E-Mail-Adressen mit '). */
export function odataString(s: string): string {
  return `'${s.replace(/'/g, "''")}'`;
}
