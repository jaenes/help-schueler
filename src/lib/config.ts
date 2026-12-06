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

export const config = {
  tenantId: wert(process.env.EXPO_PUBLIC_TENANT_ID, datei.tenantId),
  clientId,
  /** Eine Entra-App für alles: App-ID-URI api://<host>/<clientId>, Scope access_as_user (Teams-Konvention) */
  apiScope: wert(process.env.EXPO_PUBLIC_API_SCOPE, clientId && host ? `api://${host}/${clientId}/access_as_user` : ''),
  apiBaseUrl: wert(process.env.EXPO_PUBLIC_API_BASE_URL, datei.apiBaseUrl),
};

export const echteAnmeldungKonfiguriert = Boolean(
  config.tenantId && config.clientId && config.apiScope && config.apiBaseUrl,
);
