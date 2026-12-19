import { config } from './config';
import { leseKonfiguration, METHODENBOX_EINGEBAUT, type BoxMethode, mitLa, type Art, type Eintrag, type Inhalt, type Prozessnote } from './prozessnote';

/**
 * Prozessnote in SharePoint (Microsoft Graph, delegiert, mit den Rechten der angemeldeten Person).
 *  - HeLP Prozessnoten: alle Lernenden dürfen lesen; die App zeigt nur die, in deren Kursliste man steht
 *  - HeLP Reflexionen: eigene Einträge anlegen und lesen (Stufe „Einreichen“ + „Nur eigene Elemente lesen“)
 *  - HeLP Prozessnoten-Bewertung: nur Lehrkräfte, die App liest sie nie
 * Methoden kommen aus der Methodenbox (Seite /sites/Methodenbox, Liste „Methoden“).
 */
const BASIS = 'https://graph.microsoft.com/v1.0';
export const LISTEN = { noten: 'HeLP Prozessnoten', refl: 'HeLP Reflexionen' } as const;

export class ProzessFehler extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface Item {
  id: string;
  createdDateTime?: string;
  fields: Record<string, unknown>;
}

const liste = (name: string, site = config.sharepoint.site) => `/sites/${site}/lists/${encodeURIComponent(name)}/items`;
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

