import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { kompetenzBereich, saetze, woerter } from '../../lib/prozessnote';
import { farben } from '../../lib/theme';

/** Überschrift eines Abschnitts im Formular, mit optionaler Erklärung */
export function Frage({ titel, hilfe, nummer }: { titel: string; hilfe?: string; nummer?: number }) {
  return (
    <View style={{ gap: 3 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {nummer != null ? <View style={styles.nummer}><Text style={styles.nummerText}>{nummer}</Text></View> : null}
        <Text style={styles.frage}>{titel}</Text>
      </View>
      {hilfe ? <Text style={styles.hilfe}>{hilfe}</Text> : null}
    </View>
  );
}

/** Mehrzeiliges Textfeld; im Lesemodus nur der Text */
export function Textfeld({ wert, onAendern, platzhalter, lesen, zeilen = 3, saetzeMax, label }: {
  wert: string;
  onAendern: (s: string) => void;
  platzhalter?: string;
  lesen?: boolean;
  zeilen?: number;
  /** zeigt einen Hinweis, wenn mehr Sätze geschrieben wurden */
  saetzeMax?: number;
  label?: string;
}) {
  if (lesen) {
    return (
      <View style={styles.lesen}>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        <Text style={[styles.lesenText, !wert && { color: farben.textLeise }]}>{wert || '–'}</Text>
      </View>
    );
  }
  const s = saetze(wert);
  return (
    <View style={{ gap: 4 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        value={wert}
        onChangeText={onAendern}
        placeholder={platzhalter}
        placeholderTextColor="#A3A3B5"
        multiline
        textAlignVertical="top"
        accessibilityLabel={label || platzhalter}
        style={[styles.eingabe, { minHeight: 22 * zeilen + 20 }]}
      />
      {saetzeMax && s > saetzeMax ? <Text style={styles.zaehler}>{s} Sätze – versuch es in {saetzeMax} oder weniger.</Text> : wert ? <Text style={styles.zaehlerLeise}>{woerter(wert)} Wörter</Text> : null}
    </View>
  );
}

/** Auswahl-Chips (einfach oder mehrfach) */
export function Chips({ optionen, gewaehlt, onWahl, lesen, deaktiviert }: {
  optionen: { key: string; text: string; icon?: string }[];
  gewaehlt: string[];
  onWahl: (key: string) => void;
  lesen?: boolean;
  deaktiviert?: (key: string) => boolean;
}) {
  const liste = lesen ? optionen.filter((o) => gewaehlt.includes(o.key)) : optionen;
  if (lesen && !liste.length) return <Text style={styles.hilfe}>–</Text>;
  return (
    <View style={styles.chips}>
      {liste.map((o) => {
        const an = gewaehlt.includes(o.key), aus = !an && deaktiviert?.(o.key);
        return (
          <Pressable
            key={o.key}
            disabled={lesen || aus}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: an, disabled: lesen || aus }}
            onPress={() => onWahl(o.key)}
            style={({ pressed }) => [styles.chip, an && styles.chipAn, aus && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.97 }] }]}
          >
            {o.icon ? <Text style={{ fontSize: 14 }}>{o.icon}</Text> : null}
            <Text style={[styles.chipText, an && { color: farben.primaryDunkel }]}>{o.text}</Text>
            {an && !lesen ? <MaterialCommunityIcons name="check" size={14} color={farben.primary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Kompetenzcode als farbige Kachel wie auf dem Plakat */
export function KompetenzKnopf({ code, an, onPress, aus, gross }: { code: string; an?: boolean; onPress?: () => void; aus?: boolean; gross?: boolean }) {
  const b = kompetenzBereich(code);
  return (
    <Pressable
      disabled={!onPress || aus}
      accessibilityRole={onPress ? 'checkbox' : undefined}
      accessibilityState={onPress ? { checked: !!an, disabled: aus } : undefined}
      accessibilityLabel={`${b.name}kompetenz ${code}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.kk,
        gross && { minWidth: 58, paddingVertical: 9 },
        { backgroundColor: an ? b.farbe : b.zart, borderColor: b.farbe },
        aus && { opacity: 0.3 },
        pressed && { transform: [{ scale: 0.95 }] },
      ]}
    >
      <Text style={[styles.kkText, { color: an ? farben.weiss : b.farbe }, gross && { fontSize: 16 }]}>{code}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frage: { fontSize: 16, fontWeight: '800', color: farben.text, flexShrink: 1 },
  hilfe: { fontSize: 13, color: farben.textLeise, lineHeight: 18 },
  nummer: { width: 24, height: 24, borderRadius: 12, backgroundColor: farben.primaryZart, alignItems: 'center', justifyContent: 'center' },
  nummerText: { color: farben.primary, fontWeight: '900', fontSize: 13 },
  label: { fontSize: 12, fontWeight: '700', color: farben.textLeise },
  eingabe: { borderWidth: 1, borderColor: farben.rahmen, borderRadius: 14, padding: 12, fontSize: 15, color: farben.text, backgroundColor: farben.weiss, lineHeight: 21 },
  lesen: { gap: 3, backgroundColor: farben.hellgrau, borderRadius: 14, padding: 12 },
  lesenText: { fontSize: 15, color: farben.text, lineHeight: 21 },
  zaehler: { fontSize: 12, color: '#B45309', fontWeight: '600' },
  zaehlerLeise: { fontSize: 11, color: farben.textLeise, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: farben.hellgrau, borderWidth: 1.5, borderColor: 'transparent' },
  chipAn: { backgroundColor: farben.primaryZart, borderColor: farben.primary },
  chipText: { fontSize: 13.5, fontWeight: '600', color: farben.text, flexShrink: 1 },
  kk: { minWidth: 44, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6, alignItems: 'center', borderWidth: 1.5 },
  kkText: { fontWeight: '900', fontSize: 13 },
});
