import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { wertVon } from '../lib/lerntyp';
import { auslaufen, federn, useStartAnimation } from '../lib/startAnimation';
import { farben, svgSchrift } from '../lib/theme';
import type { CheckIn, Kompetenz } from '../lib/types';

const SERIEN: Kompetenz[] = ['Fach', 'Methoden', 'Personal', 'Sozial'];

export function VerlaufDiagramm({ checkIns, breite }: { checkIns: CheckIn[]; breite: number }) {
  const [aus, setAus] = useState<Set<Kompetenz>>(new Set());
  // Startanimation: die Linien zeichnen sich nacheinander von links nach rechts ein
  const fortschritt: Record<Kompetenz, number> = {
    Fach: useStartAnimation(500, 1400),
    Methoden: useStartAnimation(650, 1400),
    Personal: useStartAnimation(800, 1400),
    Sozial: useStartAnimation(950, 1400),
  };
  const hoehe = 200;
  const links = 28, rechts = 12, oben = 10, unten = 26;
  const w = breite - links - rechts;
  const h = hoehe - oben - unten;
  const x = (i: number) => links + (checkIns.length <= 1 ? w / 2 : (i * w) / (checkIns.length - 1));
  const y = (v: number) => oben + h - (Math.max(0, Math.min(v, 5)) / 5) * h;

  if (checkIns.length === 0) return <Text style={styles.leer}>Noch keine CheckIns vorhanden.</Text>;

  return (
    <View>
      <Svg width={breite} height={hoehe}>
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <Line key={v} x1={links} x2={breite - rechts} y1={y(v)} y2={y(v)} stroke={farben.rahmen} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <SvgText key={`l${v}`} x={links - 8} y={y(v) + 4} fontSize={10} fontFamily={svgSchrift} fill={farben.textLeise} textAnchor="end">{v}</SvgText>
        ))}
        {checkIns.map((c, i) => (
          <SvgText key={c.id} x={x(i)} y={hoehe - 6} fontSize={10} fontFamily={svgSchrift} fill={farben.textLeise} textAnchor="middle">CI {c.sequence}</SvgText>
        ))}
        {SERIEN.filter((s) => !aus.has(s)).map((s) => {
          const pts = checkIns
            .map((c, i) => ({ i, v: wertVon(c, s) }))
            .filter((p): p is { i: number; v: number } => p.v !== null);
          // bis wohin (als CheckIn-Index) die Linie schon gezeichnet ist
          const bis = auslaufen(fortschritt[s]) * Math.max(checkIns.length - 1, 0);
          const linie: { x: number; y: number }[] = [];
          pts.forEach((p, k) => {
            if (p.i <= bis) { linie.push({ x: x(p.i), y: y(p.v) }); return; }
            const vor = pts[k - 1];
            if (vor && vor.i < bis) {
              const f = (bis - vor.i) / (p.i - vor.i);
              linie.push({ x: x(vor.i + f * (p.i - vor.i)), y: y(vor.v + f * (p.v - vor.v)) });
            }
          });
          // Punkte springen heraus, sobald die Linie sie erreicht
          const groesse = (i: number) => 3.5 * federn(Math.max(0, Math.min(1, (bis - i) * 2.5 + (fortschritt[s] >= 1 ? 1 : 0))));
          return (
            <G key={s}>
              {linie.length > 1 ? <Polyline points={linie.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={farben.serie[s]} strokeWidth={2} /> : null}
              {pts.filter((p) => p.i <= bis).map((p) => <Circle key={p.i} cx={x(p.i)} cy={y(p.v)} r={groesse(p.i)} fill={farben.weiss} stroke={farben.serie[s]} strokeWidth={2} />)}
            </G>
          );
        })}
      </Svg>
      <View style={styles.legende}>
        {SERIEN.map((s) => {
          const aktiv = !aus.has(s);
          return (
            <Pressable
              key={s}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: aktiv }}
              accessibilityLabel={`${s}kompetenz anzeigen`}
              onPress={() => setAus((alt) => { const n = new Set(alt); n.has(s) ? n.delete(s) : n.add(s); return n; })}
              style={[styles.eintrag, !aktiv && { opacity: 0.4 }]}
            >
              <View style={[styles.punkt, { backgroundColor: farben.serie[s] }]} />
              <Text style={styles.label}>{s}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legende: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  eintrag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  punkt: { width: 12, height: 12, borderRadius: 6 },
  label: { fontSize: 13, color: farben.text },
  leer: { color: farben.textLeise },
});
