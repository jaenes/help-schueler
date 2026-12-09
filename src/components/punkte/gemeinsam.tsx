import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import { noteAnteil, noteText, type EintragStatus, type Skala } from '../../lib/punktekonto';
import { farben } from '../../lib/theme';

/** Rot → Grün, wie die Notenplaketten in HeLP Desk */
const STUFEN = ['#DC2626', '#EA580C', '#D97706', '#65A30D', '#16A34A'];
export function noteFarbe(note: number | null, skala: Skala): string {
  if (note == null) return farben.textLeise;
  const a = Math.max(0, Math.min(1, noteAnteil(note, skala)));
  return STUFEN[Math.min(STUFEN.length - 1, Math.floor(a * STUFEN.length))];
}

export function NotePlakette({ note, skala, gross }: { note: number | null; skala: Skala; gross?: boolean }) {
  if (skala === 'punkte') return null;
  return (
    <View style={[styles.note, { backgroundColor: noteFarbe(note, skala) }, gross && styles.noteGross]}>
      <Text style={[styles.noteText, gross && { fontSize: 22 }]}>{noteText(note, skala)}</Text>
    </View>
  );
}

export const STATUS_TEXT: Record<EintragStatus, { text: string; farbe: string; zart: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  eingereicht: { text: 'Wartet', farbe: '#B45309', zart: '#FEF3C7', icon: 'clock-outline' },
  bestaetigt: { text: 'Bestätigt', farbe: farben.gruen, zart: '#DCFCE7', icon: 'check-circle' },
  abgelehnt: { text: 'Abgelehnt', farbe: farben.rot, zart: '#FEE2E2', icon: 'close-circle-outline' },
};

export function StatusPille({ status }: { status: EintragStatus }) {
  const s = STATUS_TEXT[status];
  return (
    <View style={[styles.status, { backgroundColor: s.zart }]}>
      <MaterialCommunityIcons name={s.icon} size={13} color={s.farbe} />
      <Text style={[styles.statusText, { color: s.farbe }]}>{s.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  noteGross: { paddingHorizontal: 16, paddingVertical: 6 },
  noteText: { color: farben.weiss, fontWeight: '900', fontSize: 13 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start' },
  statusText: { fontSize: 12, fontWeight: '700' },
});
