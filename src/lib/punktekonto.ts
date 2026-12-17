/**
 * Punktekonto: Rechenregeln der Schüler-App.
 * Dieselben Regeln wie in HeLP Desk (siehe PUNKTEKONTO-EINRICHTUNG.md, „Auswerteregeln“).
 * Keine Abhängigkeiten, damit die Tests ohne Expo laufen.
 */

export type Kategorie = 'starter' | 'wildcard' | 'idee';
export type Skala = 'mss' | 'note' | 'punkte';
export type EintragStatus = 'eingereicht' | 'bestaetigt' | 'abgelehnt';

export interface Challenge {
  id: string;
  kategorie: Kategorie;
  name: string;
  icon: string;
  /** feste Punktzahl; null = legt die Lehrkraft fest (höchstens ideeMaxEp) */
  ep: number | null;
  /** höchstens so oft im Zeitraum (ohne abgelehnte); null = unbegrenzt */
  max: number | null;
  absprache: boolean;
  beschreibung: string;
  lernaufgabeId: string | null;
}

export interface Notenstufe { min: number; max: number; note: number }

export interface Konfiguration {
  /** Fach aus dem HeLP-Plan, z. B. „Mathe“; leer bei älteren Konten */
  fach: string;
  thema: string;
  skala: Skala;
  wochenlimit: number | null;
  anwesenheitPflicht: boolean;
  /** Mindestanwesenheit in Prozent (0 = aus); ältere Konten ohne Angabe: 50 */
  mindestAnwesenheit: number;
  ideeMaxEp: number;
  rhythmus: { wochentag: number; beginn: string; ende: string }[];
  ausfall: { datum: string; grund: string }[];
  challenges: Challenge[];
  notentabelle: Notenstufe[];
}

/** Eintrag aus „HeLP Punktekonten“ */
export interface Konto {
  id: string;
  titel: string;
  kursName: string;
  beginn: string;
  ende: string;
  status: 'aktiv' | 'abgeschlossen';
  k: Konfiguration;
}

/** Eintrag aus „HeLP Punktekonto-Teilnahme“; null, wenn (noch) nicht lesbar */
export interface Teilnahme {
  id: string;
  kontoId: string;
  /** JJJJ-MM-TT → anwesend (true) / entschuldigt gefehlt (false) / unentschuldigt gefehlt ('u') */
  anw: Record<string, Anwesenheit>;
}

/**
 * true = anwesend, false = entschuldigt gefehlt (so standen alle Fehltage vor Einführung von 'u' – sie bleiben entschuldigt),
 * 'u' = unentschuldigt gefehlt: zählt für die Notentabelle wie ein Anwesenheitstag, also ohne Absenkung.
 */
export type Anwesenheit = boolean | 'u';

/** Eintrag aus „HeLP Punkte“ */
export interface Eintrag {
  id: string;
  kontoId: string;
  mail: string;
  titel: string;
  challengeId: string;
  ep: number | null;
  datum: string;
  notiz: string;
  status: EintragStatus;
  grund: string;
  /** Zeitpunkt der Einreichung (ms) */
  t: number;
  /** E-Mail und Id aus „Erstellt von“ */
  von: string;
  vonId: string;
  /** Id aus „Geändert von“ */
  geaendertId: string;
}

export const KATEGORIEN: Record<Kategorie, { name: string; info: string; farbe: string; zart: string }> = {
  starter: { name: 'Starter', info: 'Gibt es in fast jeder Stunde', farbe: '#1FA83A', zart: '#E6F6E9' },
  wildcard: { name: 'Wildcards', info: 'Größere Beiträge, oft nach Absprache', farbe: '#0078FF', zart: '#E3F0FF' },
  idee: { name: 'Eigene Idee', info: 'Die Punkte legt deine Lehrkraft fest', farbe: '#FE0176', zart: '#FFE3EF' },
};

const ISO = /^\d{4}-\d\d-\d\d$/;

// ---------- Datum ----------

export const isoVon = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const tagVon = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** 1 = Montag … 7 = Sonntag */
export const wochentagVon = (iso: string) => ((tagVon(iso).getDay() + 6) % 7) + 1;

/** ISO-Kalenderwoche als Schlüssel, z. B. „2026-W50“ (wie in HeLP Desk) */
export function wocheVon(iso: string): string {
  const d = tagVon(iso);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const j = new Date(d.getFullYear(), 0, 4);
  return `${d.getFullYear()}-W${1 + Math.round(((d.getTime() - j.getTime()) / 864e5 - 3 + ((j.getDay() + 6) % 7)) / 7)}`;
}

