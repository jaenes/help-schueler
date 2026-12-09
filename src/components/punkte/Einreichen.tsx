import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import { einreichTage, KATEGORIEN, kurzDatum, pruefeEinreichung, type Challenge } from '../../lib/punktekonto';
import type { KontoDaten } from '../../lib/punktekontoGraph';
import { farben } from '../../lib/theme';
import { Hinweis, Knopf } from '../orga/gemeinsam';

/** Dialog: eine Challenge einreichen (Tag, Notiz, bei eigener Idee ein Punktevorschlag). */
export function Einreichen({ daten, challenge, heute, geraet, onSchliessen, onEinreichen }: {
  daten: KontoDaten;
  challenge: Challenge | null;
  heute: string;
  geraet: Geraet;
  onSchliessen: () => void;
  onEinreichen: (datum: string, notiz: string, ep: number | null) => Promise<void>;
}) {
  const { konto, teil, eintraege } = daten;
  const tage = useMemo(() => einreichTage(konto, teil, heute), [konto, teil, heute]);
  const [datum, setDatum] = useState('');
  const [notiz, setNotiz] = useState('');
  const [ep, setEp] = useState<number | null>(null);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [fertig, setFertig] = useState(false);

  useEffect(() => {
    setDatum(tage[0] ?? '');
    setNotiz('');
    setEp(challenge?.ep == null ? Math.min(5, konto.k.ideeMaxEp) : null);
    setFehler(null);
    setSendet(false);
    setFertig(false);
  }, [challenge]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!challenge) return null;
  const kat = KATEGORIEN[challenge.kategorie];
  const p = pruefeEinreichung(konto, eintraege, teil, { challengeId: challenge.id, datum, ep, notiz }, heute);
  const absenden = async () => {
    if (p.fehler.length || sendet) return;
    setSendet(true);
    setFehler(null);
    try {
      await onEinreichen(datum, notiz, challenge.ep == null ? ep : null);
      setFertig(true);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Einreichen hat nicht geklappt.');
    } finally {
      setSendet(false);
    }
  };

  const breit = geraet !== 'handy';
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onSchliessen}>
      <Pressable style={[styles.dunkel, !breit && { justifyContent: 'flex-end' }]} onPress={onSchliessen} accessibilityLabel="Schließen">
        <Pressable style={[styles.blatt, breit ? styles.blattBreit : styles.blattHandy]} onPress={() => {}}>
          <ScrollView contentContainerStyle={{ gap: 16, padding: 20 }} keyboardShouldPersistTaps="handled">
            <View style={styles.kopf}>
              <View style={[styles.icon, { backgroundColor: kat.zart }]}><Text style={{ fontSize: 24 }}>{challenge.icon}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.kat, { color: kat.farbe }]}>{kat.name}</Text>
                <Text style={styles.ueberschrift}>{challenge.name}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Schließen" onPress={onSchliessen} hitSlop={10}>
                <MaterialCommunityIcons name="close" size={24} color={farben.textLeise} />
              </Pressable>
            </View>

            {fertig ? (
              <View style={styles.fertig}>
                <MaterialCommunityIcons name="check-decagram" size={56} color={farben.gruen} />
                <Text style={styles.fertigTitel}>Eingereicht!</Text>
                <Text style={styles.leise}>Deine Lehrkraft bestätigt die Punkte in den nächsten Tagen. Den Stand siehst du unter „Meine Einreichungen“.</Text>
                <Knopf text="Fertig" icon="check" onPress={onSchliessen} />
              </View>
            ) : (
              <>
                {challenge.beschreibung ? <Text style={styles.text}>{challenge.beschreibung}</Text> : null}

                <View style={{ gap: 8 }}>
                  <Text style={styles.abschnitt}>An welchem Tag?</Text>
                  {tage.length ? (
                    <View style={styles.chips}>
                      {tage.map((d) => {
                        const an = d === datum;
                        return (
                          <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: an }} onPress={() => setDatum(d)} style={[styles.chip, an && styles.chipAn]}>
                            <Text style={[styles.chipText, an && { color: farben.weiss }]}>{d === heute ? 'Heute' : kurzDatum(d)}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <Text style={styles.leise}>Es gibt noch keinen Unterrichtstag, für den du einreichen kannst.</Text>
                  )}
                </View>

                {challenge.ep == null ? (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.abschnitt}>Dein Vorschlag: wie viele Punkte?</Text>
                    <View style={styles.stepper}>
                      <Pressable accessibilityRole="button" accessibilityLabel="Weniger" onPress={() => setEp((v) => Math.max(1, (v ?? 1) - 1))} style={styles.stepKnopf}>
                        <MaterialCommunityIcons name="minus" size={22} color={farben.text} />
                      </Pressable>
                      <Text style={styles.stepZahl}>{ep ?? '–'}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel="Mehr" onPress={() => setEp((v) => Math.min(konto.k.ideeMaxEp, (v ?? 0) + 1))} style={styles.stepKnopf}>
                        <MaterialCommunityIcons name="plus" size={22} color={farben.text} />
                      </Pressable>
                      <Text style={styles.leise}>höchstens {konto.k.ideeMaxEp} · deine Lehrkraft legt die Punkte fest</Text>
                    </View>
                  </View>
                ) : (
                  <View style={[styles.punkte, { backgroundColor: kat.zart }]}>
                    <Text style={[styles.punkteZahl, { color: kat.farbe }]}>+{challenge.ep}</Text>
                    <Text style={styles.leise}>Punkte, sobald deine Lehrkraft bestätigt</Text>
                  </View>
                )}

                <View style={{ gap: 8 }}>
                  <Text style={styles.abschnitt}>Was hast du gemacht?</Text>
                  <TextInput
                    value={notiz}
                    onChangeText={setNotiz}
                    placeholder="Kurz beschreiben, z. B. „Aufwärmen mit Musik angeleitet“"
                    placeholderTextColor="#A0A0B0"
                    style={styles.eingabe}
                    multiline
                    maxLength={500}
                  />
                </View>

                {p.fehler.map((f) => <Hinweis key={f} text={f} icon="alert-circle-outline" farbe={farben.rot} hintergrund="#FEF2F2" />)}
                {p.hinweise.map((h) => <Hinweis key={h} text={h} />)}
                {fehler ? <Hinweis text={fehler} icon="cloud-alert-outline" farbe={farben.rot} hintergrund="#FEF2F2" /> : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: p.fehler.length > 0 || sendet }}
                  onPress={absenden}
                  style={({ pressed }) => [styles.senden, { backgroundColor: pressed ? farben.primaryDunkel : farben.primary }, (p.fehler.length > 0 || sendet) && { opacity: 0.4 }]}
                >
                  {sendet ? <ActivityIndicator color={farben.weiss} /> : <MaterialCommunityIcons name="send" size={20} color={farben.weiss} />}
                  <Text style={styles.sendenText}>Einreichen</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dunkel: { flex: 1, backgroundColor: 'rgba(22,22,29,0.45)', alignItems: 'center', justifyContent: 'center' },
  blatt: { backgroundColor: farben.weiss, maxHeight: '92%' },
  blattBreit: { width: 520, maxWidth: '94%', borderRadius: 22 },
  blattHandy: { width: '100%', borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  kat: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  ueberschrift: { fontSize: 19, fontWeight: '800', color: farben.text },
  text: { fontSize: 15, color: farben.text, lineHeight: 21 },
  abschnitt: { fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: farben.rahmen, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14, backgroundColor: farben.weiss },
  chipAn: { backgroundColor: farben.primary, borderColor: farben.primary },
  chipText: { fontWeight: '700', color: farben.text, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  stepKnopf: { width: 44, height: 44, borderRadius: 12, backgroundColor: farben.hellgrau, alignItems: 'center', justifyContent: 'center' },
  stepZahl: { fontSize: 26, fontWeight: '900', color: farben.text, minWidth: 36, textAlign: 'center' },
  punkte: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, padding: 12 },
  punkteZahl: { fontSize: 28, fontWeight: '900' },
  eingabe: { borderWidth: 1, borderColor: farben.rahmen, borderRadius: 12, padding: 12, fontSize: 15, color: farben.text, backgroundColor: '#FBFBFD', minHeight: 80, textAlignVertical: 'top' },
  leise: { fontSize: 13, color: farben.textLeise, flexShrink: 1 },
  senden: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, paddingVertical: 15 },
  sendenText: { color: farben.weiss, fontWeight: '800', fontSize: 16 },
  fertig: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  fertigTitel: { fontSize: 22, fontWeight: '900', color: farben.text },
});
