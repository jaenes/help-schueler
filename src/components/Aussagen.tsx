import { StyleSheet, Text, View } from 'react-native';
import { AUSSAGEN, SKALA } from '../lib/texte';
import { farben } from '../lib/theme';
import { BEREICH, type CheckIn, type Kompetenz } from '../lib/types';

/** Die vier Einzelaussagen einer Kompetenz mit Wert 0–5 als Punktleiste, optional mit Startwert. */
export function Aussagen({ k, aktuell, start }: { k: Kompetenz; aktuell?: CheckIn; start?: CheckIn }) {
  const keys = [1, 2, 3, 4].map((n) => `${BEREICH[k]}_${n}`);
  const vorhanden = keys.some((key) => aktuell?.aussagen?.[key] != null);
  if (!aktuell || !vorhanden) {
    return <Text style={styles.leer}>Für diesen CheckIn sind keine Einzelaussagen gespeichert.</Text>;
  }
  const mitStart = start && start.id !== aktuell.id;
  return (
    <View style={{ gap: 14 }}>
      {keys.map((key) => {
        const wert = aktuell.aussagen[key] ?? null;
        const alt = mitStart ? (start.aussagen?.[key] ?? null) : null;
        return (
          <View key={key} style={{ gap: 6 }} accessible accessibilityLabel={`${AUSSAGEN[key]} ${wert != null ? SKALA[wert] : 'keine Angabe'}`}>
            <Text style={styles.aussage}>{AUSSAGEN[key]}</Text>
            <View style={styles.zeile}>
              <View style={styles.punkte}>
                {[0, 1, 2, 3, 4, 5].map((stufe) => (
                  <View
                    key={stufe}
                    style={[
                      styles.punkt,
                      wert != null && stufe <= wert && stufe > 0 ? styles.voll : null,
                      alt != null && stufe === alt && stufe > 0 ? styles.start : null,
                      stufe === 0 ? styles.null : null,
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.label}>{wert != null ? SKALA[wert] : '–'}</Text>
            </View>
          </View>
        );
      })}
      {mitStart ? (
        <View style={styles.legende}>
          <View style={[styles.punkt, styles.start, { width: 14, height: 14 }]} />
          <Text style={styles.legendeText}>Rahmen = dein Stand beim ersten CheckIn</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  aussage: { fontSize: 15, color: farben.text, lineHeight: 21 },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  punkte: { flexDirection: 'row', gap: 6 },
  punkt: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#E2E2E8', borderWidth: 2, borderColor: 'transparent' },
  null: { display: 'none' },
  voll: { backgroundColor: farben.primary },
  start: { borderColor: '#6B7280' },
  label: { color: farben.textLeise, fontSize: 13, fontWeight: '600' },
  legende: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendeText: { color: farben.textLeise, fontSize: 13 },
  leer: { color: farben.textLeise },
});
