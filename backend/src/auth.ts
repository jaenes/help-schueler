import { createRemoteJWKSet, jwtVerify } from 'jose';

const tenantId = process.env.TENANT_ID ?? '';
const audience = process.env.API_CLIENT_ID ?? '';
const scope = process.env.API_SCOPE ?? 'access_as_user';

const jwks = createRemoteJWKSet(new URL(`https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`));

export interface Aufrufer {
  email: string;
  name: string;
}

/**
 * Prüft das Access Token der App (Signatur, Aussteller = Schul-Tenant, Zielgruppe = diese API, Scope).
 * Die E-Mail kommt ausschließlich aus dem signierten Token – nie aus einem Parameter der App.
 */
export async function pruefeToken(authHeader: string | null): Promise<Aufrufer> {
  if (!authHeader?.startsWith('Bearer ')) throw new Error('kein Token');
  const { payload } = await jwtVerify(authHeader.slice(7), jwks, {
    issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
    audience,
  });
  const scopes = String(payload.scp ?? '').split(' ');
  if (!scopes.includes(scope)) throw new Error('Scope fehlt');
  const email = String(payload.preferred_username ?? payload.upn ?? payload.email ?? '').toLowerCase();
  if (!email) throw new Error('keine E-Mail im Token');
  return { email, name: String(payload.name ?? email) };
}