export function kurzDatum(iso: string, mitTag = true): string {
  if (!ISO.test(iso)) return '–';
  return tagVon(iso).toLocaleDateString('de-DE', { ...(mitTag ? { weekday: 'short' as const } : {}), day: '2-digit', month: '2-digit' });
}

// ---------- Konfiguration lesen ----------

const zahl = (v: unknown, d: number | null): number | null =>
  v === null ? null : v === '' || v === undefined || !Number.isFinite(Number(v)) ? d : Math.max(0, Math.round(Number(v)));

/** Liest die Konfiguration robust (Format help-punktekonto/1); Unbekanntes wird ignoriert. */
export function leseKonfiguration(roh: unknown): Konfiguration {
  const r = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? v : []) as Record<string, unknown>[];
  const skala = r.skala === 'note' || r.skala === 'punkte' ? r.skala : 'mss';
  return {
    fach: String(r.fach ?? '').trim(),
    thema: String(r.thema ?? ''),
    skala,
    wochenlimit: zahl(r.wochenlimit, null),
    anwesenheitPflicht: r.anwesenheitPflicht !== false,
    mindestAnwesenheit: Math.min(100, zahl(r.mindestAnwesenheit, 50) ?? 50),
    ideeMaxEp: zahl(r.ideeMaxEp, 10) ?? 10,
    rhythmus: liste(r.rhythmus)
      .filter((x) => Number(x.wochentag) >= 1 && Number(x.wochentag) <= 7)
      .map((x) => ({ wochentag: Number(x.wochentag), beginn: String(x.beginn ?? ''), ende: String(x.ende ?? '') })),
    ausfall: liste(r.ausfall).filter((x) => ISO.test(String(x.datum ?? ''))).map((x) => ({ datum: String(x.datum), grund: String(x.grund ?? '') })),
    challenges: liste(r.challenges)
      .filter((c) => c.id && c.name)
      .map((c) => ({
        id: String(c.id),
        kategorie: c.kategorie === 'wildcard' || c.kategorie === 'idee' ? c.kategorie : 'starter',
        name: String(c.name),
        icon: String(c.icon ?? '⭐'),
        ep: c.ep == null || c.ep === '' ? null : zahl(c.ep, 0),
        max: c.max == null || c.max === '' ? null : zahl(c.max, 1),
        absprache: Boolean(c.absprache),
        beschreibung: String(c.beschreibung ?? ''),
        lernaufgabeId: c.lernaufgabeId ? String(c.lernaufgabeId) : null,
      })),
    notentabelle: liste(r.notentabelle)
      .map((g) => ({ min: zahl(g.min, 0) ?? 0, max: zahl(g.max, 0) ?? 0, note: zahl(g.note, 0) ?? 0 }))
      .sort((a, b) => b.min - a.min),
  };
}

// ---------- Termine ----------

/** Unterrichtstermine des Kontos von Beginn bis `bis` (einschließlich), ohne Ferien und freie Tage. */
export function termine(konto: Konto, bis = konto.ende): string[] {
  const out: string[] = [];
  const wt = new Set(konto.k.rhythmus.map((r) => r.wochentag));
  const aus = new Set(konto.k.ausfall.map((a) => a.datum));
  const ende = bis < konto.ende ? bis : konto.ende;
  if (!ISO.test(konto.beginn) || !ISO.test(ende) || !wt.size) return out;
  for (let d = tagVon(konto.beginn), n = 0; isoVon(d) <= ende && n < 800; d.setDate(d.getDate() + 1), n++) {
    const iso = isoVon(d);
    if (wt.has(wochentagVon(iso)) && !aus.has(iso)) out.push(iso);
  }
  return out;
}

// ---------- Auswertung ----------

/** Eingereicht unter fremder Adresse („Erstellt von“ ≠ StudentEmail) */
export const istFremd = (e: Eintrag) => Boolean(e.von && e.mail && e.von !== e.mail);

/** Zählt nur, wenn bestätigt und zuletzt von jemand anderem geändert als der einreichenden Person. */
export const zaehlt = (e: Eintrag) =>
  e.status === 'bestaetigt' && Boolean(e.geaendertId) && e.geaendertId !== e.vonId && !istFremd(e);

