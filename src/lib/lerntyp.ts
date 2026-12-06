import type { CheckIn, Kompetenz } from './types';

export function wertVon(ci: CheckIn, k: Kompetenz): number | null {
  switch (k) {
    case 'Fach':
      return ci.fach;
    case 'Methoden':
      return ci.methoden;
    case 'Sozial':
      return ci.sozial;
    case 'Personal':
      return ci.personal;
  }
}


/** 1:1 aus colTypen der Power App übernommen. */
export const TYPEN: { top1: Kompetenz; top2: Kompetenz; name: string; impuls: string }[] = [
  { top1: 'Fach', top2: 'Methoden', name: 'Kopfklarer Planer', impuls: 'nutze Zusammenarbeit gezielter' },
  { top1: 'Fach', top2: 'Sozial', name: 'Kopfklarer Mitnehmer', impuls: 'arbeite an deiner Selbststeuerung' },
  { top1: 'Fach', top2: 'Personal', name: 'Kopfklarer Macher', impuls: 'bring mehr Struktur in deine Vorgehensweise' },
  { top1: 'Methoden', top2: 'Fach', name: 'Strukturstarker Durchdringer', impuls: 'entwickle mehr Eigensteuerung' },
  { top1: 'Methoden', top2: 'Sozial', name: 'Strukturstarker Mitnehmer', impuls: 'schärfe deine fachliche Tiefe' },
  { top1: 'Methoden', top2: 'Personal', name: 'Strukturstarker Macher', impuls: 'reflektiere dein Vorgehen stärker' },
  { top1: 'Sozial', top2: 'Fach', name: 'Teamkluger Durchdringer', impuls: 'bring mehr Struktur in deine Arbeit' },
  { top1: 'Sozial', top2: 'Methoden', name: 'Teamkluger Planer', impuls: 'steuere deinen Lernprozess klarer' },
  { top1: 'Sozial', top2: 'Personal', name: 'Teamkluger Macher', impuls: 'vertiefe deine fachlichen Grundlagen' },
  { top1: 'Personal', top2: 'Fach', name: 'Selbststarter Durchdringer', impuls: 'arbeite an deiner fachlichen Tiefe' },
  { top1: 'Personal', top2: 'Methoden', name: 'Selbststarter Planer', impuls: 'nutze Zusammenarbeit aktiver' },
  { top1: 'Personal', top2: 'Sozial', name: 'Selbststarter Mitnehmer', impuls: 'entwickle deine Teamrolle bewusster' },
];

export interface LernTyp {
  name: string;
  impuls: string;
  top1: Kompetenz;
  top2: Kompetenz;
  /** true, wenn Platz 2 und 3 gleich stark sind – dann ist der Typ nicht eindeutig. */
  uneindeutig: boolean;
}

/**
 * Wie varLernTyp in der Power App: die zwei stärksten Kompetenzen des letzten CheckIns.
 * Reihenfolge bei Gleichstand wie in der Power App (stabile Sortierung in der Reihenfolge
 * Fach, Methoden, Sozial, Personal). Zusätzlich wird ein Gleichstand markiert.
 */
export function ermittleLernTyp(letzter: CheckIn | undefined): LernTyp | null {
  if (!letzter) return null;
  const reihenfolge: Kompetenz[] = ['Fach', 'Methoden', 'Sozial', 'Personal'];
  const werte = reihenfolge.map((k) => ({ k, w: wertVon(letzter, k) ?? 0 }));
  const sortiert = [...werte].sort((a, b) => b.w - a.w); // Array.sort ist stabil
  const [eins, zwei, drei] = sortiert;
  const treffer = TYPEN.find((t) => t.top1 === eins.k && t.top2 === zwei.k);
  if (!treffer) return null;
  return { ...treffer, uneindeutig: zwei.w === drei.w };
}

export function letzterCheckIn(checkIns: CheckIn[]): CheckIn | undefined {
  return checkIns.length ? checkIns[checkIns.length - 1] : undefined;
}

export function ersterCheckIn(checkIns: CheckIn[]): CheckIn | undefined {
  return checkIns[0];
}

/** Anzeige wie Round(x, 1) mit deutschem Komma. */
export function formatWert(x: number | null | undefined): string {
  if (x === null || x === undefined || Number.isNaN(x)) return '-/-';
  return (Math.round(x * 10) / 10).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function vorletzterCheckIn(checkIns: CheckIn[]): CheckIn | undefined {
  return checkIns.length > 1 ? checkIns[checkIns.length - 2] : undefined;
}

/** Veränderung zum vorherigen CheckIn (null, wenn kein Vergleich möglich). */
export function trend(aktuell: number | null | undefined, vorher: number | null | undefined): number | null {
  if (aktuell == null || vorher == null) return null;
  return Math.round((aktuell - vorher) * 10) / 10;
}
