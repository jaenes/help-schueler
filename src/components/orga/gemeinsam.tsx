import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ReactNode, useEffect, useRef, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { QUADRANTEN, type Abgabe, type Aufgabe, type Quadrant } from '../../lib/planung';
import { farben } from '../../lib/theme';

export const quadrantFarbe: Record<Quadrant, { stark: string; zart: string }> = {
  A: { stark: '#DC2626', zart: '#FEE2E2' },
  B: { stark: '#2563EB', zart: '#DBEAFE' },
  C: { stark: '#D97706', zart: '#FEF3C7' },
  D: { stark: '#64748B', zart: '#F1F5F9' },
};

export const ABGABE_TEXT: Record<Abgabe, { text: string; farbe: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  offen: { text: 'Nicht abgegeben', farbe: farben.textLeise, icon: 'clock-outline' },
  abgegeben: { text: 'Abgegeben', farbe: farben.gruen, icon: 'check-circle' },
  zurueckgegeben: { text: 'Zurückgegeben', farbe: farben.gruen, icon: 'check-decagram' },
  befreit: { text: 'Befreit', farbe: farben.textLeise, icon: 'minus-circle-outline' },
};

export function Pille({ text, farbe, hintergrund, icon }: {
  text: string;
  farbe: string;
  hintergrund?: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
}) {
  return (
    <View style={[styles.pille, { backgroundColor: hintergrund ?? 'transparent', borderColor: hintergrund ? 'transparent' : farbe }]}>
      {icon ? <MaterialCommunityIcons name={icon} size={12} color={farbe} /> : null}
      <Text style={[styles.pilleText, { color: farbe }]} numberOfLines={1}>{text}</Text>
    </View>
  );
}

export function QuadrantPille({ q }: { q: Quadrant | null }) {
  if (!q) return <Pille text="Priorität?" farbe={farben.textLeise} icon="help-circle-outline" />;
  return <Pille text={QUADRANTEN[q].titel} farbe={quadrantFarbe[q].stark} hintergrund={quadrantFarbe[q].zart} />;
}

export function Knopf({ text, icon, onPress, art = 'primaer', klein }: {
  text: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void;
  art?: 'primaer' | 'leise' | 'gefahr';
  klein?: boolean;
}) {
  const farbe = art === 'primaer' ? farben.weiss : art === 'gefahr' ? farben.rot : farben.primary;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.knopf,
        klein && { paddingVertical: 6, paddingHorizontal: 10 },
        art === 'primaer' ? { backgroundColor: pressed ? farben.primaryDunkel : farben.primary } : { backgroundColor: pressed ? farben.hellgrau : 'transparent' },
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={klein ? 16 : 18} color={farbe} /> : null}
      <Text style={{ color: farbe, fontWeight: '700', fontSize: klein ? 13 : 14 }}>{text}</Text>
    </Pressable>
  );
}

/** Auswahl-Schalter (Segmente), z. B. Board | Prioritäten | Woche */
export function Segmente<T extends string>({ werte, aktiv, onWahl, style }: {
  werte: { key: T; titel: string; icon?: keyof typeof MaterialCommunityIcons.glyphMap; zahl?: number }[];
  aktiv: T;
  onWahl: (k: T) => void;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.segmente, style]} accessibilityRole="tablist">
      {werte.map((w) => {
        const an = w.key === aktiv;
        return (
          <Pressable
            key={w.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: an }}
            onPress={() => onWahl(w.key)}
            style={[styles.segment, an && styles.segmentAn]}
          >
            {w.icon ? <MaterialCommunityIcons name={w.icon} size={16} color={an ? farben.primary : farben.textLeise} /> : null}
            <Text style={[styles.segmentText, an && { color: farben.text }]} numberOfLines={1}>{w.titel}</Text>
            {w.zahl !== undefined ? <Text style={[styles.zahl, an && { backgroundColor: farben.primaryZart, color: farben.primary }]}>{w.zahl}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Hinweis({ text, icon = 'information-outline', farbe = '#B45309', hintergrund = '#FFFBEB', children }: {
  text: string;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  farbe?: string;
  hintergrund?: string;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.hinweis, { backgroundColor: hintergrund }]}>
      <MaterialCommunityIcons name={icon} size={18} color={farbe} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={{ color: farben.text, fontSize: 13, lineHeight: 18 }}>{text}</Text>
        {children}
      </View>
    </View>
  );
}

/**
 * Ziehen & Ablegen im Browser (Teams, PC). Auf Touch-Geräten und in der nativen App
 * bleibt es bei den Pfeil-Knöpfen und dem Bearbeiten-Dialog.
 */
export function useZiehbar(id: string, aktiv = true) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !aktiv) return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || !el.addEventListener) return;
    el.draggable = true;
    const start = (e: DragEvent) => {
      e.dataTransfer?.setData('text/plain', id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      el.style.opacity = '0.5';
    };
    const ende = () => {
      el.style.opacity = '1';
    };
    el.addEventListener('dragstart', start);
    el.addEventListener('dragend', ende);
    return () => {
      el.draggable = false;
      el.removeEventListener('dragstart', start);
      el.removeEventListener('dragend', ende);
    };
  }, [id, aktiv]);
  return ref;
}

export function useAblage(onAblegen: (id: string) => void, setUeber?: (an: boolean) => void) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const cb = useRef(onAblegen);
  cb.current = onAblegen;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || !el.addEventListener) return;
    let tiefe = 0;
    const ueber = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    };
    const rein = () => {
      tiefe++;
      setUeber?.(true);
    };
    const raus = () => {
      tiefe = Math.max(0, tiefe - 1);
      if (!tiefe) setUeber?.(false);
    };
    const ab = (e: DragEvent) => {
      e.preventDefault();
      tiefe = 0;
      setUeber?.(false);
      const id = e.dataTransfer?.getData('text/plain');
      if (id) cb.current(id);
    };
    el.addEventListener('dragover', ueber);
    el.addEventListener('dragenter', rein);
    el.addEventListener('dragleave', raus);
    el.addEventListener('drop', ab);
    return () => {
      el.removeEventListener('dragover', ueber);
      el.removeEventListener('dragenter', rein);
      el.removeEventListener('dragleave', raus);
      el.removeEventListener('drop', ab);
    };
  }, [setUeber]);
  return ref;
}

export const istFertig = (a: Aufgabe) => a.spalte === 'erledigt';

const styles = StyleSheet.create({
  pille: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  pilleText: { fontSize: 11, fontWeight: '700' },
  knopf: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14, alignSelf: 'flex-start' },
  segmente: { flexDirection: 'row', backgroundColor: '#E9E8F0', borderRadius: 14, padding: 4, gap: 4 },
  segment: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 10 },
  segmentAn: { backgroundColor: farben.weiss, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segmentText: { fontWeight: '700', color: farben.textLeise, fontSize: 13 },
  zahl: { fontSize: 11, fontWeight: '800', color: farben.textLeise, backgroundColor: '#DDDCE6', borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, overflow: 'hidden' },
  hinweis: { flexDirection: 'row', gap: 10, borderRadius: 14, padding: 12 },
});
