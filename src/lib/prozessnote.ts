/**
 * Prozessnote: Datenmodell und Regeln der Schüler-App.
 * Gegenstück in HeLP Desk (Lehrkraft): Prozessnote im Plan einschalten, je Kurs starten, bewerten.
 * Keine Abhängigkeiten, damit die Tests ohne Expo laufen.
 *
 * Ablauf für Lernende:
 *  1. Zielvereinbarung (einmal, vor den Reflexionen)
 *  2. Reflexion je Lernaufgabe (Pflicht; Vertiefungen freiwillig)
 *  3. Abschlussreflexion, sobald alle Pflicht-Lernaufgaben reflektiert sind
 * Abgeschickt ist abgeschickt. Gibt die Lehrkraft einen Teil zurück, wird er neu geschrieben.
 */

export type Skala = 'mss' | 'note';
/** kons = Anmeldung zur Konsolidierung einer Lernaufgabe (vor der Reflexion, beliebig viele je Plan) */
export type Art = 'ziel' | 'la' | 'abschluss' | 'kons';
export type Sozialform = 'EA' | 'PA' | 'GA';
export type EintragStatus = 'abgegeben' | 'zurueckgegeben';

export interface PnLernaufgabe {
  id: string;
  /** „1“, „1.1“ … */
  nummer: string;
  /** Die Frage der Lernaufgabe */
  titel: string;
  /** 0 = Pflicht, 1/2 = Vertiefung (freiwillig) */
  stufe: number;
  /** Sozialform im Plan: Einzelarbeit, Partnerarbeit … oder frei */
  sozialform: string;
  /** Fälligkeit der Teams-Aufgabe (ms) oder null */
  faellig: number | null;
}

export interface Mitglied { name: string; mail: string }

/** Konfiguration im Format help-prozessnote/1 (schreibt HeLP Desk) */
export interface PnKonfiguration {
  fach: string;
  thema: string;
  skala: Skala;
  /** Kompetenzcodes des Plans, z. B. F3, M7 */
  kompetenzen: string[];
  /** wie viele davon die Lernenden wählen (3, bei weniger Codes alle) */
  anzahlPlan: number;
  lernaufgaben: PnLernaufgabe[];
  mitglieder: Mitglied[];
}

/** Eintrag aus „HeLP Prozessnoten“ */
export interface Prozessnote {
  id: string;
  titel: string;
  kursName: string;
  status: 'aktiv' | 'abgeschlossen';
  k: PnKonfiguration;
}

export interface Ziel {
  plan: { code: string; wie: string }[];
  zusatz: { code: string; wie: string }[];
  methoden: string[];
  methodenWarum: string;
  sozialformen: Sozialform[];
  sozialWarum: string;
}
export interface LaReflexion {
  antwort: string;
  methode: string;
  methodeSonstiges: string;
  methodeWarum: string;
  sozialform: Sozialform | '';
  mitWem: string[];
  sozialWarum: string;
}
/** Anmeldung zur Konsolidierung: womit und mit wem die Lernaufgabe vorgestellt wird */
export interface KonsAnmeldung {
  methode: string;
  methodeSonstiges: string;
  sozialform: Sozialform | '';
  mitWem: string[];
  /** Wunschtermin (JJJJ-MM-TT), optional */
  wann: string;
}
export type Zustimmung = 'ja' | 'teilweise' | 'nein';
export const ZUSTIMMUNG: Record<Zustimmung, string> = { ja: 'trifft zu', teilweise: 'trifft teilweise zu', nein: 'trifft nicht zu' };
export interface Abschluss {
  gelernt: string;
  gutFunktioniert: string;
  andersMachen: string;
  inhaltlich: string;
  /** „In Konsolidierungsphasen habe ich mitgearbeitet und mir Feedback eingeholt.“ */
  konsolidierung: Zustimmung | '';
  konsolidierungWie: string;
  /** „Mein Handlungsprodukt habe ich reflektiert und ggf. ergänzt oder verbessert.“ */
  handlungsprodukt: Zustimmung | '';
  handlungsproduktWie: string;
  /** Notenpunkte 0–15 oder Note 1–6, je nach Skala */
  selbstnote: number | null;
}
export type Inhalt = Ziel | LaReflexion | Abschluss | KonsAnmeldung;

