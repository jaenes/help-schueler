import { mappeAssignment, pruefePlanung, type Planung, type TeamsAufgabe } from './planung';

/**
 * Microsoft Graph für die Selbstorganisation.
 *  - Teams-Aufgaben: GET /education/me/assignments?$expand=submissions (nur lesen, nur eigene)
 *  - Planung: Apps/HeLP App/selbstorganisation.json im OneDrive des Schülers (App-Ordner)
 */
const BASIS = 'https://graph.microsoft.com/v1.0';
const DATEI = 'selbstorganisation.json';

export type OrgaFehlerArt = 'rechte' | 'keinOneDrive' | 'netz' | 'sonstiges';

export class OrgaFehler extends Error {
  constructor(public art: OrgaFehlerArt, message: string, public status?: number) {
    super(message);
  }
}

async function anfrage(token: string, pfad: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(pfad.startsWith('http') ? pfad : `${BASIS}${pfad}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    });
  } catch {
    throw new OrgaFehler('netz', 'Keine Verbindung zu Microsoft 365.');
  }
  return res;
}

async function fehlerAus(res: Response, wofuer: string): Promise<OrgaFehler> {
  let code = '';
  try {
    code = ((await res.json()) as { error?: { code?: string } }).error?.code ?? '';
  } catch {
    /* kein JSON */
  }
  if (res.status === 401 || res.status === 403) {
    return new OrgaFehler('rechte', `Für ${wofuer} fehlt der App noch eine Berechtigung (Admin-Zustimmung).`, res.status);
  }
  return new OrgaFehler('sonstiges', `Fehler beim Laden von ${wofuer} (${res.status}${code ? `, ${code}` : ''}).`, res.status);
}

// ---------- Teams-Aufgaben ----------

async function klassenNamen(token: string): Promise<Record<string, string>> {
  // Nur Anzeige – fehlt das Recht, gibt es eben keine Klassennamen
  try {
    const res = await anfrage(token, '/education/me/classes?$select=id,displayName');
    if (!res.ok) return {};
    const j = (await res.json()) as { value: { id: string; displayName: string }[] };
    return Object.fromEntries(j.value.map((k) => [k.id, k.displayName]));
  } catch {
    return {};
  }
}

export async function ladeTeamsAufgaben(token: string): Promise<TeamsAufgabe[]> {
  const klassenP = klassenNamen(token);
  const roh: Parameters<typeof mappeAssignment>[0][] = [];
  let naechste: string | undefined = '/education/me/assignments?$expand=submissions&$top=100';
  for (let seite = 0; naechste && seite < 10; seite++) {
    const res = await anfrage(token, naechste);
    if (!res.ok) throw await fehlerAus(res, 'die Teams-Aufgaben');
    const j = (await res.json()) as { value: typeof roh; '@odata.nextLink'?: string };
    roh.push(...j.value);
    naechste = j['@odata.nextLink'];
  }
  const klassen = await klassenP;
  return roh.map((a) => mappeAssignment(a, klassen)).filter((a): a is TeamsAufgabe => a !== null);
}

// ---------- OneDrive-App-Ordner ----------

/**
 * Liest die Planung. null = es gibt noch keine Datei.
 * Wirft OrgaFehler('keinOneDrive'), wenn das OneDrive des Schülers noch nicht eingerichtet ist.
 */
export async function ladePlanungOneDrive(token: string): Promise<Planung | null> {
  // Der erste Zugriff auf approot legt "Apps/HeLP App" automatisch an
  const ordner = await anfrage(token, '/me/drive/special/approot?$select=id');
  if (!ordner.ok) {
    if (ordner.status === 404 || ordner.status === 400) {
      throw new OrgaFehler('keinOneDrive', 'Dein OneDrive ist noch nicht eingerichtet.', ordner.status);
    }
    throw await fehlerAus(ordner, 'deinem OneDrive');
  }
  // Ohne $select, damit Graph die Download-Adresse sicher mitliefert
  const meta = await anfrage(token, `/me/drive/special/approot:/${DATEI}`, { cache: 'no-store' });
  if (meta.status === 404) return null;
  if (!meta.ok) throw await fehlerAus(meta, 'deiner Planung');
  const url = ((await meta.json()) as { '@microsoft.graph.downloadUrl'?: string })['@microsoft.graph.downloadUrl'];
  // Vorab signierte Download-Adresse: ohne Authorization-Header abrufen (sonst CORS-Probleme im Browser).
  // Rückfall: /content über Graph.
  const inhalt = url
    ? await fetch(url, { cache: 'no-store' }).catch(() => null)
    : await anfrage(token, `/me/drive/special/approot:/${DATEI}:/content`, { cache: 'no-store' }).catch(() => null);
  if (!inhalt?.ok) throw new OrgaFehler('netz', 'Deine Planung konnte nicht geladen werden.');
  try {
    return pruefePlanung(await inhalt.json());
  } catch {
    return null; // kaputte Datei -> wird beim nächsten Speichern ersetzt
  }
}

export async function speicherePlanungOneDrive(token: string, plan: Planung): Promise<void> {
  const res = await anfrage(token, `/me/drive/special/approot:/${DATEI}:/content`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(plan),
  });
  if (!res.ok) {
    if (res.status === 404) throw new OrgaFehler('keinOneDrive', 'Dein OneDrive ist noch nicht eingerichtet.', 404);
    throw await fehlerAus(res, 'deiner Planung');
  }
}