/** Notentabelle bei Fehlzeiten anteilig senken; nur das max der obersten Zeile bleibt. */
export function angepassteTabelle(tab: Notenstufe[], quote: number): Notenstufe[] {
  if (quote >= 1 || !tab.length) return tab;
  const oben = Math.max(...tab.map((g) => g.max));
  return tab.map((g) => ({ ...g, min: Math.round(g.min * quote), max: g.max === oben ? g.max : Math.round(g.max * quote) }));
}

export function noteFuer(summe: number, tab: Notenstufe[]): number | null {
  const t = [...tab].sort((a, b) => b.min - a.min);
  return (t.find((g) => summe >= g.min && summe <= g.max) ?? (summe < 0 ? t[t.length - 1] : t[0]))?.note ?? null;
}

export interface Stand {
  summe: number;
  note: number | null;
  /** nächste Stufe über dem aktuellen Stand (null = schon ganz oben oder keine Note) */
  naechste: Notenstufe | null;
  /** Punkte, die bis zur nächsten Stufe fehlen */
  fehlen: number | null;
  anwesend: number;
  /** Fehltage mit Entschuldigung – nur sie senken die Notentabelle */
  entschuldigt: number;
  unentschuldigt: number;
  erfasst: number;
  /** (erfasste Tage − entschuldigte Fehltage) / erfasste Tage */
  quote: number;
  /** Faktor, mit dem die Notentabelle gesenkt wird: quote, aber nicht unter der Mindestanwesenheit */
  tabQuote: number;
  /** Mindestanwesenheit als Anteil 0–1 */
  mindest: number;
  /** false: entschuldigt so oft gefehlt, dass die Mindestanwesenheit unterschritten ist – keine Note */
  bewertbar: boolean;
  tabelle: Notenstufe[];
  offen: number;
  abgelehnt: number;
}

export function stand(konto: Konto, eintraege: Eintrag[], teil: Teilnahme | null): Stand {
  const eig = eintraege.filter((e) => e.kontoId === konto.id);
  const summe = eig.filter(zaehlt).reduce((s, e) => s + (e.ep ?? 0), 0);
  const tage = teil ? Object.keys(teil.anw) : [];
  const anwesend = tage.filter((d) => teil?.anw[d] === true).length;
  const entschuldigt = tage.filter((d) => teil?.anw[d] === false).length;
  const unentschuldigt = tage.filter((d) => teil?.anw[d] === 'u').length;
  // Nur entschuldigte Fehltage gleichen aus; unentschuldigte zählen wie da gewesen.
  const quote = tage.length ? (tage.length - entschuldigt) / tage.length : 1;
  // Mindestanwesenheit: Die Tabelle sinkt höchstens bis dahin; darunter gibt es keine Note
  const mindest = Math.min(100, Math.max(0, konto.k.mindestAnwesenheit ?? 50)) / 100;
  const bewertbar = quote > 0 && quote >= mindest;
  const tabQuote = Math.min(1, Math.max(quote, mindest));
  const tabelle = angepassteTabelle(konto.k.notentabelle, tabQuote).slice().sort((a, b) => a.min - b.min);
  const mitNote = konto.k.skala !== 'punkte' && tabelle.length > 0 && bewertbar;
  const note = mitNote ? noteFuer(summe, tabelle) : null;
  const naechste = mitNote ? tabelle.find((g) => g.min > summe) ?? null : null;
  return {
    summe,
    note,
    naechste,
    fehlen: naechste ? naechste.min - summe : null,
    anwesend,
    entschuldigt,
    unentschuldigt,
    erfasst: tage.length,
    quote,
    tabQuote,
    mindest,
    bewertbar,
    tabelle,
    offen: eig.filter((e) => e.status === 'eingereicht').length,
    abgelehnt: eig.filter((e) => e.status === 'abgelehnt').length,
  };
}

export const noteText = (note: number | null, skala: Skala) =>
  note == null ? '–' : skala === 'mss' ? `${note} NP` : skala === 'note' ? `Note ${note}` : String(note);

/** 0 (schlecht) … 1 (sehr gut), für die Farbe der Note */
export const noteAnteil = (note: number, skala: Skala) => (skala === 'note' ? (6 - note) / 5 : note / 15);

// ---------- Einreichen ----------

export interface Einreichung {
  challengeId: string;
  datum: string;
  /** nur bei Challenges ohne feste Punktzahl: Vorschlag */
  ep: number | null;
  notiz: string;
}

