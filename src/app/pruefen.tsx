import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { config } from '../lib/config';
import { farben } from '../lib/theme';

/**
 * Prüfseite für den Rechtetest: fragt die Listen OHNE Filter ab, mit den Rechten der angemeldeten Person.
 * Ein Schülerkonto darf hier nur eigene Einträge sehen. Aufruf: …/help-schueler/pruefen
 */
const LERNPROFIS = '4ad9833e-6352-44d0-a7da-2df2e152112c';

type Ergebnis = { liste: string; anzahl?: number; emails?: string[]; fehler?: string };

async function abfragen(token: string, liste: string, feld: string): Promise<Omit<Ergebnis, 'liste'>> {
  let url: string | undefined =
    `https://graph.microsoft.com/v1.0/sites/${config.sharepoint.site}/lists/${encodeURIComponent(liste)}/items?$expand=fields&$top=200`;
  const emails: string[] = [];
  let anzahl = 0;
  while (url) {
    const res: Response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return { fehler: `HTTP ${res.status} (kein Zugriff)` };
    const s = await res.json();
    for (const i of s.value as { fields: Record<string, unknown> }[]) {
      anzahl++;
      emails.push(String(i.fields[feld] ?? i.fields.Title ?? '–'));
    }
    url = s['@odata.nextLink'];
  }
  return { anzahl, emails: [...new Set(emails)] };
}

export default function Pruefen() {
  const { status, holeToken, anmelden, fehler: anmeldeFehler } = useAuth();
  const [ich, setIch] = useState<string>('');
  const [ergebnisse, setErgebnisse] = useState<Ergebnis[] | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'angemeldet' && status !== 'teams') return;
    (async () => {
      try {
        const token = await holeToken();
        if (!token) return;
        const me = await fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName', {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json());
        setIch(me.mail || me.userPrincipalName);
        const listen: [string, string, string][] = [
          ['HeLP CheckIns', config.sharepoint.checkIns, 'StudentEmail'],
          ['HeLP Schülerstatus', config.sharepoint.schuelerstatus, 'StudentEmail'],
          ['HeLP Lernprofis', LERNPROFIS, 'Email'],
        ];
        setErgebnisse(
          await Promise.all(listen.map(async ([name, id, feld]) => ({ liste: name, ...(await abfragen(token, id, feld)) }))),
        );
      } catch (e) {
        setFehler(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [status, holeToken]);

  if (status === 'laedt') return <ActivityIndicator style={{ marginTop: 80 }} color={farben.primary} />;
  if (status !== 'angemeldet' && status !== 'teams') {
    return (
      <View style={styles.seite}>
        <Text style={styles.titel}>Rechteprüfung</Text>
        <Text style={styles.text}>Melde dich hier mit dem Konto an, das geprüft werden soll.</Text>
        <Pressable accessibilityRole="button" onPress={anmelden} style={styles.knopf}>
          <Text style={styles.knopfText}>Anmelden und prüfen</Text>
        </Pressable>
        {anmeldeFehler && <Text style={styles.fehler}>{anmeldeFehler}</Text>}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.seite}>
      <Text style={styles.titel}>Rechteprüfung</Text>
      <Text style={styles.text}>Angemeldet als: {ich || '…'}</Text>
      <Text style={styles.text}>Abfrage ohne Filter. Ein Schülerkonto darf nur eigene Einträge sehen, bei Lernprofis keinen.</Text>
      {fehler && <Text style={styles.fehler}>{fehler}</Text>}
      {!ergebnisse && !fehler && <ActivityIndicator color={farben.primary} />}
      {ergebnisse?.map((e) => (
        <View key={e.liste} style={styles.karte}>
          <Text style={styles.liste}>{e.liste}</Text>
          {e.fehler ? (
            <Text style={styles.text}>{e.fehler}</Text>
          ) : (
            <>
              <Text style={styles.text}>{e.anzahl} Einträge sichtbar</Text>
              {e.emails?.map((m) => (
                <Text key={m} style={[styles.text, m.toLowerCase() !== ich.toLowerCase() && styles.fehler]}>• {m}</Text>
              ))}
            </>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  seite: { padding: 24, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  titel: { fontSize: 24, fontWeight: '800', color: farben.text },
  text: { fontSize: 15, color: farben.text },
  fehler: { color: '#c62828', fontWeight: '700' },
  knopf: { backgroundColor: farben.primary, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 20, alignSelf: 'flex-start' },
  knopfText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  karte: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 4, borderWidth: 1, borderColor: farben.rahmen },
  liste: { fontSize: 17, fontWeight: '700', color: farben.text },
});
