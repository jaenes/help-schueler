import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { pruefeToken } from '../auth';
import { alleItems } from '../graph';
import { FELDER, mappeCheckIn, mappeProfil, odataString, selectCheckIns, selectLernprofis } from '../mapping';

const site = process.env.SITE_ID ?? '';
const listeCheckIns = encodeURIComponent(process.env.LIST_CHECKINS ?? 'HeLP CheckIns');
const listeLernprofis = encodeURIComponent(process.env.LIST_LERNPROFIS ?? 'HeLP Lernprofis');

/**
 * Personenspalten speichert SharePoint als Verweis auf die versteckte "User Information List".
 * Darum: E-Mail -> LookupId der Site ermitteln, dann nach <Spalte>LookupId filtern.
 */
async function lookupId(email: string): Promise<string | null> {
  const treffer = await alleItems(
    `/sites/${site}/lists/User%20Information%20List/items?$expand=fields($select=EMail)&$filter=fields/EMail eq ${encodeURIComponent(odataString(email))}`,
  );
  return treffer[0]?.id ?? null;
}

export async function me(req: HttpRequest, ctx: InvocationContext): Promise<HttpResponseInit> {
  let aufrufer;
  try {
    aufrufer = await pruefeToken(req.headers.get('authorization'));
  } catch (e) {
    ctx.warn('Token abgelehnt', (e as Error).message);
    return { status: 401 };
  }

  try {
    const id = await lookupId(aufrufer.email);
    if (!id) {
      // Noch nie in einer der Listen eingetragen -> leeres Profil statt Fehler
      return json({ displayName: aufrufer.name, profil: null, checkIns: [] });
    }
    const [checkIns, profile] = await Promise.all([
      alleItems(
        `/sites/${site}/lists/${listeCheckIns}/items?$expand=fields($select=${selectCheckIns()})&$filter=fields/${FELDER.checkIns.student}LookupId eq '${id}'`,
      ),
      alleItems(
        `/sites/${site}/lists/${listeLernprofis}/items?$expand=fields($select=${selectLernprofis()})&$filter=fields/${FELDER.lernprofis.name}LookupId eq '${id}'`,
      ),
    ]);
    const sortiert = checkIns
      .map((i) => mappeCheckIn(i.id, i.fields))
      .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate));
    return json({
      displayName: aufrufer.name,
      profil: profile[0] ? mappeProfil(profile[0].fields) : null,
      checkIns: sortiert,
    });
  } catch (e) {
    // Keine personenbezogenen Daten ins Log schreiben
    ctx.error('Fehler beim Laden aus SharePoint', (e as Error).message);
    return { status: 502 };
  }
}

function json(body: unknown): HttpResponseInit {
  return { status: 200, jsonBody: body, headers: { 'Cache-Control': 'no-store' } };
}

app.http('me', { methods: ['GET'], authLevel: 'anonymous', route: 'me', handler: me });
