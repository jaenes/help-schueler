import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { faelligText, kurzDatum, nichtAbgegeben, quadrant, SPALTEN, tageBis, type Aufgabe, type Spalte } from '../../lib/planung';
import { farben } from '../../lib/theme';
import { ABGABE_TEXT, Pille, quadrantFarbe, QuadrantPille, useZiehbar } from './gemeinsam';

/**
 * Eine Aufgabe als Karte. Linker Farbbalken = Eisenhower-Quadrant.
 * Pfeile verschieben in die Nachbarspalte; im Browser geht auch Ziehen (Maus, oder Finger: gedrückt halten).
 */
export function AufgabenKarte({ a, heute, onOeffnen, onVerschieben, pfeile = true }: {
  a: Aufgabe;
  heute: string;
  onOeffnen: () => void;
  onVerschieben?: (s: Spalte) => void;
  pfeile?: boolean;
}) {
  const ref = useZiehbar(a.id, !a.spalteFest);
  const q = quadrant(a);
  const fertig = a.spalte === 'erledigt';
  const index = SPALTEN.findIndex((s) => s.key === a.spalte);
  const links = !a.spalteFest && index > 0 ? SPALTEN[index - 1] : null;
  const rechts = !a.spalteFest && index < SPALTEN.length - 1 ? SPALTEN[index + 1] : null;
  const ueberfaellig = !fertig && a.faellig !== null && tageBis(a.faellig, heute) < 0;
  const bald = !fertig && a.faellig !== null && tageBis(a.faellig, heute) <= 1 && !ueberfaellig;
  const warnung = nichtAbgegeben(a);

  return (
    <View ref={ref} style={[styles.karte, { borderLeftColor: q ? quadrantFarbe[q].stark : farben.rahmen }, fertig && !warnung && styles.fertig]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${a.titel} bearbeiten`} onPress={onOeffnen} style={{ gap: 6 }}>
        <View style={styles.kopf}>
          <MaterialCommunityIcons
            name={a.quelle === 'teams' ? 'microsoft-teams' : 'account-edit-outline'}
            size={14}
            color={a.quelle === 'teams' ? '#5B5FC7' : farben.primary}
          />
          <Text style={styles.herkunft} numberOfLines={1}>{a.quelle === 'teams' ? a.klasse ?? 'Teams-Aufgabe' : 'Eigene Aufgabe'}</Text>
        </View>
        <Text style={[styles.titel, fertig && !warnung && styles.durch]} numberOfLines={3}>{a.titel}</Text>
        <View style={styles.zeile}>
          {a.faellig ? (
            <Pille
              text={fertig ? `fällig war ${kurzDatum(a.faellig)}` : `${faelligText(a.faellig, heute)}${a.uhrzeit ? `, ${a.uhrzeit}` : ''}`}
              farbe={ueberfaellig ? farben.rot : bald ? '#B45309' : farben.textLeise}
              hintergrund={ueberfaellig ? '#FEE2E2' : bald ? '#FEF3C7' : farben.hellgrau}
              icon="calendar-clock"
            />
          ) : null}
          {!fertig && a.bereich === 'aktiv' ? <QuadrantPille q={q} /> : null}
          {a.abgabe && (a.abgabe !== 'offen' || fertig) ? (
            <Pille
              text={warnung ? 'In Teams noch nicht abgegeben!' : ABGABE_TEXT[a.abgabe].text}
              farbe={warnung ? farben.rot : ABGABE_TEXT[a.abgabe].farbe}
              icon={warnung ? 'alert-circle' : ABGABE_TEXT[a.abgabe].icon}
              hintergrund={warnung ? '#FEE2E2' : undefined}
            />
          ) : null}
        </View>
      </Pressable>
      {pfeile && onVerschieben && (links || rechts) ? (
        <View style={styles.pfeile}>
          {links ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Nach ${links.titel}`} onPress={() => onVerschieben(links.key)} style={styles.pfeil} hitSlop={6}>
              <MaterialCommunityIcons name="chevron-left" size={18} color={farben.textLeise} />
              <Text style={styles.pfeilText}>{links.titel}</Text>
            </Pressable>
          ) : <View />}
          {rechts ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Nach ${rechts.titel}`} onPress={() => onVerschieben(rechts.key)} style={styles.pfeil} hitSlop={6}>
              <Text style={[styles.pfeilText, { color: farben.primary }]}>{rechts.titel}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={farben.primary} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  karte: {
    backgroundColor: farben.weiss,
    borderRadius: 14,
    borderLeftWidth: 5,
    padding: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  fertig: { opacity: 0.7 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  herkunft: { fontSize: 11, fontWeight: '700', color: farben.textLeise, flex: 1 },
  titel: { fontSize: 15, fontWeight: '700', color: farben.text, lineHeight: 20 },
  durch: { textDecorationLine: 'line-through', color: farben.textLeise },
  zeile: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pfeile: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: farben.rahmen, paddingTop: 6 },
  pfeil: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 2 },
  pfeilText: { fontSize: 12, fontWeight: '700', color: farben.textLeise },
});
