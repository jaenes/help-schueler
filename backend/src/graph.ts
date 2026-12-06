import { DefaultAzureCredential } from '@azure/identity';

/**
 * App-only-Zugriff auf Microsoft Graph. In Azure über die verwaltete Identität der Function,
 * lokal über `az login`. Berechtigung: Sites.Selected (Lesen) – nur für die HeLP-Site freigegeben.
 */
const credential = new DefaultAzureCredential();
const BASIS = 'https://graph.microsoft.com/v1.0';

export async function graph<T>(pfad: string): Promise<T> {
  const { token } = await credential.getToken('https://graph.microsoft.com/.default');
  const res = await fetch(`${BASIS}${pfad}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      // nötig, solange die gefilterten Spalten nicht indiziert sind (Spalten indizieren empfohlen!)
      Prefer: 'HonorNonIndexedQueriesWarningMayFailRandomly',
    },
  });
  if (!res.ok) throw new Error(`Graph ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export interface ListItem {
  id: string;
  fields: Record<string, unknown>;
}

/** Alle Seiten einer Abfrage laden (Graph liefert max. ~200 Einträge pro Seite). */
export async function alleItems(pfad: string): Promise<ListItem[]> {
  const items: ListItem[] = [];
  let naechste: string | undefined = pfad;
  while (naechste) {
    const seite: { value: ListItem[]; '@odata.nextLink'?: string } = await graph(naechste);
    items.push(...seite.value);
    naechste = seite['@odata.nextLink']?.replace(BASIS, '');
  }
  return items;
}
