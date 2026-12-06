import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { echteAnmeldungKonfiguriert } from '../lib/config';
import { farben } from '../lib/theme';

/** Anmeldeseite. Nach erfolgreicher Anmeldung (oder Demo) geht es zum Dashboard. */
export default function Anmeldung() {
  const { status, anmelden, demoStarten, fehler, bereit } = useAuth();

  if (status === 'angemeldet' || status === 'demo' || status === 'teams') return <Redirect href="/(tabs)" />;
  if (status === 'laedt') return <View style={styles.mitte}><ActivityIndicator color={farben.primary} /></View>;

  return (
    <View style={styles.mitte}>
      <Text style={styles.logo}>H<Text style={{ color: farben.primary }}>e</Text>LP</Text>
      <Text style={styles.claim}>EMPOWER STUDENTS</Text>
      <Text style={styles.text}>Melde dich mit deinem Schulkonto an, um deine Kompetenzentwicklung zu sehen.</Text>

      <Pressable
        accessibilityRole="button"
        disabled={!bereit}
        onPress={anmelden}
        style={({ pressed }) => [styles.knopf, pressed && { backgroundColor: farben.primaryDunkel }, !echteAnmeldungKonfiguriert && styles.knopfAus]}
      >
        <Text style={styles.knopfText}>Mit Schulkonto anmelden</Text>
      </Pressable>

      <Pressable accessibilityRole="button" onPress={demoStarten} style={styles.demo}>
        <Text style={styles.demoText}>Demo mit Testdaten ansehen</Text>
      </Pressable>

      {fehler ? <Text style={styles.fehler}>{fehler}</Text> : null}
      <Text style={styles.fuss}>BBS II Wirtschaft & Soziales Kaiserslautern</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: farben.weiss },
  logo: { fontSize: 56, fontWeight: '900', color: farben.text, letterSpacing: 2 },
  claim: { fontSize: 12, letterSpacing: 4, color: farben.textLeise, marginTop: -8 },
  text: { textAlign: 'center', color: farben.text, fontSize: 16, maxWidth: 340, marginVertical: 16 },
  knopf: { backgroundColor: farben.primary, paddingVertical: 14, paddingHorizontal: 24, borderRadius: 10, minWidth: 260, alignItems: 'center' },
  knopfAus: { opacity: 0.5 },
  knopfText: { color: farben.weiss, fontWeight: '700', fontSize: 16 },
  demo: { padding: 12 },
  demoText: { color: farben.primary, fontSize: 15, textDecorationLine: 'underline' },
  fehler: { color: '#B91C1C', textAlign: 'center', maxWidth: 340 },
  fuss: { position: 'absolute', bottom: 24, color: farben.textLeise, fontSize: 12 },
});