/** Eintrag aus „HeLP Reflexionen“ (nur die eigenen) */
export interface Eintrag {
  id: string;
  pnId: string;
  art: Art;
  laId: string;
  inhalt: Record<string, unknown>;
  status: EintragStatus;
  rueck: string;
  /** Zeitpunkt (ms) */
  t: number;
}

// ---------- Konstanten ----------

export const SOZIALFORMEN: Record<Sozialform, { name: string; kurz: string }> = {
  EA: { name: 'Einzelarbeit', kurz: 'EA' },
  PA: { name: 'Partnerarbeit', kurz: 'PA' },
  GA: { name: 'Gruppenarbeit', kurz: 'GA' },
};

/** Handlungskompetenzraster: vier Bereiche mit je 16 Codes (Farben wie in HeLP Desk) */
export const KOMPETENZBEREICHE = [
  { k: 'F', name: 'Fach', farbe: '#2F6DB0', zart: '#E8F0FA' },
  { k: 'M', name: 'Methoden', farbe: '#4A9A44', zart: '#EAF4E8' },
  { k: 'P', name: 'Personal', farbe: '#C4961A', zart: '#FCF3E3' },
  { k: 'S', name: 'Sozial', farbe: '#C9594D', zart: '#FBE9E7' },
] as const;
export const istKompetenz = (c: string) => /^[FMPS](1[0-6]|[1-9])$/.test(c);
export const kompetenzBereich = (c: string) => KOMPETENZBEREICHE.find((b) => b.k === c[0]) ?? KOMPETENZBEREICHE[0];
export const alleKompetenzen = () => KOMPETENZBEREICHE.flatMap((b) => Array.from({ length: 16 }, (_, i) => `${b.k}${i + 1}`));

export const METHODE_PLAN = 'Methode im HeLP Plan vorgegeben';
export const METHODE_SONSTIGES = 'Sonstiges';

export interface Methode {
  name: string;
  /** Gruppe für die Auswahl */
  gruppe: 'plan' | 'grund' | 'produkt' | 'lernen' | 'organisation' | 'sonstiges';
  icon?: string;
  /** hat in der Methodenbox ein Bewertungsraster (nötig für die Konsolidierung) */
  raster?: boolean;
}
export const METHODEN_GRUPPEN: Record<Methode['gruppe'], string> = {
  plan: '',
  grund: 'Grundformen',
  produkt: 'Handlungsprodukte (Methodenbox)',
  lernen: 'Lernmethoden (Methodenbox)',
  organisation: 'Organisation (Methodenbox)',
  sonstiges: '',
};

/** Grundformen – stehen nicht in der Methodenbox */
export const METHODEN_GRUND: Methode[] = [
  { name: 'Stichpunkte / Fließtext', gruppe: 'grund', icon: '✏️' },
  { name: 'Strukturierte Übersicht (z. B. Tabelle, Vergleich, Schema)', gruppe: 'grund', icon: '📐' },
  { name: 'Mindmap', gruppe: 'grund', icon: '🧠' },
  { name: 'Skizze, kreative Gestaltung', gruppe: 'grund', icon: '🎨' },
  { name: 'Kreative Darstellung (z. B. Dialog, Fallbeispiel, Story)', gruppe: 'grund', icon: '🎭' },
  { name: 'Präsentation', gruppe: 'grund', icon: '📊' },
  { name: 'Erklärvideo', gruppe: 'grund', icon: '🎬' },
  { name: 'Podcast', gruppe: 'grund', icon: '🎙️' },
  { name: 'Kahoot', gruppe: 'grund', icon: '🎯' },
];

