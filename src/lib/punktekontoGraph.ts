import { config } from './config';
import { leseKonfiguration, type Anwesenheit, type Einreichung, type Eintrag, type EintragStatus, type Konto, type Teilnahme } from './punktekonto';

/**
 * Punktekonto in SharePoint (Microsoft Graph, delegiert, mit den Rechten der angemeldeten Person).
 *  - HeLP Punktekonten: alle Lernenden dürfen lesen
 *  - HeLP Punktekonto-Teilnahme: nur der eigene Eintrag (Flow 3)
 *  - HeLP Punkte: eigene Einträge anlegen und lesen (Stufe „Einreichen“ + „Nur eigene Elemente lesen“)
 */
const BASIS = 'https://graph.microsoft.com/v1.0';
export const LISTEN = { konten: 'HeLP Punktekonten', teil: 'HeLP Punktekonto-Teilnahme', punkte: 'HeLP Punkte' } as const;

export class PunkteFehler extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface Item {
  id: string;
  createdDateTime?: string;
  createdBy?: { user?: { id?: string; email?: string } };
  lastModifiedBy?: { user?: { id?: string } };
  fields: Record<string, unknown>;
}

const liste = (name: string) => `/sites/${config.sharepoint.site}/lists/${encodeURIComponent(name)}/items`;
const text = (v: unknown) => (v == null ? '' : String(v));
const mail = (v: unknown) => text(v).trim().toLowerCase();
const odata = (s: string) => `'${s.replace(/'/g, "''")}'`;
const json = (v: unknown) => {
  try {
    return JSON.parse(text(v) || 'null');
  } catch {
    return null;
  }
};

