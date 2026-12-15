import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import { quadrant, QUADRANTEN, type Aufgabe, type Quadrant } from '../../lib/planung';
import { farben } from '../../lib/theme';
import { AufgabenKarte } from './AufgabenKarte';
import { quadrantFarbe, useAblage } from './gemeinsam';

/**
 * Eisenhower-Matrix: nur offene Aufgaben (Geplant + In Arbeit).
 * Oben "Noch nicht eingeordnet", damit Schüler bewusst entscheiden statt automatisch.
 */
export function Matrix({ aufgaben, heute, geraet, onOeffnen, onPriorisieren }: {
  aufgaben: Aufgabe[];
  heute: string;
  geraet: Geraet;
  onOeffnen: (a: Aufgabe) => void;
  onPriorisieren: (id: string, wichtig: boolean, dringend: boolean) => void;
}) {
  const offen = aufgaben.filter((a) => a.spalte !== 'erledigt');
  const ohne = offen.filter((a) => quadrant(a) === null);
  const zweiSpaltig = geraet !== 'handy';

  return (
    <View style={{ gap: 14 }}>
      {ohne.length ? (
        <View style={styles.ohne}>
          <Text style={styles.ohneTitel}>Noch nicht eingeordnet ({ohne.length})</Text>
          <Text style={styles.ohneText}>
            Tippe auf eine Aufgabe und entscheide: Ist sie wichtig für dein Lernziel? Ist sie dringend, weil die Frist naht?
            {zweiSpaltig ? ' Du kannst Karten auch direkt in ein Feld ziehen – am Tablet: Karte kurz gedrückt halten, dann ziehen.' : ''}
          </Text>
          <View style={[styles.raster, zweiSpaltig && { flexDirection: 'row', flexWrap: 'wrap' }]}>
            {ohne.map((a) => (
              <View key={a.id} style={zweiSpaltig ? { width: '32%', minWidth: 220, flexGrow: 1 } : undefined}>
                <AufgabenKarte a={a} heute={heute} onOeffnen={() => onOeffnen(a)} pfeile={false} />
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={zweiSpaltig ? styles.matrix : { gap: 12 }}>
        {zweiSpaltig ? (
          <>
            <View style={styles.achseOben}>
              <Text style={[styles.achse, { flex: 1 }]}>dringend</Text>
              <Text style={[styles.achse, { flex: 1 }]}>nicht dringend</Text>
            </View>
            <View style={styles.reihe}>
              <Feld q="A" liste={offen} heute={heute} onOeffnen={onOeffnen} onPriorisieren={onPriorisieren} />
              <Feld q="B" liste={offen} heute={heute} onOeffnen={onOeffnen} onPriorisieren={onPriorisieren} />
            </View>
            <View style={styles.reihe}>
              <Feld q="C" liste={offen} heute={heute} onOeffnen={onOeffnen} onPriorisieren={onPriorisieren} />
              <Feld q="D" liste={offen} heute={heute} onOeffnen={onOeffnen} onPriorisieren={onPriorisieren} />
            </View>
          </>
        ) : (
          (['A', 'B', 'C', 'D'] as Quadrant[]).map((q) => (
            <Feld key={q} q={q} liste={offen} heute={heute} onOeffnen={onOeffnen} onPriorisieren={onPriorisieren} />
          ))
        )}
      </View>
    </View>
  );
}

function Feld({ q, liste, heute, onOeffnen, onPriorisieren }: {
  q: Quadrant;
  liste: Aufgabe[];
  heute: string;
  onOeffnen: (a: Aufgabe) => void;
  onPriorisieren: (id: string, wichtig: boolean, dringend: boolean) => void;
}) {
  const [ueber, setUeber] = useState(false);
  const info = QUADRANTEN[q];
  const ref = useAblage((id) => onPriorisieren(id, info.wichtig, info.dringend), setUeber);
  const hier = liste.filter((a) => quadrant(a) === q);
  const f = quadrantFarbe[q];
  return (
    <View ref={ref} style={[styles.feld, { backgroundColor: f.zart, borderColor: ueber ? f.stark : 'transparent' }]}>
      <View style={styles.feldKopf}>
        <Text style={[styles.buchstabe, { backgroundColor: f.stark }]}>{q}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.feldTitel, { color: f.stark }]}>{info.titel}</Text>
          <Text style={styles.feldTipp}>{info.tipp}</Text>
        </View>
        <Text style={styles.anzahl}>{hier.length}</Text>
      </View>
      {hier.length ? (
        <View style={{ gap: 8 }}>
          {hier.map((a) => <AufgabenKarte key={a.id} a={a} heute={heute} onOeffnen={() => onOeffnen(a)} pfeile={false} />)}
        </View>
      ) : (
        <Text style={styles.leer}>{q === 'D' ? 'Gut so: hier sollte wenig landen.' : 'Keine Aufgaben'}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ohne: { backgroundColor: farben.weiss, borderRadius: 18, padding: 14, gap: 8, borderWidth: 1, borderColor: farben.rahmen, borderStyle: 'dashed' },
  ohneTitel: { fontSize: 15, fontWeight: '800', color: farben.text },
  ohneText: { fontSize: 13, color: farben.textLeise, lineHeight: 18 },
  raster: { gap: 8 },
  matrix: { gap: 12 },
  achseOben: { flexDirection: 'row', gap: 12 },
  achse: { textAlign: 'center', fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 1 },
  reihe: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },
  feld: { flex: 1, minWidth: 0, borderRadius: 18, padding: 12, gap: 10, minHeight: 160, borderWidth: 2 },
  feldKopf: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  buchstabe: { color: farben.weiss, fontWeight: '900', width: 28, height: 28, borderRadius: 14, textAlign: 'center', lineHeight: 28, overflow: 'hidden' },
  feldTitel: { fontSize: 15, fontWeight: '800' },
  feldTipp: { fontSize: 12, color: farben.textLeise },
  anzahl: { fontSize: 12, fontWeight: '800', color: farben.textLeise, backgroundColor: farben.weiss, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  leer: { color: farben.textLeise, fontSize: 13, textAlign: 'center', paddingVertical: 14 },
});
