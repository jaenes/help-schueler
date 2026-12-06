import { mappeCheckIn, mappeStatus, odataString, selectCheckIns, selectStatus, FELDER } from '../../backend/src/mapping';
import { config } from './config';
import type { MeineDaten } from './types';

const BASIS = 'https://graph.microsoft.com/v1.0';

export class GraphFehler extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function graph<T>(token: string, pfad: string): Promise<T> {
  const res = await fetch(pfad.startsWith('http') ? pfad : `${BASIS}${pfad}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      // Filter auf StudentEmail: Spalte bitte in SharePoint indizieren, dann ist das nur ein Fallback.
      Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly',
    },
  });
  if (!res.ok) {
    if (res.status === 401) throw new GraphFehler(401, 'Anmeldung abgelaufen');
    if (res.status === 403) throw new GraphFehler(403, 'Kein Zugriff auf die HeLP-Daten. Bitte die HeLP-Lehrkraft informieren.');
    if (res.status === 404) throw new GraphFehler(404, 'HeLP-Liste nicht gefunden.');
    throw new GraphFehler(res.status, `Fehler beim Laden (${res.status})`);
  }
  return (await res.json()) as T;
}

interface Seite {
  value: { id: string; fields: Record<string, unknown> }[];
  '@odata.nextLink'?: string;
}

async function alle(token: string, pfad: string) {
  const items: Seite['value'] = [];
  let naechste: string | undefined = pfad;
  while (naechste) {
    const s: Seite = await graph<Seite>(token, naechste);
    items.push(...s.value);
    naechste = s['@odata.nextLink'];
  }
  return items;
}

/**
 * Liest direkt aus SharePoint, mit den Rechten der angemeldeten Person.
 * Der eigentliche Schutz sind die Elementrechte (nur Lehrkräfte + der jeweilige Schüler).
 * Der Filter auf StudentEmail sorgt nur dafür, dass z. B. Lehrkräfte hier nicht alle CheckIns sehen.
 */
export async function ladeAusGraph(token: string): Promise<MeineDaten> {
  const ich = await graph<{ displayName: string; mail: string | null; userPrincipalName: string }>(
    token,
    '/me?$select=displayName,mail,userPrincipalName',
  );
  const email = (ich.mail || ich.userPrincipalName).toLowerCase();
  const site = config.sharepoint.site;
  const filter = (spalte: string) => `$filter=fields/${spalte} eq ${encodeURIComponent(odataString(email))}`;

  const [checkIns, status] = await Promise.all([
    alle(
      token,
      `/sites/${site}/lists/${encodeURIComponent(config.sharepoint.checkIns)}/items?$expand=fields($select=${selectCheckIns()})&${filter(FELDER.checkIns.studentEmail)}&$top=200`,
    ),
    alle(
      token,
      `/sites/${site}/lists/${encodeURIComponent(config.sharepoint.schuelerstatus)}/items?$expand=fields($select=${selectStatus()})&${filter(FELDER.schuelerstatus.studentEmail)}`,
    ).catch(() => []), // Liste fehlt noch oder kein Eintrag -> Status einfach ausblenden
  ]);

  return {
    displayName: ich.displayName,
    profil: status[0] ? mappeStatus(status[0].fields) : null,
    checkIns: checkIns
      .map((i) => mappeCheckIn(i.id, i.fields))
      .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate)),
  };
}
