import { StyleSheet, Text, View } from 'react-native';
import { farben } from '../lib/theme';

/** Statt Profilfoto: Initialen. Das Foto bräuchte zusätzlich Graph-Recht User.Read (Datensparsamkeit). */
export function Initialen({ name, groesse = 56 }: { name: string; groesse?: number }) {
  const kurz = name.split(/\s+/).filter(Boolean).slice(0, 2).map((t) => t[0]?.toUpperCase()).join('');
  return (
    <View style={[styles.kreis, { width: groesse, height: groesse, borderRadius: groesse / 2 }]}>
      <Text style={[styles.text, { fontSize: groesse * 0.38 }]}>{kurz}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kreis: { backgroundColor: farben.hellgrau, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: farben.primary },
  text: { color: farben.primary, fontWeight: '700' },
});
