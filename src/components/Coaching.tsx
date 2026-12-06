import { StyleSheet, Text, View } from 'react-native';
import { COACHING_FELDER } from '../lib/texte';
import { farben } from '../lib/theme';
import type { CheckIn } from '../lib/types';

export function Coaching({ checkIn }: { checkIn?: CheckIn }) {
  if (!checkIn) return <Text style={styles.leer}>Noch kein Coaching vorhanden.</Text>;
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.datum}>
        CheckIn {checkIn.sequence} vom {new Date(checkIn.checkInDate).toLocaleDateString('de-DE')}
      </Text>
      {COACHING_FELDER.map((f) => (
        <View key={f.key} style={{ marginTop: 8 }}>
          <Text style={styles.frage}>{f.titel}</Text>
          <Text style={styles.antwort}>{checkIn[f.key] || '–'}</Text>
        </View>
      ))}
      {checkIn.begruendung ? (
        <View style={{ marginTop: 8 }}>
          <Text style={styles.frage}>Begründung deiner Einschätzung:</Text>
          <Text style={[styles.antwort, styles.begruendung]}>{checkIn.begruendung}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  datum: { color: farben.textLeise, fontSize: 13 },
  frage: { fontWeight: '700', color: farben.text, fontSize: 15, marginBottom: 4 },
  antwort: { backgroundColor: farben.hellgrau, padding: 12, borderRadius: 14, color: farben.text, fontSize: 15, lineHeight: 21 },
  begruendung: { backgroundColor: '#FFF0F7', borderLeftWidth: 4, borderLeftColor: farben.primary },
  leer: { color: farben.textLeise },
});