async function anfrage<T>(token: string, pfad: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(pfad.startsWith('http') ? pfad : `${BASIS}${pfad}`, {
      headers: { Authorization: `Bearer ${token}`, Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly' },
    });
  } catch {
    throw new ProzessFehler(0, 'Keine Verbindung zu Microsoft 365.');
  }
  if (!res.ok) {
    if (res.status === 401) throw new ProzessFehler(401, 'Anmeldung abgelaufen.');
    if (res.status === 403) throw new ProzessFehler(403, 'Kein Zugriff. Bitte deine HeLP-Lehrkraft informieren.');
    if (res.status === 404) throw new ProzessFehler(404, 'Die Prozessreflexion ist noch nicht eingerichtet.');
    throw new ProzessFehler(res.status, `Fehler beim Laden (${res.status}).`);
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

const ARTEN: Art[] = ['ziel', 'la', 'abschluss', 'kons'];
export const eintragAus = (it: Item): Eintrag => ({
  id: String(it.id),
  pnId: text(it.fields.ProzessnoteId),
  art: ARTEN.includes(it.fields.Art as Art) ? (it.fields.Art as Art) : 'la',
  laId: text(it.fields.LernaufgabeId),
  inhalt: (json(it.fields.Inhalt) as Record<string, unknown>) ?? {},
  status: it.fields.Status === 'zurueckgegeben' ? 'zurueckgegeben' : 'abgegeben',
  rueck: text(it.fields.Rueckmeldung),
  t: Date.parse(it.createdDateTime ?? '') || 0,
});

export interface ProzessDaten {
  ich: string;
  noten: Prozessnote[];
  eintraege: Eintrag[];
}

export async function ladeProzessnoten(token: string): Promise<ProzessDaten> {
  const me = await anfrage<{ mail: string | null; userPrincipalName: string }>(token, '/me?$select=mail,userPrincipalName');
  const ich = mail(me.mail || me.userPrincipalName);

  // 1. Alle Prozessnoten; die Kursliste steht in der Konfiguration (kein Flow nötig)
  const items = await alle(token, `${liste(LISTEN.noten)}?$expand=fields($select=Title,KursName,Status,Konfiguration)&$top=500`);
  const noten: Prozessnote[] = items
    .map((it) => ({
      id: String(it.id),
      titel: text(it.fields.Title),
      kursName: text(it.fields.KursName),
      status: it.fields.Status === 'abgeschlossen' ? ('abgeschlossen' as const) : ('aktiv' as const),
      k: leseKonfiguration(json(it.fields.Konfiguration)),
    }))
    .filter((p) => p.k.mitglieder.some((m) => m.mail === ich));

  // 2. Eigene Einträge je Prozessnote (Filter auf die indizierten Spalten)
  const eintraege = (
    await Promise.all(
      noten.map((p) =>
        alle(
          token,
          `${liste(LISTEN.refl)}?$expand=fields($select=ProzessnoteId,StudentEmail,Art,LernaufgabeId,Inhalt,Status,Rueckmeldung)&$filter=fields/ProzessnoteId eq ${Number(p.id)} and fields/StudentEmail eq ${encodeURIComponent(odata(ich))}&$top=200`,
        ).catch(() => [] as Item[]),
      ),
    )
  ).flat().map(eintragAus);

  // aktive zuerst, dann nach Fach und Thema
  noten.sort((a, b) => (a.status === b.status ? a.k.fach.localeCompare(b.k.fach, 'de') || a.k.thema.localeCompare(b.k.thema, 'de') : a.status === 'aktiv' ? -1 : 1));
  return { ich, noten, eintraege };
}

const TITEL: Record<Art, string> = { ziel: 'Zielvereinbarung', la: 'Reflexion', abschluss: 'Abschlussreflexion', kons: 'Konsolidierung' };

/** Schickt einen Teil ab. Braucht Sites.ReadWrite.All (delegiert); ändern kann man ihn danach nicht mehr. */
export async function schickeAb(token: string, pn: Prozessnote, ich: string, art: Art, laId: string, inhalt: Inhalt): Promise<Eintrag> {
  const la = pn.k.lernaufgaben.find((l) => l.id === laId);
  const fields: Record<string, unknown> = {
    Title: mitLa(art) && la ? `${TITEL[art]} LA ${la.nummer}` : TITEL[art],
    ProzessnoteId: Number(pn.id),
    StudentEmail: ich,
    Art: art,
    LernaufgabeId: mitLa(art) ? laId : '',
    Inhalt: JSON.stringify(inhalt),
    Status: 'abgegeben',
  };
  let res: Response;
  try {
    res = await fetch(`${BASIS}${liste(LISTEN.refl)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
  } catch {
    throw new ProzessFehler(0, 'Keine Verbindung zu Microsoft 365. Dein Entwurf bleibt erhalten.');
  }
  if (res.status === 401 || res.status === 403) {
    throw new ProzessFehler(res.status, 'Abschicken ist noch nicht freigeschaltet. Bitte deine HeLP-Lehrkraft informieren. Dein Entwurf bleibt erhalten.');
  }
  if (!res.ok) throw new ProzessFehler(res.status, `Abschicken hat nicht geklappt (${res.status}). Dein Entwurf bleibt erhalten.`);
  return eintragAus((await res.json()) as Item);
}

/** Seite der Methodenbox: aus config.json oder neben der HeLP-Seite (…/sites/Methodenbox) */
const methodenboxSeite = () => {
  const eigen = (config.sharepoint as { methodenbox?: string }).methodenbox;
  if (eigen) return eigen;
  const host = String(config.sharepoint.site || '').split(':')[0];
  return host ? `${host}:/sites/Methodenbox:` : '';
};

/** Methoden aus der Methodenbox; gelingt das nicht, die eingebaute Liste */
export async function ladeMethodenbox(token: string): Promise<BoxMethode[]> {
  const site = methodenboxSeite();
  if (!site) return METHODENBOX_EINGEBAUT;
  try {
    const items = await alle(token, `${liste('Methoden', site)}?$expand=fields($select=Title,Daten,Reihenfolge)&$top=500`);
    const out = items
      .map((it) => {
        const d = (json(it.fields.Daten) ?? {}) as Record<string, unknown>;
        return { titel: text(d.titel || it.fields.Title), kategorie: text(d.kategorie) || 'produkt', icon: text(d.icon) || undefined, raster: !!d.raster && typeof d.raster === 'object', r: Number(it.fields.Reihenfolge ?? 999) };
      })
      .filter((m) => m.titel)
      .sort((a, b) => a.r - b.r)
      .map(({ titel, kategorie, icon, raster }) => ({ titel, kategorie, icon, raster }));
    return out.length ? out : METHODENBOX_EINGEBAUT;
  } catch {
    return METHODENBOX_EINGEBAUT;
  }
}
