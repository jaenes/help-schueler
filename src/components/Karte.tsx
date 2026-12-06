import { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { farben, schatten } from '../lib/theme';

export function Karte({ titel, children, style, hervorheben }: {
  titel?: string;
  children: ReactNode;
  style?: ViewStyle;
  hervorheben?: boolean;
}) {
  return (
    <View style={[styles.karte, hervorheben && styles.hervor, style]}>
      {titel ? <Text style={styles.titel}>{titel}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  karte: { backgroundColor: farben.weiss, borderRadius: 22, padding: 18, ...schatten },
  hervor: { borderWidth: 2, borderColor: farben.primary },
  titel: { fontSize: 17, fontWeight: '800', color: farben.text, marginBottom: 10 },
});
