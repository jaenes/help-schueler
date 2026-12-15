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

/** Ablagefelder (Kanban-Spalten, Matrix-Felder) für das Ziehen per Finger. */
interface Ablagefeld {
  el: HTMLElement;
  ablegen: (id: string) => void;
  setUeber?: (an: boolean) => void;
}
const ablagefelder = new Set<Ablagefeld>();

const HALTEN_MS = 300; // so lange gedrückt halten, bis die Karte am Finger hängt
const WACKELN_PX = 10; // mehr Bewegung vorher = Scrollen, kein Ziehen
const RAND_PX = 70; // nahe am Bildschirmrand scrollt die Seite mit

function scrollBehaelter(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

/**
 * Ziehen & Ablegen im Browser. Mit der Maus über HTML5-Drag & Drop (Teams, PC),
 * mit dem Finger (iPad, Tablet, Handy-Browser): kurz gedrückt halten, dann ziehen.
 * In der nativen App bleibt es bei den Pfeil-Knöpfen und dem Bearbeiten-Dialog.
 */
export function useZiehbar(id: string, aktiv = true) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !aktiv) return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el || !el.addEventListener) return;

    // --- Maus: HTML5-Drag & Drop ---
    el.draggable = true;
    const start = (e: DragEvent) => {
      e.dataTransfer?.setData('text/plain', id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      el.style.opacity = '0.5';
    };
    const ende = () => {
      el.style.opacity = '1';
    };
    // Bei Berührung kein natives Ziehen, sonst kämen sich beide Wege in die Quere
    const zeiger = (e: PointerEvent) => {
      el.draggable = e.pointerType === 'mouse';
    };

    // --- Finger: gedrückt halten, dann ziehen ---
    el.style.setProperty('-webkit-touch-callout', 'none');
    el.style.setProperty('-webkit-user-select', 'none');
    el.style.setProperty('user-select', 'none');
    let timer: ReturnType<typeof setTimeout> | undefined;
    let startX = 0;
    let startY = 0;
    let x = 0;
    let y = 0;
    let dx = 0;
    let dy = 0;
    let geist: HTMLElement | null = null;
    let feld: Ablagefeld | null = null;
    let behaelter: HTMLElement | null = null;
    let frame = 0;
    let klickSperreBis = 0;

    const feldUnter = () => {
      const unter = document.elementFromPoint(x, y);
      let neu: Ablagefeld | null = null;
      if (unter) for (const f of ablagefelder) if (f.el.contains(unter)) neu = f;
      if (neu !== feld) {
        feld?.setUeber?.(false);
        neu?.setUeber?.(true);
        feld = neu;
      }
    };
    const randScrollen = () => {
      if (!geist || !behaelter) return;
      const hoehe = window.innerHeight;
      const schritt = y < RAND_PX ? -(RAND_PX - y) / 4 : y > hoehe - RAND_PX ? (y - (hoehe - RAND_PX)) / 4 : 0;
      if (schritt) {
        behaelter.scrollTop += schritt;
        feldUnter();
      }
      frame = requestAnimationFrame(randScrollen);
    };
    const losziehen = () => {
      timer = undefined;
      const r = el.getBoundingClientRect();
      dx = x - r.left;
      dy = y - r.top;
      geist = el.cloneNode(true) as HTMLElement;
      Object.assign(geist.style, {
        position: 'fixed',
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        margin: '0',
        zIndex: '9999',
        pointerEvents: 'none',
        opacity: '0.95',
        boxShadow: '0 12px 28px rgba(0,0,0,0.25)',
        transform: 'scale(1.03) rotate(1.5deg)',
        transition: 'none',
      });
      document.body.appendChild(geist);
      el.style.opacity = '0.35';
      window.getSelection?.()?.removeAllRanges();
      behaelter = scrollBehaelter(el);
      feldUnter();
      frame = requestAnimationFrame(randScrollen);
    };
    const aufraeumen = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
      cancelAnimationFrame(frame);
      geist?.remove();
      geist = null;
      feld?.setUeber?.(false);
      el.style.opacity = '1';
    };
    const fingerAuf = (e: TouchEvent) => {
      if (e.touches.length !== 1) return aufraeumen();
      el.draggable = false;
      startX = x = e.touches[0].clientX;
      startY = y = e.touches[0].clientY;
      feld = null;
      timer = setTimeout(losziehen, HALTEN_MS);
    };
    const fingerBewegt = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      x = t.clientX;
      y = t.clientY;
      if (!geist) {
        // Vorher schon deutlich bewegt: der Finger will scrollen, nicht ziehen
        if (timer && Math.hypot(x - startX, y - startY) > WACKELN_PX) {
          clearTimeout(timer);
          timer = undefined;
        }
        return;
      }
      e.preventDefault(); // Seite nicht mitscrollen
      geist.style.left = `${x - dx}px`;
      geist.style.top = `${y - dy}px`;
      feldUnter();
    };
    const fingerAb = (e: TouchEvent) => {
      if (!geist) return aufraeumen();
      e.preventDefault(); // kein Klick hinterher, der den Dialog öffnen würde
      klickSperreBis = Date.now() + 600;
      const ziel = feld;
      aufraeumen();
      ziel?.ablegen(id);
    };
    const klick = (e: MouseEvent) => {
      if (Date.now() < klickSperreBis) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const kontextmenue = (e: Event) => {
      if (timer || geist) e.preventDefault();
    };

    el.addEventListener('dragstart', start);
    el.addEventListener('dragend', ende);
    el.addEventListener('pointerdown', zeiger);
    el.addEventListener('touchstart', fingerAuf, { passive: true });
    el.addEventListener('touchmove', fingerBewegt, { passive: false });
    el.addEventListener('touchend', fingerAb, { passive: false });
    el.addEventListener('touchcancel', aufraeumen);
    el.addEventListener('click', klick, true);
    el.addEventListener('contextmenu', kontextmenue);
    return () => {
      aufraeumen();
      el.draggable = false;
      el.removeEventListener('dragstart', start);
      el.removeEventListener('dragend', ende);
      el.removeEventListener('pointerdown', zeiger);
      el.removeEventListener('touchstart', fingerAuf);
      el.removeEventListener('touchmove', fingerBewegt);
      el.removeEventListener('touchend', fingerAb);
      el.removeEventListener('touchcancel', aufraeumen);
      el.removeEventListener('click', klick, true);
      el.removeEventListener('contextmenu', kontextmenue);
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
    const fuerFinger: Ablagefeld = { el, ablegen: (id) => cb.current(id), setUeber };
    ablagefelder.add(fuerFinger);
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
      ablagefelder.delete(fuerFinger);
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
