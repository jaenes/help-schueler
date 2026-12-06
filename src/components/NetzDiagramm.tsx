import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polygon, Text as SvgText } from 'react-native-svg';
import { formatWert, wertVon } from '../lib/lerntyp';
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
  const rand = 44; // Platz für Icons
  const r = groesse / 2 - rand;
  const cx = groesse / 2;
  const cy = rand + r; // obere Spitze bei y = rand (Platz für HeLP-Wert)
  const hoehe = cy + r * Math.cos(Math.PI / 5) + rand; // untere Spitzen liegen bei cos(36°)·r
  const punkt = (i: number, wert: number) => {
    const winkel = -Math.PI / 2 + (i * 2 * Math.PI) / ACHSEN.length;
    const f = Math.max(0, Math.min(wert, MAX)) / MAX;
    return { x: cx + r * f * Math.cos(winkel), y: cy + r * f * Math.sin(winkel) };
  };
  const polygon = (vals: number[]) => vals.map((v, i) => { const p = punkt(i, v); return `${p.x},${p.y}`; }).join(' ');

  return (
    <View style={{ width: groesse, height: hoehe, alignSelf: 'center' }}>
      <Svg width={groesse} height={hoehe}>
        {[1, 2, 3, 4, 5].map((ring) => (
          <Polygon key={ring} points={polygon(ACHSEN.map(() => ring))} fill={ring === 5 ? '#FAFAFA' : 'none'} stroke={farben.rahmen} strokeWidth={1} />
        ))}
        {ACHSEN.map((_, i) => { const p = punkt(i, MAX); return <Line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={farben.rahmen} />; })}
        {[1, 2, 3].map((v) => { const p = punkt(0, v); return <SvgText key={v} x={p.x + 4} y={p.y + 4} fontSize={10} fontFamily={svgSchrift} fill={farben.textLeise}>{v}</SvgText>; })}
        {vergleich ? <Polygon points={polygon(werte(vergleich))} fill="rgba(107,114,128,0.25)" stroke="#6B7280" strokeWidth={1.5} /> : null}
        {aktuell ? <Polygon points={polygon(werte(aktuell))} fill="rgba(254,0,117,0.25)" stroke={farben.primary} strokeWidth={2.5} /> : null}
      </Svg>

      {/* HeLP-Wert an der oberen Spitze, antippbar wie in der Power App */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`HeLP-Wert ${formatWert(aktuell?.helpLevel)}. Erklärung öffnen`}
        onPress={() => router.push('/kompetenz/HeLP')}
        style={[styles.score, { left: cx - 28, top: cy - r - 46 }]}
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
            style={[styles.icon, { left: x - 22, top: y - 22 }]}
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
