/**
 * Selbstorganisation: Datenmodell und reine Logik (ohne React, ohne Netzwerk – testbar mit node --test).
 *
 * Zwei Quellen:
 *  - Teams-Aufgaben (Assignments) kommen nur lesend aus Microsoft Graph.
 *  - Die persönliche Planung (Spalte, Eisenhower, eigene TODOs) liegt als JSON
 *    im OneDrive-App-Ordner des Schülers (Apps/HeLP App/selbstorganisation.json).
 */

export type Spalte = 'geplant' | 'inArbeit' | 'erledigt';

export const SPALTEN: { key: Spalte; titel: string; icon: 'calendar-blank-outline' | 'progress-clock' | 'check-circle-outline' }[] = [
  { key: 'geplant', titel: 'Geplant', icon: 'calendar-blank-outline' },
  { key: 'inArbeit', titel: 'In Arbeit', icon: 'progress-clock' },
  { key: 'erledigt', titel: 'Erledigt', icon: 'check-circle-outline' },
];

/** Abgabestatus in Teams (educationSubmission.status, vereinfacht). */
export type Abgabe = 'offen' | 'abgegeben' | 'zurueckgegeben' | 'befreit';

/** Eisenhower: A wichtig+dringend, B wichtig, C dringend, D weder noch. */
export type Quadrant = 'A' | 'B' | 'C' | 'D';

export const QUADRANTEN: Record<Quadrant, { titel: string; tipp: string; wichtig: boolean; dringend: boolean }> = {
  A: { titel: 'Sofort erledigen', tipp: 'Wichtig und dringend', wichtig: true, dringend: true },
  B: { titel: 'Fest einplanen', tipp: 'Wichtig, aber nicht dringend', wichtig: true, dringend: false },
  C: { titel: 'Kurz abarbeiten', tipp: 'Dringend, aber nicht wichtig', wichtig: false, dringend: true },
  D: { titel: 'Später oder weglassen', tipp: 'Weder wichtig noch dringend', wichtig: false, dringend: false },
};

export interface TeamsAufgabe {
  id: string; // Assignment-ID aus Graph
  titel: string;
  klasse: string | null; // Name des Klassenteams, falls lesbar
  faellig: string | null; // ISO-Zeitpunkt (dueDateTime, UTC)
  abgabe: Abgabe;
  webUrl: string | null;
  /** Ab hier nimmt Teams keine Abgabe mehr an (closeDateTime, oder Fälligkeit ohne verspätete Abgabe) */
  schliesst: string | null;
}

export interface EigeneAufgabe {
  id: string; // "e:<zufall>"
  titel: string;
  notiz: string;
  faellig: string | null; // YYYY-MM-DD
  erstellt: string; // ISO-Zeitpunkt
}

export interface PlanEintrag {
  spalte: Spalte;
  wichtig: boolean | null;
  dringend: boolean | null;
  /** Bewusste Entscheidung "Nicht mehr bearbeiten" (ISO-Zeitpunkt), sonst null */
  verworfen?: string | null;
}

/** Inhalt von selbstorganisation.json */
export interface Planung {
  version: 1;
  geaendert: string; // ISO-Zeitpunkt der letzten Änderung
  eintraege: Record<string, PlanEintrag>; // Schlüssel: "t:<assignmentId>" oder "e:<…>"
  eigene: EigeneAufgabe[];
}

/** Eine Karte im Board, im Kalender und in der Matrix. */
export interface Aufgabe {
  id: string;
  quelle: 'teams' | 'eigen';
  titel: string;
  klasse: string | null;
  notiz: string;
  faellig: string | null; // lokales Datum YYYY-MM-DD
  uhrzeit: string | null; // lokale Uhrzeit HH:MM (nur Teams)
  spalte: Spalte;
  /** true = Spalte ergibt sich aus Teams (abgegeben) und lässt sich nicht verschieben */
  spalteFest: boolean;
  wichtig: boolean | null;
  dringend: boolean | null;
  abgabe: Abgabe | null; // nur Teams
  webUrl: string | null;
  /**
   * aktiv           = im Board, in der Matrix und im Kalender
   * altUeberfaellig = länger als UEBERFAELLIG_TAGE überfällig -> eingeklappter Bereich
   * verworfen       = "Nicht mehr bearbeiten" gewählt -> eigener eingeklappter Bereich
   */
  bereich: 'aktiv' | 'altUeberfaellig' | 'verworfen';
  verworfenAm: string | null;
}

