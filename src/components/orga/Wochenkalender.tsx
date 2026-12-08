import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import {
  ausIsoTag, kalenderwoche, kurzDatum, langerWochentag, montagVon, nichtAbgegeben, plusTage, quadrant, wochentage,
  type Aufgabe,
} from '../../lib/planung';
import { farben } from '../../lib/theme';
import { quadrantFarbe } from './gemeinsam';

export function Wochenkalender({ aufgaben, heute, geraet, onOeffnen }: {
  aufgaben: Aufgabe[];
  heute: string;
  geraet: Geraet;
  onOeffnen: (a: Aufgabe) => void;
}) {
  const [montag, setMontag] = useState(() => montagVon(heute));
  const tage = wochentage(montag);
  const sonntag = tage[6];
  const proTag = (tag: string) => aufgaben.filter((a) => a.faellig === tag);
  const ohneDatum = aufgaben.filter((a) => !a.faellig && a.spalte !== 'erledigt').length;
  const ueberfaellig = aufgaben.filter((a) => a.faellig && a.faellig < heute && a.spalte !== 'erledigt').length;
  const diese = montag === montagVon(heute);
  const md = (t: string) => { const d = ausIsoTag(t); return `${d.getDate()}.${d.getMonth() + 1}.`; };

  return (
    <View style={{ gap: 12 }}>
      <View style={styles.navi}>
        <Pressable accessibilityRole="button" accessibilityLabel="Vorige Woche" onPress={() => setMontag(plusTage(montag, -7))} style={styles.naviKnopf}>
          <MaterialCommunityIcons name="chevron-left" size={22} color={farben.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.kw}>KW {kalenderwoche(montag)}</Text>
          <Text style={styles.zeitraum}>{md(montag)} – {md(sonntag)}{ausIsoTag(sonntag).getFullYear()}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Nächste Woche" onPress={() => setMontag(plusTage(montag, 7))} style={styles.naviKnopf}>
          <MaterialCommunityIcons name="chevron-right" size={22} color={farben.text} />
        </Pressable>
        {!diese ? (
          <Pressable accessibilityRole="button" onPress={() => setMontag(montagVon(heute))} style={styles.heuteKnopf}>
            <Text style={{ color: farben.primary, fontWeight: '700', fontSize: 13 }}>Heute</Text>
          </Pressable>
        ) : null}
      </View>

      {ueberfaellig || ohneDatum ? (
        <Text style={styles.zusatz}>
          {ueberfaellig ? `${ueberfaellig} überfällig` : ''}
          {ueberfaellig && ohneDatum ? ' · ' : ''}
          {ohneDatum ? `${ohneDatum} ohne Fälligkeit (nur im Board)` : ''}
        </Text>
      ) : null}

      {geraet === 'handy' ? (
        <View style={{ gap: 8 }}>
          {tage.map((t) => {
            const liste = proTag(t);
            const istHeute = t === heute;
            return (
              <View key={t} style={[styles.tagZeile, istHeute && styles.heute]}>
                <View style={styles.tagLinks}>
                  <Text style={[styles.tagName, istHeute && { color: farben.primary }]}>{langerWochentag(t).slice(0, 2)}</Text>
                  <Text style={[styles.tagNummer, istHeute && { color: farben.primary }]}>{ausIsoTag(t).getDate()}</Text>
                </View>
                <View style={{ flex: 1, gap: 6, justifyContent: 'center' }}>
                  {liste.length ? liste.map((a) => <Eintrag key={a.id} a={a} onPress={() => onOeffnen(a)} />) : <Text style={styles.frei}>nichts fällig</Text>}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.woche}>
          {tage.map((t, i) => {
            const liste = proTag(t);
            const istHeute = t === heute;
            return (
              <View key={t} style={[styles.tag, i >= 5 && styles.wochenende, istHeute && styles.heute]}>
                <View style={styles.tagKopf}>
                  <Text style={[styles.tagName, istHeute && { color: farben.primary }]}>{kurzDatum(t).slice(0, 2)}</Text>
                  <Text style={[styles.tagNummer, istHeute && { color: farben.primary }]}>{ausIsoTag(t).getDate()}</Text>
                </View>
                <View style={{ gap: 6 }}>
                  {liste.map((a) => <Eintrag key={a.id} a={a} onPress={() => onOeffnen(a)} />)}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Eintrag({ a, onPress }: { a: Aufgabe; onPress: () => void }) {
  const q = quadrant(a);
  const fertig = a.spalte === 'erledigt';
  const warnung = nichtAbgegeben(a);
  const f = q ? quadrantFarbe[q] : { stark: farben.textLeise, zart: farben.hellgrau };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a.titel} öffnen`}
      onPress={onPress}
      style={[styles.eintrag, { backgroundColor: fertig ? farben.hellgrau : f.zart, borderLeftColor: fertig ? farben.rahmen : f.stark }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <MaterialCommunityIcons
          name={fertig && !warnung ? 'check-circle' : a.quelle === 'teams' ? 'microsoft-teams' : 'account-edit-outline'}
          size={12}
          color={fertig && !warnung ? farben.gruen : a.quelle === 'teams' ? '#5B5FC7' : farben.primary}
        />
        {a.uhrzeit ? <Text style={styles.uhrzeit}>{a.uhrzeit}</Text> : null}
        {warnung ? <MaterialCommunityIcons name="alert-circle" size={12} color={farben.rot} /> : null}
      </View>
      <Text style={[styles.eintragTitel, fertig && !warnung && { textDecorationLine: 'line-through', color: farben.textLeise }]} numberOfLines={3}>
        {a.titel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  navi: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  naviKnopf: { width: 40, height: 40, borderRadius: 12, backgroundColor: farben.weiss, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: farben.rahmen },
  heuteKnopf: { paddingHorizontal: 12, height: 40, borderRadius: 12, borderWidth: 1, borderColor: farben.primary, justifyContent: 'center' },
  kw: { fontSize: 17, fontWeight: '800', color: farben.text },
  zeitraum: { fontSize: 12, color: farben.textLeise },
  zusatz: { fontSize: 12, color: farben.textLeise, textAlign: 'center' },
  woche: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  tag: { flex: 1, minWidth: 0, backgroundColor: farben.weiss, borderRadius: 14, padding: 8, gap: 8, minHeight: 260, borderWidth: 2, borderColor: 'transparent' },
  wochenende: { backgroundColor: '#FAFAFC' },
  heute: { borderColor: farben.primary },
  tagKopf: { alignItems: 'center', gap: 0 },
  tagName: { fontSize: 12, fontWeight: '700', color: farben.textLeise, textTransform: 'uppercase' },
  tagNummer: { fontSize: 20, fontWeight: '800', color: farben.text },
  tagZeile: { flexDirection: 'row', gap: 12, backgroundColor: farben.weiss, borderRadius: 14, padding: 10, borderWidth: 2, borderColor: 'transparent' },
  tagLinks: { width: 36, alignItems: 'center' },
  frei: { fontSize: 13, color: '#B4B4C2' },
  eintrag: { borderRadius: 8, borderLeftWidth: 4, paddingVertical: 6, paddingHorizontal: 8, gap: 2 },
  uhrzeit: { fontSize: 11, fontWeight: '700', color: farben.textLeise },
  eintragTitel: { fontSize: 12, fontWeight: '700', color: farben.text, lineHeight: 16 },
});