export type BoxMethode = { titel: string; kategorie: string; icon?: string; raster?: boolean };
/** Methoden der Methodenbox mit Bewertungsraster (Stand Dezember 2026) – nur für den Rückfall */
const MIT_RASTER = ['Podcast', 'Screencast', 'Wissenschaftliches Poster', 'Mindmap', 'Lernübersicht', 'Cornell-Methode', 'Lernplakat', 'Flyer', 'Wandzeitung', 'Präsentation', 'Elevator Pitch', 'TED Talk', 'Netflix-Methode', 'Science Slam', 'Lösungsweg präsentieren', 'Erklärvideo', 'KI-Ergebnisse verifizieren'];
/** Rückfall, wenn die Methodenbox nicht lesbar ist (Stand Dezember 2026) */
export const METHODENBOX_EINGEBAUT: BoxMethode[] = [
  ['Wissenschaftliches Poster', 'produkt', '🧪'], ['Lernplakat', 'produkt', '🖍️'], ['Flyer', 'produkt', '📄'], ['Wandzeitung', 'produkt', '📰'],
  ['Screencast', 'produkt', '🖥️'], ['Elevator Pitch', 'produkt', '🛗'], ['TED Talk', 'produkt', '🎤'], ['Netflix-Methode', 'produkt', '📺'], ['Science Slam', 'produkt', '🔬'],
  ['Lernübersicht', 'lernen', '🗺️'], ['Cornell-Methode', 'lernen', '📝'], ['Lernkarten', 'lernen', '🗂️'], ['5-Schritt-Lesemethode', 'lernen', '📖'],
  ['Internetrecherche', 'lernen', '🔎'], ['KI-Ergebnisse verifizieren', 'lernen', '🤖'], ['Kanban', 'organisation', '📋'], ['Scrum', 'organisation', '🔁'],
  ['Präsentation', 'produkt', '📊'], ['Erklärvideo', 'produkt', '🎬'], ['Podcast', 'produkt', '🎙️'], ['Mindmap', 'lernen', '🧠'], ['Lösungsweg präsentieren', 'produkt', '🧮'],
].map(([titel, kategorie, icon]) => ({ titel, kategorie, icon, raster: MIT_RASTER.includes(titel) }));

const norm = (s: string) => s.toLowerCase().replace(/[^a-zäöüß0-9]/g, '');

/** Auswahlliste: Plan-Methode, Grundformen, Methodenbox (ohne Doppelte), Sonstiges */
export function methodenListe(box: BoxMethode[]): Methode[] {
  const da = new Set(METHODEN_GRUND.map((m) => norm(m.name)));
  // Grundformen bekommen das Raster ihrer Entsprechung in der Methodenbox (z. B. „Podcast“)
  const gleich = (g: string, t: string) => norm(t) === norm(g) || (norm(g).length > 5 && norm(t).startsWith(norm(g)));
  const grund = METHODEN_GRUND.map((g) => ({ ...g, raster: box.some((m) => m.raster && gleich(g.name, String(m.titel || ''))) }));
  // „Erklärvideo“ in der Box heißt dort z. B. „Erklärvideo“ – Präfix-Vergleich fängt Varianten wie „Präsentation (PowerPoint)“
  const doppelt = (t: string) => da.has(norm(t)) || [...da].some((d) => d.length > 5 && norm(t).startsWith(d));
  const ausBox: Methode[] = [];
  for (const m of box) {
    const t = String(m.titel || '').trim();
    if (!t || doppelt(t)) continue;
    const gruppe = (['produkt', 'lernen', 'organisation'].includes(m.kategorie) ? m.kategorie : 'produkt') as Methode['gruppe'];
    da.add(norm(t));
    ausBox.push({ name: t, gruppe, icon: m.icon, raster: !!m.raster });
  }
  return [{ name: METHODE_PLAN, gruppe: 'plan', icon: '📋' }, ...grund, ...ausBox, { name: METHODE_SONSTIGES, gruppe: 'sonstiges', icon: '➕' }];
}

// ---------- Konfiguration lesen ----------

const text = (v: unknown) => (v == null ? '' : String(v));
const liste = (v: unknown) => (Array.isArray(v) ? v : []);

