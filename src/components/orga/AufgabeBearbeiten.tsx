import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import {
  ausIsoTag, faelligText, kurzDatum, montagVon, neueId, plusTage, quadrant, QUADRANTEN, SPALTEN, tageBis, wochentage,
  type Aufgabe, type EigeneAufgabe, type PlanEintrag, type Spalte,
} from '../../lib/planung';
import { farben } from '../../lib/theme';
import { ABGABE_TEXT, Hinweis, Knopf, Pille, quadrantFarbe } from './gemeinsam';

export type Bearbeitung = { art: 'neu' } | { art: 'vorhanden'; aufgabe: Aufgabe };

export function AufgabeBearbeiten({ bearbeitung, heute, geraet, onSchliessen, onUebernehmen, onLoeschen, onVerwerfen }: {
  bearbeitung: Bearbeitung | null;
  heute: string;
  geraet: Geraet;
  onSchliessen: () => void;
  onUebernehmen: (id: string, eigene: Omit<EigeneAufgabe, 'erstellt'> | null, eintrag: PlanEintrag) => void;
  onLoeschen: (id: string) => void;
  onVerwerfen: (id: string, ja: boolean) => void;
}) {
  const a = bearbeitung?.art === 'vorhanden' ? bearbeitung.aufgabe : null;
  const neu = bearbeitung?.art === 'neu';
  const eigen = neu || a?.quelle === 'eigen';

  const [titel, setTitel] = useState('');
  const [notiz, setNotiz] = useState('');
  const [faellig, setFaellig] = useState<string | null>(null);
  const [spalte, setSpalte] = useState<Spalte>('geplant');
  const [wichtig, setWichtig] = useState<boolean | null>(null);
  const [dringend, setDringend] = useState<boolean | null>(null);
  const [loeschenFragen, setLoeschenFragen] = useState(false);

  useEffect(() => {
    setTitel(a?.titel ?? '');
    setNotiz(a?.notiz ?? '');
    setFaellig(a?.faellig ?? null);
    setSpalte(a?.spalte ?? 'geplant');
    setWichtig(a?.wichtig ?? null);
    setDringend(a?.dringend ?? null);
    setLoeschenFragen(false);
  }, [bearbeitung]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!bearbeitung) return null;

  const tage = faellig ? tageBis(faellig, heute) : null;
  const q = quadrant({ wichtig, dringend });
  const kannSpeichern = !eigen || titel.trim().length > 0;

  const speichern = () => {
    if (!kannSpeichern) return;
    const id = a?.id ?? neueId();
    onUebernehmen(id, eigen ? { id, titel, notiz, faellig } : null, { spalte, wichtig, dringend });
    onSchliessen();
  };

  const breit = geraet !== 'handy';
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onSchliessen}>
      <Pressable style={[styles.dunkel, !breit && { justifyContent: 'flex-end' }]} onPress={onSchliessen} accessibilityLabel="Schließen">
        <Pressable style={[styles.blatt, breit ? styles.blattBreit : styles.blattHandy]} onPress={() => {}}>
          <ScrollView contentContainerStyle={{ gap: 16, padding: 20 }} keyboardShouldPersistTaps="handled">
            <View style={styles.kopf}>
              <Text style={styles.ueberschrift}>{neu ? 'Eigene Aufgabe anlegen' : eigen ? 'Eigene Aufgabe' : 'Teams-Aufgabe'}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Schließen" onPress={onSchliessen} hitSlop={10}>
                <MaterialCommunityIcons name="close" size={24} color={farben.textLeise} />
              </Pressable>
            </View>

            {eigen ? (
              <View style={{ gap: 10 }}>
                <TextInput
                  value={titel}
                  onChangeText={setTitel}
                  placeholder="Was willst du erledigen? z. B. Lernzettel KLR schreiben"
                  placeholderTextColor="#A0A0B0"
                  style={styles.eingabe}
                  maxLength={200}
                  autoFocus={neu}
                  onSubmitEditing={speichern}
                />
                <TextInput
                  value={notiz}
                  onChangeText={setNotiz}
                  placeholder="Notiz (optional): nächster Schritt, Material, …"
                  placeholderTextColor="#A0A0B0"
                  style={[styles.eingabe, { minHeight: 64, textAlignVertical: 'top' }]}
                  multiline
                  maxLength={2000}
                />
              </View>
            ) : a ? (
              <View style={{ gap: 6 }}>
                <Text style={styles.titel}>{a.titel}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {a.klasse ? <Pille text={a.klasse} farbe="#5B5FC7" icon="microsoft-teams" /> : null}
                  {a.faellig ? <Pille text={`${faelligText(a.faellig, heute)}${a.uhrzeit ? `, ${a.uhrzeit}` : ''}`} farbe={farben.textLeise} icon="calendar-clock" /> : null}
                  {a.abgabe ? <Pille text={ABGABE_TEXT[a.abgabe].text} farbe={ABGABE_TEXT[a.abgabe].farbe} icon={ABGABE_TEXT[a.abgabe].icon} /> : null}
                </View>
                {a.webUrl ? (
                  <Knopf text="In Teams öffnen und abgeben" icon="open-in-new" art="leise" klein onPress={() => Linking.openURL(a.webUrl!)} />
                ) : null}
              </View>
            ) : null}

            {a?.bereich === 'altUeberfaellig' ? (
              <Hinweis text="Diese Aufgabe ist seit mehr als 14 Tagen überfällig. Reiche sie nach oder entscheide bewusst, sie nicht mehr zu bearbeiten." icon="alert-circle-outline" farbe={farben.rot} hintergrund="#FEF2F2" />
            ) : null}
            {a?.bereich === 'verworfen' ? (
              <Hinweis text="Du hast entschieden, diese Aufgabe nicht mehr zu bearbeiten. Sie erscheint nicht im Board, in der Matrix und im Kalender." icon="archive-outline" farbe={farben.textLeise} hintergrund={farben.hellgrau}>
                <Knopf text="Wieder aufnehmen" icon="restore" art="leise" klein onPress={() => { onVerwerfen(a.id, false); onSchliessen(); }} />
              </Hinweis>
            ) : null}

            {eigen ? (
              <Abschnitt titel="Fällig am">
                <DatumWahl wert={faellig} heute={heute} onWahl={setFaellig} />
              </Abschnitt>
            ) : null}

            <Abschnitt titel="Spalte">
              {a?.spalteFest ? (
                <Text style={styles.leise}>In Teams abgegeben, deshalb automatisch erledigt.</Text>
              ) : (
                <View style={styles.chips}>
                  {SPALTEN.map((s) => (
                    <Chip key={s.key} text={s.titel} an={spalte === s.key} onPress={() => setSpalte(s.key)} />
                  ))}
                </View>
              )}
              {!eigen && a?.abgabe === 'offen' && spalte === 'erledigt' ? (
                <Hinweis text="Achtung: In Teams ist die Aufgabe noch nicht abgegeben. Erst mit der Abgabe ist sie wirklich erledigt." icon="alert-circle-outline" farbe={farben.rot} hintergrund="#FEF2F2" />
              ) : null}
            </Abschnitt>

            <Abschnitt titel="Priorität (Eisenhower)">
              <Frage text="Ist die Aufgabe wichtig für dein Lernziel oder deine Note?" wert={wichtig} onWahl={setWichtig} ja="wichtig" nein="nicht wichtig" />
              <Frage text="Ist sie dringend, weil die Frist bald abläuft?" wert={dringend} onWahl={setDringend} ja="dringend" nein="nicht dringend" />
              {tage !== null && tage <= 2 && dringend === false ? (
                <Text style={styles.tipp}>Tipp: Die Frist ist {tage < 0 ? 'schon vorbei' : tage === 0 ? 'heute' : tage === 1 ? 'morgen' : 'übermorgen'}. Ist das wirklich nicht dringend?</Text>
              ) : null}
              {q ? (
                <View style={[styles.ergebnis, { backgroundColor: quadrantFarbe[q].zart }]}>
                  <Text style={{ fontWeight: '900', color: quadrantFarbe[q].stark }}>{q}</Text>
                  <Text style={{ fontWeight: '700', color: quadrantFarbe[q].stark, flex: 1 }}>{QUADRANTEN[q].titel}</Text>
                </View>
              ) : null}
            </Abschnitt>

            <View style={styles.fuss}>
              {eigen && !neu ? (
                loeschenFragen ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={styles.leise}>Wirklich löschen?</Text>
                    <Knopf text="Ja, löschen" art="gefahr" klein onPress={() => { onLoeschen(a!.id); onSchliessen(); }} />
                    <Knopf text="Nein" art="leise" klein onPress={() => setLoeschenFragen(false)} />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {a && a.bereich !== 'verworfen' && a.spalte !== 'erledigt' ? (
                      <Knopf text="Nicht mehr bearbeiten" icon="archive-arrow-down-outline" art="leise" klein onPress={() => { onVerwerfen(a.id, true); onSchliessen(); }} />
                    ) : null}
                    <Knopf text="Löschen" icon="delete-outline" art="gefahr" klein onPress={() => setLoeschenFragen(true)} />
                  </View>
                )
              ) : a && a.bereich !== 'verworfen' && a.abgabe === 'offen' ? (
                <Knopf text="Nicht mehr bearbeiten" icon="archive-arrow-down-outline" art="leise" klein onPress={() => { onVerwerfen(a.id, true); onSchliessen(); }} />
              ) : <View />}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Knopf text="Abbrechen" art="leise" onPress={onSchliessen} />
                <View style={{ opacity: kannSpeichern ? 1 : 0.4 }}>
                  <Knopf text={neu ? 'Anlegen' : 'Speichern'} icon="check" onPress={speichern} />
                </View>
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Abschnitt({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.abschnitt}>{titel}</Text>
      {children}
    </View>
  );
}

