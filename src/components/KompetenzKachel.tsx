import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatWert } from '../lib/lerntyp';
import { auslaufen, useStartAnimation } from '../lib/startAnimation';
import { farben, schatten } from '../lib/theme';
import type { Kompetenz } from '../lib/types';
import { KompetenzIcon } from './KompetenzIcon';
import { Ring } from './Ring';
import { Trend } from './Trend';

/** `index` staffelt die Startanimation der Kacheln. */
export function KompetenzKachel({ k, wert, delta, index = 0 }: { k: Kompetenz; wert: number | null; delta: number | null; index?: number }) {
  const farbe = farben.serie[k];
  const verzoegerung = 300 + index * 150;
  const e = auslaufen(useStartAnimation(verzoegerung, 1100));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${k}kompetenz ${formatWert(wert)} von 5. Erklärung öffnen`}
      onPress={() => router.push(`/kompetenz/${k}`)}
      style={({ pressed }) => [styles.kachel, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <Ring wert={wert} groesse={56} dicke={6} farbe={farbe} animation={verzoegerung} dauer={1100}>
        <KompetenzIcon k={k} size={22} color={farbe} />
      </Ring>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.name} numberOfLines={1}>{k}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <Text style={styles.wert}>{formatWert(wert === null ? wert : wert * e)}</Text>
          <Text style={styles.max}>/ 5</Text>
        </View>
        <Trend delta={delta} klein />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kachel: {
    flexGrow: 1, flexBasis: '40%', minWidth: 138, flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: farben.weiss, borderRadius: 22, padding: 12, ...schatten,
  },
  name: { color: farben.textLeise, fontSize: 13, fontWeight: '600' },
  wert: { color: farben.text, fontSize: 22, fontWeight: '800' },
  max: { color: farben.textLeise, fontSize: 13 },
});