async function anfrage<T>(token: string, pfad: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(pfad.startsWith('http') ? pfad : `${BASIS}${pfad}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly', ...(init.headers ?? {}) },
    });
  } catch {
    throw new PunkteFehler(0, 'Keine Verbindung zu Microsoft 365.');
  }
  if (!res.ok) {
    if (res.status === 401) throw new PunkteFehler(401, 'Anmeldung abgelaufen.');
    if (res.status === 403) throw new PunkteFehler(403, 'Kein Zugriff. Bitte deine HeLP-Lehrkraft informieren.');
    if (res.status === 404) throw new PunkteFehler(404, 'Das Punktekonto ist noch nicht eingerichtet.');
    throw new PunkteFehler(res.status, `Fehler beim Laden (${res.status}).`);
  }
  return (await res.json()) as T;
}

async function alle(token: string, pfad: string): Promise<Item[]> {
  const out: Item[] = [];
  let naechste: string | undefined = pfad;
  for (let i = 0; naechste && i < 20; i++) {
    const s: { value: Item[]; '@odata.nextLink'?: string } = await anfrage(token, naechste);
    out.push(...s.value);
    naechste = s['@odata.nextLink'];
  }
  return out;
}

const kontoAus = (it: Item): Konto => ({
  id: String(it.id),
  titel: text(it.fields.Title),
  kursName: text(it.fields.KursName),
  beginn: text(it.fields.Beginn),
  ende: text(it.fields.Ende),
  status: it.fields.Status === 'abgeschlossen' ? 'abgeschlossen' : 'aktiv',
  k: leseKonfiguration(json(it.fields.Konfiguration)),
});

const teilAus = (it: Item): Teilnahme => {
  const a = json(it.fields.Anwesenheit);
  const anw: Record<string, Anwesenheit> = {};
  if (a && typeof a === 'object') for (const [d, v] of Object.entries(a)) if (typeof v === 'boolean' || v === 'u') anw[d] = v;
  return { id: String(it.id), kontoId: text(it.fields.KontoId), anw };
};

const STATUS: EintragStatus[] = ['eingereicht', 'bestaetigt', 'abgelehnt'];
export const eintragAus = (it: Item): Eintrag => ({
  id: String(it.id),
  kontoId: text(it.fields.KontoId),
  mail: mail(it.fields.StudentEmail),
  titel: text(it.fields.Title),
  challengeId: text(it.fields.ChallengeId),
  ep: it.fields.EP == null ? null : Number(it.fields.EP),
  datum: text(it.fields.Datum),
  notiz: text(it.fields.Notiz),
  status: STATUS.includes(it.fields.Status as EintragStatus) ? (it.fields.Status as EintragStatus) : 'eingereicht',
  grund: text(it.fields.Ablehnungsgrund),
  t: Date.parse(it.createdDateTime ?? '') || 0,
  von: mail(it.createdBy?.user?.email),
  vonId: text(it.createdBy?.user?.id),
  geaendertId: text(it.lastModifiedBy?.user?.id),
});

export interface KontoDaten {
  konto: Konto;
  teil: Teilnahme | null;
  eintraege: Eintrag[];
}

export interface PunkteDaten {
  ich: string;
  konten: KontoDaten[];
  /** Warum die Anwesenheit fehlt (z. B. Flow noch nicht eingerichtet) */
  hinweis: string | null;
}

/** Ids der Kursteams, in denen die Person ist (nur mit EduRoster.ReadBasic, sonst leer) */
export type KurseLaden = () => Promise<string[]>;

export async function ladePunkte(token: string, kurse: KurseLaden): Promise<PunkteDaten> {
  const me = await anfrage<{ mail: string | null; userPrincipalName: string }>(token, '/me?$select=mail,userPrincipalName');
  const ich = mail(me.mail || me.userPrincipalName);

  // 1. Teilnahme-Einträge der Person (Flow 3 gibt sie frei)
  let teile: Teilnahme[] = [];
  let hinweis: string | null = null;
  try {
    teile = (await alle(token, `${liste(LISTEN.teil)}?$expand=fields($select=KontoId,Anwesenheit)&$filter=fields/StudentEmail eq ${encodeURIComponent(odata(ich))}&$top=100`)).map(teilAus);
  } catch (e) {
    if (e instanceof PunkteFehler && e.status === 0) throw e;
  }

  // 2. Konten dazu; Rückfall: über die eigenen Kursteams, solange noch keine Teilnahme lesbar ist
  const felder = '$expand=fields($select=Title,KursId,KursName,Beginn,Ende,Status,Konfiguration)';
  let konten: Konto[] = [];
  if (teile.length) {
    const ids = [...new Set(teile.map((t) => t.kontoId).filter(Boolean))];
    const items = await Promise.all(ids.map((id) => anfrage<Item>(token, `${liste(LISTEN.konten)}/${encodeURIComponent(id)}?${felder}`).catch(() => null)));
    konten = items.filter((i): i is Item => i !== null).map(kontoAus);
  } else {
    const kursIds = await kurse().catch(() => [] as string[]);
    const gefunden = await Promise.all(
      kursIds.map((k) => alle(token, `${liste(LISTEN.konten)}?${felder}&$filter=fields/KursId eq ${encodeURIComponent(odata(k))}`).catch(() => [] as Item[])),
    );
    konten = gefunden.flat().map(kontoAus);
    if (konten.length) hinweis = 'Deine Anwesenheit ist noch nicht freigeschaltet. Punkte und Einreichungen funktionieren trotzdem.';
  }

  // 3. Eigene Einreichungen je Konto (Filter auf die indizierten Spalten)
  const konDaten = await Promise.all(
    konten.map(async (konto) => {
      const eintraege = (
        await alle(
          token,
          `${liste(LISTEN.punkte)}?$expand=fields($select=Title,KontoId,StudentEmail,ChallengeId,EP,Datum,Notiz,Status,Ablehnungsgrund)&$filter=fields/KontoId eq ${Number(konto.id)} and fields/StudentEmail eq ${encodeURIComponent(odata(ich))}&$top=200`,
        ).catch(() => [] as Item[])
      ).map(eintragAus);
      return { konto, teil: teile.find((t) => t.kontoId === konto.id) ?? null, eintraege };
    }),
  );
  // aktive zuerst, dann nach Beginn (neueste oben)
  konDaten.sort((a, b) => (a.konto.status === b.konto.status ? b.konto.beginn.localeCompare(a.konto.beginn) : a.konto.status === 'aktiv' ? -1 : 1));
  return { ich, konten: konDaten, hinweis };
}

/** Legt eine Einreichung an. Braucht Sites.ReadWrite.All (delegiert). */
export async function reicheEin(token: string, konto: Konto, ich: string, e: Einreichung): Promise<Eintrag> {
  const c = konto.k.challenges.find((x) => x.id === e.challengeId);
  const fields: Record<string, unknown> = {
    Title: c?.name ?? e.challengeId,
    KontoId: Number(konto.id),
    StudentEmail: ich,
    ChallengeId: e.challengeId,
    EP: c?.ep ?? e.ep ?? 0,
    Datum: e.datum,
    Notiz: e.notiz.trim(),
    Status: 'eingereicht',
  };
  if (c?.lernaufgabeId) fields.LernaufgabeId = c.lernaufgabeId;
  let res: Response;
  try {
    res = await fetch(`${BASIS}${liste(LISTEN.punkte)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
  } catch {
    throw new PunkteFehler(0, 'Keine Verbindung zu Microsoft 365.');
  }
  if (res.status === 401 || res.status === 403) {
    throw new PunkteFehler(res.status, 'Einreichen ist noch nicht freigeschaltet. Bitte deine HeLP-Lehrkraft informieren.');
  }
  if (!res.ok) throw new PunkteFehler(res.status, `Einreichen hat nicht geklappt (${res.status}).`);
  return eintragAus((await res.json()) as Item);
}

/** Ids der eigenen Kursteams (EduRoster.ReadBasic) */
export async function ladeKursIds(token: string): Promise<string[]> {
  const j = await anfrage<{ value: { id: string }[] }>(token, '/education/me/classes?$select=id');
  return j.value.map((k) => k.id);
}
