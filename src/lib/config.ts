import datei from '../../config.json';

/**
 * Zentrale Konfiguration in config.json (wie bei der Methodenbox).
 * Felder mit Platzhaltern "<…>" gelten als leer -> die App läuft dann im Demo-Modus.
 * Umgebungsvariablen EXPO_PUBLIC_* überschreiben die Datei (z. B. für lokale Tests).
 */
const wert = (env: string | undefined, json: string | undefined) => {
  const v = env || json || '';
  return v.startsWith('<') ? '' : v;
};

const clientId = wert(process.env.EXPO_PUBLIC_CLIENT_ID, datei.clientId);
const webUrl = wert(process.env.EXPO_PUBLIC_WEB_URL, datei.webUrl);
const host = webUrl ? new URL(webUrl).host : '';

/**
 * graph   = App liest direkt aus SharePoint (Microsoft Graph, delegiert). Schutz über Elementrechte,
 *           die Power-Automate-Flows setzen (siehe FLOWS-EINRICHTUNG.md). Kein Azure nötig.
 * backend = App fragt die Azure Function (backend/), die als einzige SharePoint liest.
 */
export type Datenquelle = 'graph' | 'backend';
const quelle: Datenquelle = (process.env.EXPO_PUBLIC_DATENQUELLE || (datei as { datenquelle?: string }).datenquelle) === 'backend' ? 'backend' : 'graph';

export const GRAPH_SCOPES = ['https://graph.microsoft.com/User.Read', 'https://graph.microsoft.com/Sites.Read.All'];

/**
 * Zusätzliche Rechte nur für die Seite Selbstorganisation. Sie werden erst dort angefordert,
 * damit das Dashboard weiterläuft, solange die Admin-Zustimmung dafür noch fehlt.
 *  - EduAssignments.ReadBasic: eigene Teams-Aufgaben + Abgabestatus lesen (ohne Noten/Feedback)
 *  - EduRoster.ReadBasic: Namen der eigenen Klassenteams (für die Anzeige "BWL 11a")
 *  - Files.ReadWrite.AppFolder: nur der eigene Ordner "Apps/HeLP App" im OneDrive, sonst nichts
 */
export const ORGA_SCOPES = [
  'https://graph.microsoft.com/User.Read',
  'https://graph.microsoft.com/EduAssignments.ReadBasic',
  'https://graph.microsoft.com/EduRoster.ReadBasic',
  'https://graph.microsoft.com/Files.ReadWrite.AppFolder',
];

/**
 * Zusätzliches Recht nur zum Einreichen im Punktekonto (Liste „HeLP Punkte“). Gelesen wird mit den
 * normalen Rechten; das Schreibrecht wird erst beim Einreichen angefordert. Delegiert: Die App darf
 * nur, was die Person in SharePoint ohnehin darf (Stufe „Einreichen“).
 */
export const PUNKTE_SCOPES = ['https://graph.microsoft.com/User.Read', 'https://graph.microsoft.com/Sites.ReadWrite.All'];

export const config = {
  datenquelle: quelle,
  sharepoint: datei.sharepoint,
  tenantId: wert(process.env.EXPO_PUBLIC_TENANT_ID, datei.tenantId),
  clientId,
  /** Adresse der Web-App, zugleich Redirect-URI der Browser-Anmeldung (in Entra als SPA eingetragen) */
  webUrl,
  /** Eine Entra-App für alles: App-ID-URI api://<host>/<clientId>, Scope access_as_user (Teams-Konvention) */
  apiScope: wert(process.env.EXPO_PUBLIC_API_SCOPE, clientId && host ? `api://${host}/${clientId}/access_as_user` : ''),
  apiBaseUrl: wert(process.env.EXPO_PUBLIC_API_BASE_URL, datei.apiBaseUrl),
};

/** Scopes für das Access Token, je nach Datenquelle. */
export const datenScopes: string[] = quelle === 'graph' ? GRAPH_SCOPES : [config.apiScope].filter(Boolean);

export const echteAnmeldungKonfiguriert = Boolean(
  config.tenantId && config.clientId && (quelle === 'graph' ? config.sharepoint?.site : config.apiScope && config.apiBaseUrl),
);
