import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import { farben } from '../lib/theme';

export function ModulPlatzhalter({ titel, icon, text }: { titel: string; icon: keyof typeof MaterialCommunityIcons.glyphMap; text: string }) {
  return (
    <View style={styles.mitte}>
      <MaterialCommunityIcons name={icon} size={56} color={farben.primary} />
      <Text style={styles.titel}>{titel}</Text>
      <Text style={styles.text}>{text}</Text>
      <Text style={styles.badge}>In Vorbereitung</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  titel: { fontSize: 22, fontWeight: '800', color: farben.text },
  text: { fontSize: 15, color: farben.textLeise, textAlign: 'center', maxWidth: 420 },
  badge: { marginTop: 8, color: farben.primary, borderWidth: 1, borderColor: farben.primary, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, overflow: 'hidden' },
});
