import { config } from './config';
import { DEMO_DATEN } from './demoDaten';
import type { MeineDaten } from './types';

export class ApiFehler extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Holt ausschließlich die eigenen Daten. Die Filterung passiert serverseitig. */
export async function ladeMeineDaten(accessToken: string | null): Promise<MeineDaten> {
  if (!accessToken) {
    // Demo-Modus: kurze künstliche Verzögerung, damit Ladezustände sichtbar sind
    await new Promise((r) => setTimeout(r, 300));
    return DEMO_DATEN;
  }
  const res = await fetch(`${config.apiBaseUrl}/api/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new ApiFehler(res.status, res.status === 401 ? 'Anmeldung abgelaufen' : `Serverfehler (${res.status})`);
  }
  return (await res.json()) as MeineDaten;
}
