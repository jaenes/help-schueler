import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Aussagen } from '../../components/Aussagen';
import { KompetenzIcon } from '../../components/KompetenzIcon';
import { useDaten } from '../../lib/daten';
import { ersterCheckIn, formatWert, letzterCheckIn, wertVon } from '../../lib/lerntyp';
import { KOMPETENZ_INFO } from '../../lib/texte';
import { farben } from '../../lib/theme';
import type { Kompetenz } from '../../lib/types';

export default function KompetenzInfo() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { daten } = useDaten();
  const info = KOMPETENZ_INFO[key as keyof typeof KOMPETENZ_INFO];
  if (!info) return null;
  const letzter = daten ? letzterCheckIn(daten.checkIns) : undefined;
  const wert = letzter ? (key === 'HeLP' ? letzter.helpLevel : wertVon(letzter, key as Kompetenz)) : null;

  return (
    <ScrollView contentContainerStyle={styles.inhalt}>
      <Stack.Screen options={{ title: info.titel }} />
      <View style={styles.kopf}>
        {key !== 'HeLP' ? <KompetenzIcon k={key as Kompetenz} size={40} /> : null}
        <Text style={styles.titel}>{info.titel}</Text>
      </View>
      <Text style={styles.wert}>Dein aktueller Wert: {formatWert(wert)} von 5</Text>
      {key !== 'HeLP' ? (
        <View style={styles.block}>
          <Text style={styles.zwischen}>Woraus sich dein Wert zusammensetzt</Text>
          <Aussagen k={key as Kompetenz} aktuell={letzter} start={daten ? ersterCheckIn(daten.checkIns) : undefined} />
        </View>
      ) : null}
      <Text style={styles.zwischen}>Was bedeutet das?</Text>
      <Text style={styles.text}>{info.text}</Text>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.knopf}>
        <Text style={styles.knopfText}>Schließen</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  inhalt: { padding: 20, gap: 12, maxWidth: 680, width: '100%', alignSelf: 'center' },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titel: { fontSize: 22, fontWeight: '800', color: farben.text },
  wert: { color: farben.primary, fontWeight: '700' },
  block: { backgroundColor: farben.weiss, borderRadius: 16, padding: 16, gap: 12 },
  zwischen: { fontSize: 17, fontWeight: '800', color: farben.text, marginTop: 4 },
  text: { fontSize: 16, lineHeight: 24, color: farben.text },
  knopf: { alignSelf: 'flex-start', backgroundColor: farben.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 8, marginTop: 8 },
  knopfText: { color: farben.weiss, fontWeight: '700' },
});