export const teamsId = (assignmentId: string) => `t:${assignmentId}`;

export function leerePlanung(jetzt = new Date()): Planung {
  return { version: 1, geaendert: jetzt.toISOString(), eintraege: {}, eigene: [] };
}

/** Prüft eine geladene Datei; Unbrauchbares wird verworfen statt die Seite abstürzen zu lassen. */
export function pruefePlanung(roh: unknown): Planung | null {
  if (!roh || typeof roh !== 'object') return null;
  const p = roh as Partial<Planung>;
  if (p.version !== 1 || typeof p.eintraege !== 'object' || !Array.isArray(p.eigene)) return null;
  const spalten: Spalte[] = ['geplant', 'inArbeit', 'erledigt'];
  const bool = (v: unknown) => (typeof v === 'boolean' ? v : null);
  const eintraege: Record<string, PlanEintrag> = {};
  for (const [k, v] of Object.entries(p.eintraege ?? {})) {
    if (!v || typeof v !== 'object') continue;
    const e = v as Partial<PlanEintrag>;
    eintraege[k] = {
      spalte: spalten.includes(e.spalte as Spalte) ? (e.spalte as Spalte) : 'geplant',
      wichtig: bool(e.wichtig),
      dringend: bool(e.dringend),
      verworfen: typeof e.verworfen === 'string' ? e.verworfen : null,
    };
  }
  const eigene = p.eigene
    .filter((e): e is EigeneAufgabe => Boolean(e && typeof e.id === 'string' && typeof e.titel === 'string'))
    .map((e) => ({
      id: e.id,
      titel: e.titel.slice(0, 200),
      notiz: typeof e.notiz === 'string' ? e.notiz.slice(0, 2000) : '',
      faellig: typeof e.faellig === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.faellig) ? e.faellig : null,
      erstellt: typeof e.erstellt === 'string' ? e.erstellt : new Date(0).toISOString(),
    }));
  return { version: 1, geaendert: typeof p.geaendert === 'string' ? p.geaendert : new Date(0).toISOString(), eintraege, eigene };
}

// ---------- Teams (Graph) ----------

interface GraphAssignment {
  id: string;
  displayName?: string | null;
  classId?: string | null;
  dueDateTime?: string | null;
  status?: string | null;
  webUrl?: string | null;
  closeDateTime?: string | null;
  allowLateSubmissions?: boolean | null;
  submissions?: { status?: string | null }[] | null;
}

export function mappeAbgabe(status: string | null | undefined): Abgabe {
  switch (status) {
    case 'submitted':
      return 'abgegeben';
    case 'returned':
      return 'zurueckgegeben';
    case 'excused':
      return 'befreit';
    default:
      return 'offen'; // working, reassigned, unbekannt
  }
}

export function mappeAssignment(a: GraphAssignment, klassen: Record<string, string>): TeamsAufgabe | null {
  // Schüler sehen nur zugewiesene Aufgaben; Entwürfe o. Ä. sicherheitshalber ausblenden
  if (a.status && a.status !== 'assigned' && a.status !== 'published') return null;
  return {
    id: a.id,
    titel: (a.displayName ?? '').trim() || 'Aufgabe ohne Titel',
    klasse: (a.classId && klassen[a.classId]) || null,
    faellig: a.dueDateTime ?? null,
    abgabe: mappeAbgabe(a.submissions?.[0]?.status),
    webUrl: a.webUrl ?? null,
    schliesst: a.closeDateTime ?? (a.allowLateSubmissions === false ? a.dueDateTime ?? null : null),
  };
}

// ---------- Datum ----------

const zwei = (n: number) => String(n).padStart(2, '0');

