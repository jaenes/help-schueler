import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import { STRIKE_TEXT } from '../lib/texte';
import { farben } from '../lib/theme';
import type { Lernprofil } from '../lib/types';

/** Ordnungsdienste und Strike-Status – mit Text statt nur Farbe (Tooltips gibt es auf dem Handy nicht). */
export function StatusLeiste({ profil }: { profil: Lernprofil | null }) {
  if (!profil) return <Text style={styles.leise}>Kein Lernprofi-Profil gefunden.</Text>;
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.leise}>Ordnungsdienste</Text>
      <View style={styles.zeile}>
        {[profil.ordnungsdienst1, profil.ordnungsdienst2].map((erledigt, i) => (
          <View key={i} style={styles.badge} accessibilityLabel={`Ordnungsdienst ${i + 1} ${erledigt ? 'erledigt' : 'offen'}`}>
            <MaterialCommunityIcons name="ribbon" size={28} color={erledigt ? farben.primary : '#D1D5DB'} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.titel} numberOfLines={1}>Dienst {i + 1}</Text>
              <Text style={styles.leise}>{erledigt ? 'erledigt' : 'offen'}</Text>
            </View>
          </View>
        ))}
      </View>
      {profil.strike ? (
        <View style={[styles.strike, { borderColor: farben.strike[profil.strike] }]}>
          <MaterialCommunityIcons name="alert" size={22} color={farben.strike[profil.strike]} />
          <Text style={styles.strikeText}>{STRIKE_TEXT[profil.strike]}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  zeile: { flexDirection: 'row', gap: 10 },
  badge: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: farben.hellgrau, borderRadius: 16, padding: 10 },
  leise: { color: farben.textLeise, fontSize: 12 },
  titel: { color: farben.text, fontSize: 14, fontWeight: '700' },
  strike: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderRadius: 16, padding: 10 },
  strikeText: { color: farben.text, fontSize: 14, flexShrink: 1 },
});