function Chip({ text, an, onPress, farbe = farben.primary }: { text: string; an: boolean; onPress: () => void; farbe?: string }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: an }}
      onPress={onPress}
      style={[styles.chip, an && { backgroundColor: farbe, borderColor: farbe }]}
    >
      <Text style={[styles.chipText, an && { color: farben.weiss }]}>{text}</Text>
    </Pressable>
  );
}

function Frage({ text, wert, onWahl, ja, nein }: {
  text: string;
  wert: boolean | null;
  onWahl: (w: boolean | null) => void;
  ja: string;
  nein: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.frage}>{text}</Text>
      <View style={styles.chips}>
        <Chip text={ja} an={wert === true} onPress={() => onWahl(wert === true ? null : true)} />
        <Chip text={nein} an={wert === false} onPress={() => onWahl(wert === false ? null : false)} farbe={farben.textLeise} />
      </View>
    </View>
  );
}

/** Kleine Datumswahl ohne Zusatzpaket: Schnellwahl + blätterbare Woche */
export function DatumWahl({ wert, heute, onWahl }: { wert: string | null; heute: string; onWahl: (t: string | null) => void }) {
  const [montag, setMontag] = useState(() => montagVon(wert ?? heute));
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.chips}>
        <Chip text="ohne Datum" an={wert === null} onPress={() => onWahl(null)} farbe={farben.textLeise} />
        <Chip text="heute" an={wert === heute} onPress={() => { onWahl(heute); setMontag(montagVon(heute)); }} />
        <Chip text="morgen" an={wert === plusTage(heute, 1)} onPress={() => { onWahl(plusTage(heute, 1)); setMontag(montagVon(plusTage(heute, 1))); }} />
        <Chip text="in einer Woche" an={wert === plusTage(heute, 7)} onPress={() => { onWahl(plusTage(heute, 7)); setMontag(montagVon(plusTage(heute, 7))); }} />
      </View>
      <View style={styles.woche}>
        <Pressable accessibilityRole="button" accessibilityLabel="Vorige Woche" onPress={() => setMontag(plusTage(montag, -7))} hitSlop={6}>
          <MaterialCommunityIcons name="chevron-left" size={22} color={farben.textLeise} />
        </Pressable>
        {wochentage(montag).map((t) => {
          const an = t === wert;
          const vorbei = t < heute;
          return (
            <Pressable
              key={t}
              accessibilityRole="radio"
              accessibilityState={{ checked: an }}
              accessibilityLabel={kurzDatum(t)}
              onPress={() => onWahl(t)}
              style={[styles.tag, an && { backgroundColor: farben.primary }, t === heute && !an && { borderColor: farben.primary }]}
            >
              <Text style={[styles.tagName, an && { color: farben.weiss }, vorbei && !an && { opacity: 0.4 }]}>{kurzDatum(t).slice(0, 2)}</Text>
              <Text style={[styles.tagNr, an && { color: farben.weiss }, vorbei && !an && { opacity: 0.4 }]}>{ausIsoTag(t).getDate()}</Text>
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityLabel="Nächste Woche" onPress={() => setMontag(plusTage(montag, 7))} hitSlop={6}>
          <MaterialCommunityIcons name="chevron-right" size={22} color={farben.textLeise} />
        </Pressable>
      </View>
      {wert ? <Text style={styles.leise}>{faelligText(wert, heute)} ({kurzDatum(wert)})</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dunkel: { flex: 1, backgroundColor: 'rgba(22,22,29,0.45)', alignItems: 'center', justifyContent: 'center' },
  blatt: { backgroundColor: farben.weiss, maxHeight: '92%' },
  blattBreit: { width: 520, maxWidth: '94%', borderRadius: 22 },
  blattHandy: { width: '100%', borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  kopf: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ueberschrift: { fontSize: 19, fontWeight: '800', color: farben.text },
  titel: { fontSize: 16, fontWeight: '700', color: farben.text },
  eingabe: { borderWidth: 1, borderColor: farben.rahmen, borderRadius: 12, padding: 12, fontSize: 15, color: farben.text, backgroundColor: '#FBFBFD' },
  abschnitt: { fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 0.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: farben.rahmen, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14, backgroundColor: farben.weiss },
  chipText: { fontWeight: '700', color: farben.text, fontSize: 13 },
  frage: { fontSize: 14, color: farben.text },
  tipp: { fontSize: 13, color: '#B45309' },
  ergebnis: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, padding: 10 },
  leise: { fontSize: 13, color: farben.textLeise },
  fuss: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  woche: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tag: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: 'transparent' },
  tagName: { fontSize: 11, fontWeight: '700', color: farben.textLeise },
  tagNr: { fontSize: 15, fontWeight: '800', color: farben.text },
});
