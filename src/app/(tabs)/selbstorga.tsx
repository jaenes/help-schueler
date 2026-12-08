import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ablage } from '../../components/orga/Ablage';
import { AufgabeBearbeiten, type Bearbeitung } from '../../components/orga/AufgabeBearbeiten';
import { Hinweis, Knopf, Segmente } from '../../components/orga/gemeinsam';
import { Kanban } from '../../components/orga/Kanban';
import { Matrix } from '../../components/orga/Matrix';
import { Wochenkalender } from '../../components/orga/Wochenkalender';
import { Laden } from '../../components/Zustand';
import { useGeraet } from '../../lib/layout';
import { waehleSpruch } from '../../lib/motivation';
import { isoTag, nichtAbgegeben, quadrant } from '../../lib/planung';
import { usePlanung, type SpeicherStatus, type Speicherort } from '../../lib/usePlanung';
import { farben } from '../../lib/theme';

type Ansicht = 'board' | 'matrix' | 'woche';

export default function Selbstorganisation() {
  const p = usePlanung();
  const { geraet } = useGeraet();
  const [ansicht, setAnsicht] = useState<Ansicht>('board');
  const [bearbeitung, setBearbeitung] = useState<Bearbeitung | null>(null);
  const heute = isoTag(new Date());

  // Board, Matrix, Kalender und Zähler zeigen nur aktive Aufgaben; der Rest liegt eingeklappt in der Ablage
  const aktiv = useMemo(() => p.aufgaben.filter((a) => a.bereich === 'aktiv'), [p.aufgaben]);
  const zahlen = useMemo(() => {
    const offen = aktiv.filter((a) => a.spalte !== 'erledigt');
    return {
      heute: offen.filter((a) => a.faellig === heute).length,
      // "Erledigt" geschoben, aber in Teams nicht abgegeben, zählt weiter als offen
      ueberfaellig: aktiv.filter((a) => (a.spalte !== 'erledigt' || nichtAbgegeben(a)) && a.faellig !== null && a.faellig < heute).length,
      ohnePrio: offen.filter((a) => quadrant(a) === null).length,
      sofort: offen.filter((a) => quadrant(a) === 'A').length,
    };
  }, [aktiv, heute]);

  // Bei jedem Öffnen der Seite ein neuer Spruch, passend zur Lage
  const [spruch, setSpruch] = useState<string | null>(null);
  const zahlenRef = useRef(zahlen);
  zahlenRef.current = zahlen;
  const offenRef = useRef(0);
  offenRef.current = aktiv.filter((a) => a.spalte !== 'erledigt').length;
  useFocusEffect(
    useCallback(() => {
      setSpruch(null); // nach dem Laden neu wählen, damit die Lage stimmt
    }, []),
  );
  if (spruch === null && !p.laedt) {
    setSpruch(waehleSpruch({ ...zahlenRef.current, offen: offenRef.current }));
  }

  if (p.laedt && !p.aufgaben.length) return <Laden />;

  const handy = geraet === 'handy';
  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.seite, !handy && { padding: 24 }]}
        refreshControl={<RefreshControl refreshing={p.laedt} onRefresh={p.neuLaden} tintColor={farben.primary} />}
      >
        <View style={[styles.kopf, handy && { flexDirection: 'column', alignItems: 'stretch' }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.titel}>{spruch ?? 'Selbstorganisation'}</Text>
            <SpeicherAnzeige ort={p.speicherort} status={p.speicherStatus} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, alignSelf: handy ? 'flex-start' : 'center' }}>
            <Knopf text="Aktualisieren" icon="refresh" art="leise" onPress={p.neuLaden} />
            <Knopf text="Eigene Aufgabe" icon="plus" onPress={() => setBearbeitung({ art: 'neu' })} />
          </View>
        </View>

        {p.teamsHinweis ? <Hinweis text={p.teamsHinweis} icon="microsoft-teams" /> : null}
        {p.speicherHinweis ? <Hinweis text={p.speicherHinweis} icon="microsoft-onedrive" /> : null}

        <View style={styles.kacheln}>
          <Kachel klein={handy} zahl={zahlen.ueberfaellig} text="überfällig" farbe={zahlen.ueberfaellig ? farben.rot : farben.textLeise} />
          <Kachel klein={handy} zahl={zahlen.heute} text={handy ? 'heute' : 'heute fällig'} farbe={zahlen.heute ? '#B45309' : farben.textLeise} />
          <Kachel klein={handy} zahl={zahlen.sofort} text={handy ? 'sofort' : 'sofort erledigen'} farbe={zahlen.sofort ? '#DC2626' : farben.textLeise} />
          <Kachel klein={handy} zahl={zahlen.ohnePrio} text={handy ? 'ohne Prio' : 'ohne Priorität'} farbe={zahlen.ohnePrio ? farben.primary : farben.textLeise} onPress={zahlen.ohnePrio ? () => setAnsicht('matrix') : undefined} />
        </View>

        <Segmente
          werte={[
            { key: 'board', titel: handy ? 'Board' : 'Kanban-Board', icon: 'view-column-outline' },
            { key: 'matrix', titel: handy ? 'Priorität' : 'Prioritäten', icon: 'grid-large' },
            { key: 'woche', titel: handy ? 'Woche' : 'Wochenkalender', icon: 'calendar-week' },
          ]}
          aktiv={ansicht}
          onWahl={setAnsicht}
          style={!handy ? { maxWidth: 560 } : undefined}
        />

        {ansicht === 'board' ? (
          <Kanban aufgaben={aktiv} heute={heute} geraet={geraet} onOeffnen={(a) => setBearbeitung({ art: 'vorhanden', aufgabe: a })} onVerschieben={p.verschieben} />
        ) : ansicht === 'matrix' ? (
          <Matrix
            aufgaben={aktiv}
            heute={heute}
            geraet={geraet}
            onOeffnen={(a) => setBearbeitung({ art: 'vorhanden', aufgabe: a })}
            onPriorisieren={(id, w, d) => p.priorisieren(id, w, d)}
          />
        ) : (
          <Wochenkalender aufgaben={aktiv} heute={heute} geraet={geraet} onOeffnen={(a) => setBearbeitung({ art: 'vorhanden', aufgabe: a })} />
        )}

        <Ablage aufgaben={p.aufgaben} heute={heute} onOeffnen={(a) => setBearbeitung({ art: 'vorhanden', aufgabe: a })} onVerwerfen={p.verwerfen} />

        {!p.aufgaben.length && !p.laedt ? (
          <View style={styles.leer}>
            <MaterialCommunityIcons name="calendar-check-outline" size={48} color={farben.primary} />
            <Text style={styles.leerTitel}>Noch keine Aufgaben</Text>
            <Text style={styles.leerText}>Aufgaben aus Teams erscheinen hier automatisch. Lege dir außerdem eigene Aufgaben an, zum Beispiel für deine Lernzeit.</Text>
          </View>
        ) : null}
      </ScrollView>

      <AufgabeBearbeiten
        bearbeitung={bearbeitung}
        heute={heute}
        geraet={geraet}
        onSchliessen={() => setBearbeitung(null)}
        onUebernehmen={p.uebernehmen}
        onLoeschen={p.loesche}
        onVerwerfen={p.verwerfen}
      />
    </>
  );
}