export function leseKonfiguration(roh: unknown): PnKonfiguration {
  const r = (roh && typeof roh === 'object' ? roh : {}) as Record<string, unknown>;
  const kompetenzen = liste(r.kompetenzen).map(text).filter(istKompetenz);
  const anzahl = Number(r.anzahlPlan);
  return {
    fach: text(r.fach),
    thema: text(r.thema),
    skala: r.skala === 'note' ? 'note' : 'mss',
    kompetenzen,
    anzahlPlan: Math.max(0, Math.min(kompetenzen.length, Number.isFinite(anzahl) && anzahl > 0 ? Math.round(anzahl) : 3)),
    lernaufgaben: liste(r.lernaufgaben)
      .map((x) => x as Record<string, unknown>)
      .filter((x) => x && x.id)
      .map((x) => ({
        id: text(x.id),
        nummer: text(x.nummer),
        titel: text(x.titel),
        stufe: Number(x.stufe) > 0 ? Number(x.stufe) : 0,
        sozialform: text(x.sozialform) || 'frei',
        faellig: Number.isFinite(Number(x.faellig)) && x.faellig != null ? Number(x.faellig) : null,
      })),
    mitglieder: liste(r.mitglieder)
      .map((x) => x as Record<string, unknown>)
      .filter((x) => x && x.mail)
      .map((x) => ({ name: text(x.name) || text(x.mail), mail: text(x.mail).trim().toLowerCase() })),
  };
}

// ---------- Stand ----------

/** Jüngster Eintrag eines Teils, der nicht zurückgegeben ist */
/** Teile, die zu einer Lernaufgabe gehören */
export const mitLa = (art: Art) => art === 'la' || art === 'kons';
export function aktuell(eintraege: Eintrag[], art: Art, laId = ''): Eintrag | null {
  return [...eintraege].filter((e) => e.art === art && (!mitLa(art) || e.laId === laId) && e.status !== 'zurueckgegeben').sort((a, b) => a.t - b.t).at(-1) ?? null;
}
/** Zurückgegebener Eintrag, der noch nicht neu geschrieben wurde (sonst null) */
export function offeneRueckgabe(eintraege: Eintrag[], art: Art, laId = ''): Eintrag | null {
  const teil = [...eintraege].filter((e) => e.art === art && (!mitLa(art) || e.laId === laId)).sort((a, b) => a.t - b.t);
  const letzter = teil.at(-1);
  return letzter && letzter.status === 'zurueckgegeben' ? letzter : null;
}

export type TeilStatus = 'gesperrt' | 'offen' | 'zurueckgegeben' | 'abgegeben';

export interface PnStand {
  ziel: TeilStatus;
  la: Record<string, TeilStatus>;
  /** Lernaufgaben mit Anmeldung zur Konsolidierung (zählt nicht als Schritt) */
  kons: Record<string, boolean>;
  abschluss: TeilStatus;
  pflicht: number;
  reflektiert: number;
  vertiefungen: number;
  /** erledigte Schritte und alle Schritte (Ziel + Pflicht-LAs + Abschluss) */
  erledigt: number;
  gesamt: number;
  /** Was als Nächstes zu tun ist */
  naechstes: { art: Art; laId?: string; text: string } | null;
}

