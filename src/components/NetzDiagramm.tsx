import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polygon, Text as SvgText } from 'react-native-svg';
import { formatWert, wertVon } from '../lib/lerntyp';
import { auslaufen, federn, useStartAnimation } from '../lib/startAnimation';
import { farben, svgSchrift } from '../lib/theme';
import type { CheckIn, Kompetenz } from '../lib/types';
import { KompetenzIcon } from './KompetenzIcon';

// Achsen im Uhrzeigersinn ab oben – wie das 12-Side-Polygon der Power App (A=HeLP, B=Personal, C=Fach, D=Sozial, E=Methoden)
const ACHSEN: ('HeLP' | Kompetenz)[] = ['HeLP', 'Personal', 'Fach', 'Sozial', 'Methoden'];
const MAX = 5;

function werte(ci: CheckIn): number[] {
  return ACHSEN.map((a) => (a === 'HeLP' ? ci.helpLevel : wertVon(ci, a)) ?? 0);
}

export function NetzDiagramm({ aktuell, vergleich, groesse }: {
  aktuell?: CheckIn;
  vergleich?: CheckIn; // erster CheckIn ("Evolution")
  groesse: number;
}) {
  // Startanimation: Gitter wächst, dann zieht sich das Netz mit einer Drehung auf, zuletzt springen Wert und Icons heraus
  const gitter = auslaufen(useStartAnimation(0, 700));
  const netzRoh = useStartAnimation(350, 1300);
  const netz = federn(netzRoh);
  const netzDrehung = -(1 - auslaufen(netzRoh)) * (2 * Math.PI) / 5;
  const knopf = federn(useStartAnimation(1100, 500));
  const icons = useStartAnimation(800, 600);
  const rand = 44; // Platz für Icons
  const r = groesse / 2 - rand;
  const cx = groesse / 2;
  const cy = rand + r; // obere Spitze bei y = rand (Platz für HeLP-Wert)
  const hoehe = cy + r * Math.cos(Math.PI / 5) + rand; // untere Spitzen liegen bei cos(36°)·r
  const punkt = (i: number, wert: number, drehung = 0, skala = 1) => {
    const winkel = -Math.PI / 2 + (i * 2 * Math.PI) / ACHSEN.length + drehung;
    const f = (Math.max(0, Math.min(wert, MAX)) / MAX) * skala;
    return { x: cx + r * f * Math.cos(winkel), y: cy + r * f * Math.sin(winkel) };
  };
  const polygon = (vals: number[], drehung = 0, skala = 1) =>
    vals.map((v, i) => { const p = punkt(i, v, drehung, skala); return `${p.x},${p.y}`; }).join(' ');

  return (
    <View style={{ width: groesse, height: hoehe, alignSelf: 'center' }}>
      <Svg width={groesse} height={hoehe}>
        {[1, 2, 3, 4, 5].map((ring) => (
          <Polygon key={ring} points={polygon(ACHSEN.map(() => ring), 0, gitter)} fill={ring === 5 ? '#FAFAFA' : 'none'} stroke={farben.rahmen} strokeWidth={1} />
        ))}
        {ACHSEN.map((_, i) => { const p = punkt(i, MAX, 0, gitter); return <Line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={farben.rahmen} />; })}
        {[1, 2, 3].map((v) => { const p = punkt(0, v); return <SvgText key={v} x={p.x + 4} y={p.y + 4} opacity={gitter} fontSize={10} fontFamily={svgSchrift} fill={farben.textLeise}>{v}</SvgText>; })}
        {vergleich ? <Polygon points={polygon(werte(vergleich))} fill="rgba(107,114,128,0.25)" stroke="#6B7280" strokeWidth={1.5} /> : null}
        {aktuell ? <Polygon points={polygon(werte(aktuell), netzDrehung, netz)} fill="rgba(254,0,117,0.25)" stroke={farben.primary} strokeWidth={2.5} /> : null}
      </Svg>

      {/* HeLP-Wert an der oberen Spitze, antippbar wie in der Power App */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`HeLP-Wert ${formatWert(aktuell?.helpLevel)}. Erklärung öffnen`}
        onPress={() => router.push('/kompetenz/HeLP')}
        style={[styles.score, { left: cx - 28, top: cy - r - 46, opacity: Math.min(1, knopf * 2), transform: [{ scale: knopf }] }]}
      >
        <Text style={styles.scoreText}>{formatWert(aktuell?.helpLevel)}</Text>
      </Pressable>

      {ACHSEN.slice(1).map((a, idx) => {
        const i = idx + 1;
        const winkel = -Math.PI / 2 + (i * 2 * Math.PI) / ACHSEN.length;
        const x = cx + (r + 24) * Math.cos(winkel);
        const y = cy + (r + 24) * Math.sin(winkel);
        const k = a as Kompetenz;
        return (
          <Pressable
            key={a}
            accessibilityRole="button"
            accessibilityLabel={`${k}kompetenz ${formatWert(aktuell ? wertVon(aktuell, k) : null)}. Erklärung öffnen`}
            onPress={() => router.push(`/kompetenz/${k}`)}
            style={[styles.icon, { left: x - 22, top: y - 22, opacity: icons, transform: [{ scale: 0.6 + 0.4 * auslaufen(icons) }] }]}
            hitSlop={8}
          >
            <KompetenzIcon k={k} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  score: {
    position: 'absolute', width: 56, height: 56, borderRadius: 28, backgroundColor: farben.primary,
    borderWidth: 4, borderColor: farben.weiss, alignItems: 'center', justifyContent: 'center',
  },
  scoreText: { color: farben.weiss, fontSize: 17, fontWeight: '800' },
  icon: { position: 'absolute', width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