export interface Pruefung {
  /** Gründe, warum nicht eingereicht werden kann */
  fehler: string[];
  /** Nicht blockierend, nur zur Info */
  hinweise: string[];
}

/** Wie oft die Challenge schon eingereicht wurde (ohne abgelehnte) */
export const anzahlChallenge = (eintraege: Eintrag[], kontoId: string, challengeId: string) =>
  eintraege.filter((e) => e.kontoId === kontoId && e.challengeId === challengeId && e.status !== 'abgelehnt').length;

/** Einreichungen in der Woche des Datums (ohne abgelehnte) */
export const anzahlWoche = (eintraege: Eintrag[], kontoId: string, datum: string) =>
  eintraege.filter((e) => e.kontoId === kontoId && e.status !== 'abgelehnt' && ISO.test(e.datum) && wocheVon(e.datum) === wocheVon(datum)).length;

/**
 * Prüft eine Einreichung, bevor sie verschickt wird. Was SharePoint nicht erzwingen kann
 * (Limits, Anwesenheit), prüft die App; HeLP Desk weist die Lehrkraft zusätzlich darauf hin.
 */
export function pruefeEinreichung(konto: Konto, eintraege: Eintrag[], teil: Teilnahme | null, e: Einreichung, heute: string): Pruefung {
  const fehler: string[] = [];
  const hinweise: string[] = [];
  const c = konto.k.challenges.find((x) => x.id === e.challengeId);
  if (konto.status !== 'aktiv') fehler.push('Das Punktekonto ist abgeschlossen.');
  if (!c) return { fehler: [...fehler, 'Diese Challenge gibt es nicht mehr.'], hinweise };
  if (!ISO.test(e.datum)) fehler.push('Wähle den Tag, an dem du die Challenge erledigt hast.');
  else {
    if (e.datum < konto.beginn || e.datum > konto.ende) fehler.push('Der Tag liegt außerhalb des Zeitraums.');
    if (e.datum > heute) fehler.push('Der Tag liegt in der Zukunft.');
    if (konto.k.anwesenheitPflicht) {
      if (teil) {
        if (teil.anw[e.datum] === false || teil.anw[e.datum] === 'u') fehler.push('An diesem Tag bist du als abwesend eingetragen.');
        else if (teil.anw[e.datum] !== true) hinweise.push('Für diesen Tag ist deine Anwesenheit noch nicht eingetragen. Deine Lehrkraft prüft das beim Bestätigen.');
      } else hinweise.push('Deine Anwesenheit kann die App noch nicht sehen. Deine Lehrkraft prüft sie beim Bestätigen.');
    }
    if (konto.k.wochenlimit != null && anzahlWoche(eintraege, konto.id, e.datum) >= konto.k.wochenlimit) {
      fehler.push(`In dieser Woche hast du schon ${konto.k.wochenlimit} Einreichung${konto.k.wochenlimit === 1 ? '' : 'en'}.`);
    }
  }
  if (c.max != null && anzahlChallenge(eintraege, konto.id, c.id) >= c.max) {
    fehler.push(`„${c.name}“ geht höchstens ${c.max}× im Zeitraum.`);
  }
  if (c.ep == null) {
    if (e.ep == null || e.ep < 1) fehler.push('Schlage vor, wie viele Punkte deine Idee wert ist.');
    else if (e.ep > konto.k.ideeMaxEp) fehler.push(`Höchstens ${konto.k.ideeMaxEp} Punkte.`);
  }
  if (c.absprache) hinweise.push('Nur nach Absprache mit deiner Lehrkraft.');
  if (eintraege.some((x) => x.kontoId === konto.id && x.challengeId === c.id && x.datum === e.datum && x.status !== 'abgelehnt')) {
    hinweise.push('Für diesen Tag hast du diese Challenge schon eingereicht.');
  }
  return { fehler, hinweise };
}

/** Tage, für die eingereicht werden kann: vergangene Termine, neueste zuerst (bei Anwesenheitspflicht ohne Fehltage). */
export function einreichTage(konto: Konto, teil: Teilnahme | null, heute: string, anzahl = 10): string[] {
  const t = termine(konto, heute).reverse();
  const ok = konto.k.anwesenheitPflicht && teil ? t.filter((d) => teil.anw[d] === true || teil.anw[d] === undefined) : t;
  return ok.slice(0, anzahl);
}

/** Restliche Termine ab heute (einschließlich) */
export const restTermine = (konto: Konto, heute: string) => termine(konto).filter((d) => d >= heute).length;