export function stand(pn: Prozessnote, eintraege: Eintrag[], jetzt = Date.now()): PnStand {
  const eig = eintraege.filter((e) => e.pnId === pn.id);
  const teil = (art: Art, laId = ''): TeilStatus => (aktuell(eig, art, laId) ? 'abgegeben' : offeneRueckgabe(eig, art, laId) ? 'zurueckgegeben' : 'offen');
  const ziel = teil('ziel');
  const las = pn.k.lernaufgaben, pflicht = las.filter((l) => !l.stufe);
  const la: Record<string, TeilStatus> = {};
  for (const l of las) la[l.id] = ziel === 'abgegeben' ? teil('la', l.id) : 'gesperrt';
  const kons: Record<string, boolean> = {};
  for (const l of las) if (aktuell(eig, 'kons', l.id)) kons[l.id] = true;
  const reflektiert = pflicht.filter((l) => la[l.id] === 'abgegeben').length;
  const vertiefungen = las.filter((l) => l.stufe && la[l.id] === 'abgegeben').length;
  const abschlussFrei = ziel === 'abgegeben' && reflektiert === pflicht.length;
  const abschluss = abschlussFrei ? teil('abschluss') : 'gesperrt';
  const erledigt = (ziel === 'abgegeben' ? 1 : 0) + reflektiert + (abschluss === 'abgegeben' ? 1 : 0);

  let naechstes: PnStand['naechstes'] = null;
  if (pn.status === 'aktiv') {
    const zurueck = [ziel === 'zurueckgegeben' && { art: 'ziel' as Art, text: 'Zielvereinbarung überarbeiten' },
      ...las.filter((l) => la[l.id] === 'zurueckgegeben').map((l) => ({ art: 'la' as Art, laId: l.id, text: `Reflexion zu LA ${l.nummer} überarbeiten` })),
      abschluss === 'zurueckgegeben' && { art: 'abschluss' as Art, text: 'Abschlussreflexion überarbeiten' }].filter(Boolean) as NonNullable<PnStand['naechstes']>[];
    if (zurueck.length) naechstes = zurueck[0];
    else if (ziel !== 'abgegeben') naechstes = { art: 'ziel', text: 'Zielvereinbarung ausfüllen' };
    else {
      // Pflicht-Lernaufgabe, deren Fälligkeit am nächsten liegt (schon fällige zuerst)
      const offen = pflicht.filter((l) => la[l.id] !== 'abgegeben').sort((a, b) => (a.faellig ?? Infinity) - (b.faellig ?? Infinity));
      if (offen.length) naechstes = { art: 'la', laId: offen[0].id, text: `LA ${offen[0].nummer} reflektieren${offen[0].faellig && offen[0].faellig < jetzt ? '' : ', sobald du sie bearbeitet hast'}` };
      else if (abschluss !== 'abgegeben') naechstes = { art: 'abschluss', text: 'Abschlussreflexion schreiben' };
    }
  }
  return { ziel, la, kons, abschluss, pflicht: pflicht.length, reflektiert, vertiefungen, erledigt, gesamt: pflicht.length + 2, naechstes };
}

// ---------- Prüfen vor dem Abschicken ----------

export const woerter = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
/** Sätze grob zählen (Punkt, Ausrufe-, Fragezeichen am Ende eines Wortes) */
export const saetze = (s: string) => (s.trim() ? s.trim().split(/[.!?]+(?:\s+|$)/).filter((x) => x.trim()).length : 0);
const MIN_WOERTER = 3;
const kurz = (s: string) => woerter(s) < MIN_WOERTER;

export const leeresZiel = (): Ziel => ({ plan: [], zusatz: [], methoden: [], methodenWarum: '', sozialformen: [], sozialWarum: '' });
export const leereReflexion = (): LaReflexion => ({ antwort: '', methode: '', methodeSonstiges: '', methodeWarum: '', sozialform: '', mitWem: [], sozialWarum: '' });
export const leererAbschluss = (): Abschluss => ({
  gelernt: '', gutFunktioniert: '', andersMachen: '', inhaltlich: '',
  konsolidierung: '', konsolidierungWie: '', handlungsprodukt: '', handlungsproduktWie: '', selbstnote: null,
});

export function pruefeZiel(z: Ziel, k: PnKonfiguration): string[] {
  const f: string[] = [];
  if (z.plan.length !== k.anzahlPlan) f.push(`Wähle genau ${k.anzahlPlan} Kompetenz${k.anzahlPlan === 1 ? '' : 'en'} aus dem Plan.`);
  else if (z.plan.some((p) => kurz(p.wie))) f.push('Beschreibe bei jeder Kompetenz aus dem Plan, wie du sie vertiefen willst.');
  if (z.zusatz.length < 1 || z.zusatz.length > 2) f.push('Wähle 1 oder 2 zusätzliche Kompetenzen aus dem Raster.');
  else if (z.zusatz.some((p) => kurz(p.wie))) f.push('Beschreibe bei jeder zusätzlichen Kompetenz, wie du sie vertiefen willst.');
  if (z.zusatz.some((p) => k.kompetenzen.includes(p.code))) f.push('Die zusätzlichen Kompetenzen sollen nicht schon im Plan stehen.');
  if (!z.methoden.length) f.push('Nimm dir mindestens eine Methode vor.');
  else if (kurz(z.methodenWarum)) f.push('Begründe, warum du diese Methoden wählst.');
  if (!z.sozialformen.length) f.push('Wähle mindestens eine Sozialform.');
  else if (kurz(z.sozialWarum)) f.push('Begründe, warum du diese Sozialformen wählst.');
  return f;
}