function SpeicherAnzeige({ ort, status }: { ort: Speicherort; status: SpeicherStatus }) {
  const [icon, text, farbe] =
    ort === 'demo'
      ? (['flask-outline', 'Demo: Änderungen werden nicht gespeichert', farben.textLeise] as const)
      : ort === 'lokal'
        ? (['cellphone-link', 'Nur auf diesem Gerät gespeichert', '#B45309'] as const)
        : status === 'speichert'
          ? (['cloud-sync-outline', 'Wird gespeichert …', farben.textLeise] as const)
          : status === 'fehler'
            ? (['cloud-alert-outline', 'Speichern fehlgeschlagen, vorerst auf diesem Gerät gesichert', farben.rot] as const)
            : (['microsoft-onedrive', 'Privat in deinem OneDrive gespeichert', farben.gruen] as const);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <MaterialCommunityIcons name={icon} size={16} color={farbe} />
      <Text style={{ fontSize: 13, color: farbe, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

function Kachel({ zahl, text, farbe, onPress, klein }: { zahl: number; text: string; farbe: string; onPress?: () => void; klein?: boolean }) {
  return (
    <Pressable style={[styles.kachel, klein && { flexBasis: 60, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 }]} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'}>
      <Text style={[styles.kachelZahl, { color: farbe }, klein && { fontSize: 19 }]}>{zahl}</Text>
      <Text style={styles.kachelText} numberOfLines={1}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seite: { padding: 12, gap: 14, paddingBottom: 40 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titel: { fontSize: 22, fontWeight: '800', color: farben.text },
  kacheln: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kachel: { flexGrow: 1, flexBasis: 130, backgroundColor: farben.weiss, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: farben.rahmen },
  kachelZahl: { fontSize: 24, fontWeight: '900' },
  kachelText: { fontSize: 12, fontWeight: '700', color: farben.textLeise },
  leer: { alignItems: 'center', gap: 8, padding: 24 },
  leerTitel: { fontSize: 18, fontWeight: '800', color: farben.text },
  leerText: { fontSize: 14, color: farben.textLeise, textAlign: 'center', maxWidth: 420 },
});
