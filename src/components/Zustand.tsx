import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { farben } from '../lib/theme';

export function Laden() {
  return <View style={styles.mitte}><ActivityIndicator color={farben.primary} size="large" /></View>;
}

export function Fehler({ text, nochmal }: { text: string; nochmal: () => void }) {
  return (
    <View style={styles.mitte}>
      <Text style={{ color: farben.text, marginBottom: 12 }}>{text}</Text>
      <Pressable accessibilityRole="button" onPress={nochmal}><Text style={{ color: farben.primary }}>Erneut versuchen</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({ mitte: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 } });