export function pruefeReflexion(r: LaReflexion): string[] {
  const f: string[] = [];
  if (kurz(r.antwort)) f.push('Beantworte die Frage der Lernaufgabe in 1 bis 3 Sätzen.');
  if (!r.methode) f.push('Wähle die Methode, die du genutzt hast.');
  else if (r.methode === METHODE_SONSTIGES && !r.methodeSonstiges.trim()) f.push('Schreib bei „Sonstiges“ dazu, welche Methode es war.');
  // Ist die Methode im Plan vorgegeben, gibt es nichts zu begründen
  if (r.methode && r.methode !== METHODE_PLAN && kurz(r.methodeWarum)) f.push('Begründe kurz, warum du dich für diese Methode entschieden hast.');
  if (!r.sozialform) f.push('Wähle die Sozialform.');
  else {
    if (r.sozialform === 'PA' && r.mitWem.length !== 1) f.push('Wähle, mit wem du in Partnerarbeit gearbeitet hast.');
    if (r.sozialform === 'GA' && r.mitWem.length < 2) f.push('Wähle, mit wem du in der Gruppe gearbeitet hast (mindestens zwei).');
    if (kurz(r.sozialWarum)) f.push('Begründe kurz, warum du diese Sozialform gewählt hast.');
  }
  return f;
}
/** Anmeldung zur Konsolidierung: Methode und Sozialform, bei PA/GA das Team – keine Antwort, keine Begründung */
/** Für die Konsolidierung braucht die Methode ein Bewertungsraster; die Methode aus dem Plan legt die Lehrkraft selbst fest */
export const hatRaster = (methoden: Methode[], name: string) => name === METHODE_PLAN || !!methoden.find((m) => m.name === name)?.raster;
export const OHNE_RASTER = 'Für diese Methode gibt es in der Methodenbox kein Bewertungsraster. Sprich deine Lehrkraft an, wenn du so vorstellen möchtest – oder wähle eine Methode mit Raster.';
export function pruefeAnmeldung(r: Pick<LaReflexion, 'methode' | 'methodeSonstiges' | 'sozialform' | 'mitWem'>, wann = '', heute = '', methoden?: Methode[]): string[] {
  const f: string[] = [];
  if (wann && heute && wann < heute) f.push('Der Wunschtermin liegt in der Vergangenheit – wähle einen anderen Tag oder „ohne Datum“.');
  if (!r.methode) f.push('Wähle die Methode, mit der du deine Lernaufgabe vorstellst.');
  else if (r.methode === METHODE_SONSTIGES && !r.methodeSonstiges.trim()) f.push('Schreib bei „Sonstiges“ dazu, welche Methode es ist.');
  else if (methoden && !hatRaster(methoden, r.methode)) f.push(OHNE_RASTER);
  if (!r.sozialform) f.push('Wähle die Sozialform.');
  else if (r.sozialform === 'PA' && r.mitWem.length !== 1) f.push('Wähle, mit wem du die Partnerarbeit vorstellst.');
  else if (r.sozialform === 'GA' && r.mitWem.length < 2) f.push('Wähle alle aus deiner Gruppe (mindestens zwei).');
  return f;
}
export const alsAnmeldung = (r: Pick<LaReflexion, 'methode' | 'methodeSonstiges' | 'sozialform' | 'mitWem'>, wann = ''): KonsAnmeldung =>
  ({ methode: r.methode, methodeSonstiges: r.methode === METHODE_SONSTIGES ? r.methodeSonstiges : '', sozialform: r.sozialform, mitWem: r.sozialform === 'EA' ? [] : r.mitWem, wann });
/** Abgeschickte Anmeldung robust lesen */
export const leseAnmeldung = (i: Record<string, unknown>): KonsAnmeldung => ({
  methode: text(i.methode), methodeSonstiges: text(i.methodeSonstiges), sozialform: sf(i.sozialform), mitWem: tl(i.mitWem),
  wann: /^\d{4}-\d{2}-\d{2}$/.test(text(i.wann)) ? text(i.wann) : '',
});

