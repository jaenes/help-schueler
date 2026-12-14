import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatWert } from '../lib/lerntyp';
import type { LernTyp } from '../lib/lerntyp';
import { farben } from '../lib/theme';
import { Ring } from './Ring';
import { Trend } from './Trend';

/** Große Übersichtskarte oben: HeLP-Wert als Ring, Lerntyp und Impuls. */
export function HeldKarte({ helpLevel, delta, typ, anzahl, datum }: {
  helpLevel: number | null | undefined;
  delta: number | null;
  typ: LernTyp | null;
  anzahl: number;
  datum?: string;
}) {
  return (
    <View style={styles.karte}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`HeLP-Wert ${formatWert(helpLevel)} von 5. Erklärung öffnen`}
        onPress={() => router.push('/kompetenz/HeLP')}
      >
        <Ring wert={helpLevel} groesse={132} dicke={13} farbe={farben.weiss} spur="rgba(255,255,255,0.28)" animation={0} dauer={1600}>
          {(e) => (
            <>
              <Text style={styles.zahl}>{formatWert(helpLevel == null ? helpLevel : helpLevel * e)}</Text>
              <Text style={styles.einheit}>HeLP-Level</Text>
            </>
          )}
        </Ring>
      </Pressable>
      <View style={{ flex: 1, gap: 6, minWidth: 160 }}>
        <View style={styles.pille}><Text style={styles.pilleText}>Dein HeLP-Typ</Text></View>
        <Text style={styles.typ}>{typ ? typ.name : anzahl ? 'HeLP-Typ wird noch ermittelt' : 'Noch kein HeLP-Profil'}</Text>
        {typ ? <Text style={styles.impuls}>Impuls: {typ.impuls}</Text> : null}
        {typ?.uneindeutig ? <Text style={styles.klein}>Zwei Kompetenzen liegen gleichauf, dein Typ ist noch nicht stabil.</Text> : null}
        <View style={styles.fuss}>
          {delta !== null ? (
            <View style={styles.trendBox}><Trend delta={delta} /><Text style={styles.trendText}> zum letzten CheckIn</Text></View>
          ) : null}
          <Text style={styles.klein}>
            {anzahl} CheckIn{anzahl === 1 ? '' : 's'}{datum ? ` · zuletzt ${new Date(datum).toLocaleDateString('de-DE')}` : ''}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  karte: {
    backgroundColor: farben.primary, borderRadius: 26, padding: 20,
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20,
  },
  zahl: { color: farben.weiss, fontSize: 36, fontWeight: '900' },
  einheit: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', marginTop: -2 },
  pille: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  pilleText: { color: farben.weiss, fontSize: 12, fontWeight: '700' },
  typ: { color: farben.weiss, fontSize: 24, fontWeight: '900' },
  impuls: { color: farben.weiss, fontSize: 15 },
  klein: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  fuss: { gap: 6, marginTop: 4 },
  trendBox: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: farben.weiss, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  trendText: { color: farben.text, fontSize: 12 },
});