/** Lokales Datum als YYYY-MM-DD */
export function isoTag(d: Date): string {
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

export function ausIsoTag(tag: string): Date {
  const [j, m, t] = tag.split('-').map(Number);
  return new Date(j, m - 1, t);
}

export function plusTage(tag: string, n: number): string {
  const d = ausIsoTag(tag);
  d.setDate(d.getDate() + n);
  return isoTag(d);
}

/** Montag der Woche, in der der Tag liegt */
export function montagVon(tag: string): string {
  const d = ausIsoTag(tag);
  const wochentag = (d.getDay() + 6) % 7; // Mo = 0
  return plusTage(tag, -wochentag);
}

export function wochentage(montag: string): string[] {
  return [0, 1, 2, 3, 4, 5, 6].map((n) => plusTage(montag, n));
}

/** ISO-Kalenderwoche */
export function kalenderwoche(tag: string): number {
  const d = ausIsoTag(tag);
  const donnerstag = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const ersterDonnerstag = new Date(donnerstag.getFullYear(), 0, 4);
  return 1 + Math.round(((donnerstag.getTime() - ersterDonnerstag.getTime()) / 86400000 - 3 + ((ersterDonnerstag.getDay() + 6) % 7)) / 7);
}

export function tageBis(tag: string, heute: string): number {
  return Math.round((ausIsoTag(tag).getTime() - ausIsoTag(heute).getTime()) / 86400000);
}

const WOCHENTAG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WOCHENTAG_LANG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export function kurzDatum(tag: string): string {
  const d = ausIsoTag(tag);
  return `${WOCHENTAG[d.getDay()]} ${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.`;
}

export function langerWochentag(tag: string): string {
  return WOCHENTAG_LANG[ausIsoTag(tag).getDay()];
}

/** "heute", "morgen", "in 3 Tagen", "seit 2 Tagen überfällig" */
export function faelligText(tag: string, heute: string): string {
  const n = tageBis(tag, heute);
  if (n === 0) return 'heute fällig';
  if (n === 1) return 'morgen fällig';
  if (n === -1) return 'seit gestern überfällig';
  if (n < 0) return `seit ${-n} Tagen überfällig`;
  if (n < 7) return `fällig ${langerWochentag(tag)}`;
  return `fällig ${kurzDatum(tag)}`;
}

// ---------- Zusammenführen ----------

export function quadrant(a: { wichtig: boolean | null; dringend: boolean | null }): Quadrant | null {
  if (a.wichtig === null || a.dringend === null) return null;
  if (a.wichtig) return a.dringend ? 'A' : 'B';
  return a.dringend ? 'C' : 'D';
}

/** Abgegebene Teams-Aufgaben, deren Fälligkeit länger als so viele Tage zurückliegt, ausblenden */
export const ALTE_ABGABEN_TAGE = 14;
/** Offene Aufgaben, die länger als so viele Tage überfällig sind, wandern in den eingeklappten Bereich */
export const UEBERFAELLIG_TAGE = 14;

function bereichVon(spalte: Spalte, abgabe: Abgabe | null, faellig: string | null, heute: string, verworfen: string | null): Aufgabe['bereich'] {
  const offen = spalte !== 'erledigt' || abgabe === 'offen';
  if (!offen) return 'aktiv';
  if (verworfen) return 'verworfen';
  if (faellig && tageBis(faellig, heute) < -UEBERFAELLIG_TAGE) return 'altUeberfaellig';
  return 'aktiv';
}

export function zusammenfuehren(teams: TeamsAufgabe[], plan: Planung, jetzt = new Date()): Aufgabe[] {
  const heute = isoTag(jetzt);
  const ergebnis: Aufgabe[] = [];

  for (const t of teams) {
    const id = teamsId(t.id);
    const e = plan.eintraege[id];
    const due = t.faellig ? new Date(t.faellig) : null;
    const faellig = due ? isoTag(due) : null;
    const fertig = t.abgabe !== 'offen';
    if (fertig && faellig && tageBis(faellig, heute) < -ALTE_ABGABEN_TAGE) continue;
    // Abgabe in Teams geschlossen und nicht abgegeben: man kann nichts mehr tun -> ausblenden
    if (!fertig && t.schliesst && new Date(t.schliesst).getTime() < jetzt.getTime()) continue;
    const spalte: Spalte = fertig ? 'erledigt' : e?.spalte ?? 'geplant';
    const verworfen = fertig ? null : e?.verworfen ?? null;
    ergebnis.push({
      id,
      quelle: 'teams',
      titel: t.titel,
      klasse: t.klasse,
      notiz: '',
      faellig,
      // 23:59 ist in Teams die übliche "bis Ende des Tages"-Zeit – dann keine Uhrzeit anzeigen
      uhrzeit: due && !(due.getHours() === 23 && due.getMinutes() === 59) ? `${zwei(due.getHours())}:${zwei(due.getMinutes())}` : null,
      // Was in Teams abgegeben ist, ist erledigt – die Abgabe in Teams ist die Wahrheit
      spalte,
      spalteFest: fertig,
      wichtig: e?.wichtig ?? null,
      dringend: e?.dringend ?? null,
      abgabe: t.abgabe,
      webUrl: t.webUrl,
      bereich: bereichVon(spalte, t.abgabe, faellig, heute, verworfen),
      verworfenAm: verworfen,
    });
  }

  for (const t of plan.eigene) {
    const e = plan.eintraege[t.id];
    const spalte: Spalte = e?.spalte ?? 'geplant';
    const verworfen = spalte === 'erledigt' ? null : e?.verworfen ?? null;
    ergebnis.push({
      id: t.id,
      quelle: 'eigen',
      titel: t.titel,
      klasse: null,
      notiz: t.notiz,
      faellig: t.faellig,
      uhrzeit: null,
      spalte,
      spalteFest: false,
      wichtig: e?.wichtig ?? null,
      dringend: e?.dringend ?? null,
      abgabe: null,
      webUrl: null,
      bereich: bereichVon(spalte, null, t.faellig, heute, verworfen),
      verworfenAm: verworfen,
    });
  }
  return sortiere(ergebnis);
}

const RANG: Record<Quadrant | 'keiner', number> = { A: 0, B: 1, C: 2, keiner: 3, D: 4 };

/** Reihenfolge in einer Spalte: erst nach Eisenhower, dann nach Fälligkeit, dann Titel */
export function sortiere(liste: Aufgabe[]): Aufgabe[] {
  return [...liste].sort((x, y) => {
    const q = RANG[quadrant(x) ?? 'keiner'] - RANG[quadrant(y) ?? 'keiner'];
    if (q) return q;
    const fx = x.faellig ?? '9999-12-31';
    const fy = y.faellig ?? '9999-12-31';
    if (fx !== fy) return fx < fy ? -1 : 1;
    return x.titel.localeCompare(y.titel, 'de');
  });
}

/** Teams-Aufgabe in "Erledigt", aber noch nicht abgegeben: deutlich warnen */
export function nichtAbgegeben(a: Aufgabe): boolean {
  return a.quelle === 'teams' && a.spalte === 'erledigt' && a.abgabe === 'offen';
}

// ---------- Änderungen (immer neue Objekte, nie mutieren) ----------

export function setzeEintrag(plan: Planung, id: string, patch: Partial<PlanEintrag>, jetzt = new Date()): Planung {
  const alt: PlanEintrag = plan.eintraege[id] ?? { spalte: 'geplant', wichtig: null, dringend: null, verworfen: null };
  return { ...plan, geaendert: jetzt.toISOString(), eintraege: { ...plan.eintraege, [id]: { ...alt, ...patch } } };
}

export function neueId(): string {
  return `e:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function eigeneSpeichern(
  plan: Planung,
  aufgabe: Omit<EigeneAufgabe, 'erstellt'> & { erstellt?: string },
  jetzt = new Date(),
): Planung {
  const vorhanden = plan.eigene.some((e) => e.id === aufgabe.id);
  const neu: EigeneAufgabe = { ...aufgabe, titel: aufgabe.titel.trim().slice(0, 200), erstellt: aufgabe.erstellt ?? jetzt.toISOString() };
  return {
    ...plan,
    geaendert: jetzt.toISOString(),
    eigene: vorhanden ? plan.eigene.map((e) => (e.id === aufgabe.id ? { ...e, ...neu, erstellt: e.erstellt } : e)) : [...plan.eigene, neu],
  };
}

export function eigeneLoeschen(plan: Planung, id: string, jetzt = new Date()): Planung {
  const { [id]: _weg, ...rest } = plan.eintraege;
  return { ...plan, geaendert: jetzt.toISOString(), eintraege: rest, eigene: plan.eigene.filter((e) => e.id !== id) };
}

/** Planungseinträge zu Teams-Aufgaben entfernen, die es nicht mehr gibt (nur nach erfolgreichem Laden aufrufen). */
export function bereinigen(plan: Planung, vorhandeneTeamsIds: string[]): Planung {
  const ok = new Set(vorhandeneTeamsIds.map(teamsId));
  const eintraege = Object.fromEntries(Object.entries(plan.eintraege).filter(([k]) => !k.startsWith('t:') || ok.has(k)));
  if (Object.keys(eintraege).length === Object.keys(plan.eintraege).length) return plan;
  return { ...plan, eintraege };
}