/** Kein Fehler, nur ein Hinweis */
export const antwortZuLang = (r: LaReflexion) => saetze(r.antwort) > 3;

export function pruefeAbschluss(a: Abschluss, skala: Skala): string[] {
  const f: string[] = [];
  if (kurz(a.gelernt)) f.push('Beschreibe konkret, was du dazugelernt hast.');
  if (kurz(a.gutFunktioniert)) f.push('Schreib, was in deinem Lernprozess gut funktioniert hat – und warum.');
  if (kurz(a.andersMachen)) f.push('Formuliere eine konkrete Konsequenz für den nächsten HeLP-Plan.');
  if (kurz(a.inhaltlich)) f.push('Schreib, was du inhaltlich gelernt hast und was dich überrascht hat.');
  if (!a.konsolidierung) f.push('Schätze ein, wie du in den Konsolidierungsphasen mitgearbeitet hast.');
  else if (kurz(a.konsolidierungWie)) f.push('Beschreibe kurz ein Beispiel aus einer Konsolidierung – oder warum es nicht geklappt hat.');
  if (!a.handlungsprodukt) f.push('Schätze ein, ob du dein Handlungsprodukt reflektiert und verbessert hast.');
  else if (kurz(a.handlungsproduktWie)) f.push('Beschreibe kurz, was du an deinem Handlungsprodukt ergänzt oder verbessert hast – oder warum nicht.');
  const ok = a.selbstnote != null && (skala === 'note' ? a.selbstnote >= 1 && a.selbstnote <= 6 : a.selbstnote >= 0 && a.selbstnote <= 15);
  if (!ok) f.push('Gib dir eine Note für deinen Arbeitsprozess.');
  return f;
}

// ---------- Inhalt robust lesen (für die Ansicht abgeschickter Einträge) ----------

const tl = (v: unknown) => liste(v).map(text);
const kw = (v: unknown) => liste(v).map((x) => x as Record<string, unknown>).filter(Boolean).map((x) => ({ code: text(x.code), wie: text(x.wie) }));
const zs = (v: unknown): Zustimmung | '' => (v === 'ja' || v === 'teilweise' || v === 'nein' ? v : '');
const sf = (v: unknown): Sozialform | '' => (v === 'EA' || v === 'PA' || v === 'GA' ? v : '');
export const alsZiel = (i: Record<string, unknown>): Ziel => ({
  plan: kw(i.plan), zusatz: kw(i.zusatz), methoden: tl(i.methoden), methodenWarum: text(i.methodenWarum),
  sozialformen: tl(i.sozialformen).map(sf).filter((x): x is Sozialform => !!x), sozialWarum: text(i.sozialWarum),
});
export const alsReflexion = (i: Record<string, unknown>): LaReflexion => ({
  antwort: text(i.antwort), methode: text(i.methode), methodeSonstiges: text(i.methodeSonstiges), methodeWarum: text(i.methodeWarum),
  sozialform: sf(i.sozialform), mitWem: tl(i.mitWem), sozialWarum: text(i.sozialWarum),
});
export const alsAbschluss = (i: Record<string, unknown>): Abschluss => ({
  gelernt: text(i.gelernt), gutFunktioniert: text(i.gutFunktioniert), andersMachen: text(i.andersMachen), inhaltlich: text(i.inhaltlich),
  konsolidierung: zs(i.konsolidierung), konsolidierungWie: text(i.konsolidierungWie), handlungsprodukt: zs(i.handlungsprodukt), handlungsproduktWie: text(i.handlungsproduktWie),
  selbstnote: i.selbstnote == null || i.selbstnote === '' || !Number.isFinite(Number(i.selbstnote)) ? null : Number(i.selbstnote),
});

export const selbstnoteText = (w: number | null, skala: Skala) => (w == null ? '–' : skala === 'note' ? `Note ${w}` : `${w} NP`);
export const fachThema = (k: PnKonfiguration, titel = '') => k.thema || titel;
