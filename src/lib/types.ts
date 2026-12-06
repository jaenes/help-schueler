/** Die vier Kompetenzbereiche aus HeLP (gleiche Namen wie die SharePoint-Spalten). */
export type Kompetenz = 'Fach' | 'Methoden' | 'Sozial' | 'Personal';

export const KOMPETENZEN: Kompetenz[] = ['Fach', 'Methoden', 'Sozial', 'Personal'];

/** Kürzel der Einzelaussagen in der Liste (PK_1 … FK_4). */
export const BEREICH: Record<Kompetenz, 'FK' | 'MK' | 'SK' | 'PK'> = { Fach: 'FK', Methoden: 'MK', Sozial: 'SK', Personal: 'PK' };

export const AUSSAGE_KEYS = (['PK', 'MK', 'SK', 'FK'] as const).flatMap((b) => [1, 2, 3, 4].map((n) => `${b}_${n}`));

/** Einzelwerte 0–5 je Aussage, z. B. { PK_1: 3, MK_4: 1 }. */
export type Aussagen = Record<string, number | null>;

/** Ein CheckIn aus der Liste 'HeLP CheckIns' – nur die Felder, die die Schüler-App braucht. */
export interface CheckIn {
  id: string;
  checkInDate: string; // ISO-Datum
  sequence: number; // CheckInSequence
  fach: number | null;
  methoden: number | null;
  sozial: number | null;
  personal: number | null;
  helpLevel: number | null; // HeLP_Level
  goodLearning: string | null;
  keepDoing: string | null;
  challenges: string | null;
  changePlan: string | null;
  actionSteps: string | null;
  developmentGoal: string | null;
  begruendung: string | null; // AssessmentNote: Begründung der Einschätzung (optional)
  aussagen: Aussagen; // PK_1 … FK_4
}

export type StrikeStatus = 'Strike 1' | 'Strike 2' | 'Ausweis eingezogen' | 'Probezeit';

/** Eintrag aus 'HeLP Lernprofis'. */
export interface Lernprofil {
  ordnungsdienst1: boolean;
  ordnungsdienst2: boolean;
  strike: StrikeStatus | null;
}

/** Antwort des Backends auf GET /api/me – ausschließlich Daten der angemeldeten Person. */
export interface MeineDaten {
  displayName: string;
  profil: Lernprofil | null;
  checkIns: CheckIn[]; // aufsteigend nach checkInDate
}
