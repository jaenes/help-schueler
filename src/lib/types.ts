/** Die vier Kompetenzbereiche aus HeLP (gleiche Namen wie die SharePoint-Spalten). */
export type Kompetenz = 'Fach' | 'Methoden' | 'Sozial' | 'Personal';

export const KOMPETENZEN: Kompetenz[] = ['Fach', 'Methoden', 'Sozial', 'Personal'];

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
