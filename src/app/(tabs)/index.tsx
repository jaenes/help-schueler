import { useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Coaching } from '../../components/Coaching';
import { HeldKarte } from '../../components/HeldKarte';
import { Initialen } from '../../components/Initialen';
import { Karte } from '../../components/Karte';
import { KompetenzKachel } from '../../components/KompetenzKachel';
import { MessBox } from '../../components/MessBox';
import { NetzDiagramm } from '../../components/NetzDiagramm';
import { StatusLeiste } from '../../components/StatusLeiste';
import { VerlaufDiagramm } from '../../components/VerlaufDiagramm';
import { Fehler, Laden } from '../../components/Zustand';
import { useAuth } from '../../lib/auth';
import { useDaten } from '../../lib/daten';
import { useGeraet } from '../../lib/layout';
import { ermittleLernTyp, ersterCheckIn, letzterCheckIn, trend, vorletzterCheckIn, wertVon } from '../../lib/lerntyp';
import { farben } from '../../lib/theme';
import { KOMPETENZEN } from '../../lib/types';

function begruessung() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
}

export default function Dashboard() {
  const { daten, laedt, fehler, neuLaden } = useDaten();
  const { status, abmelden } = useAuth();
  const { geraet } = useGeraet();
  const [evolution, setEvolution] = useState(false);
  const [inhalt, setInhalt] = useState(0);

  if (fehler) return <Fehler text={fehler} nochmal={neuLaden} />;
  if (!daten) return <Laden />;

  const letzter = letzterCheckIn(daten.checkIns);
  const vorher = vorletzterCheckIn(daten.checkIns);
  const erster = ersterCheckIn(daten.checkIns);
  const typ = ermittleLernTyp(letzter);
  const vorname = daten.displayName.split(' ')[0];

  // Spaltenzahl nach tatsächlich verfügbarer Breite (gemessen, ohne Seitenleiste)
  const spalten = inhalt >= 980 ? 3 : inhalt >= 620 ? 2 : 1;

  const logo = (
    <Image
      source={require('../../../assets/help-logo-quer.png')}
      style={geraet === 'handy' ? styles.logoHandy : styles.logo}
      resizeMode="contain"
      accessibilityLabel="HeLP – Empower Students"
    />
  );

  const kopf = (
    <View style={{ gap: 12 }}>
    {geraet === 'handy' && logo}
    <View style={styles.kopf}>
      <View style={{ flex: 1 }}>
        <Text style={styles.gruss}>{begruessung()}, {vorname}</Text>
        <Text style={styles.unter}>Hier ist dein Lernstand auf einen Blick.</Text>
      </View>
      {geraet !== 'handy' && logo}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={status === 'demo' ? 'Demo beenden' : 'Abmelden'}
        onPress={abmelden}
        disabled={status === 'teams'}
      >
        <Initialen name={daten.displayName} groesse={48} />
      </Pressable>
    </View>
    </View>
  );

  const held = (
    <HeldKarte
      helpLevel={letzter?.helpLevel}
      delta={trend(letzter?.helpLevel, vorher?.helpLevel)}
      typ={typ}
      anzahl={daten.checkIns.length}
      datum={letzter?.checkInDate}
    />
  );

  const kacheln = (
    <View style={styles.kacheln}>
      {KOMPETENZEN.map((k) => (
        <KompetenzKachel
          key={k}
          k={k}
          wert={letzter ? wertVon(letzter, k) : null}
          delta={letzter && vorher ? trend(wertVon(letzter, k), wertVon(vorher, k)) : null}
        />
      ))}
    </View>
  );

  const statusKarte = (
    <Karte titel="Meine Lernprofi-Bilanz">
      <StatusLeiste profil={daten.profil} />
    </Karte>
  );

  const netzKarte = (
    <Karte>
      <View style={styles.zeile}>
        <Text style={styles.kartenTitel}>Mein Kompetenznetz</Text>
        <View style={styles.zeile}>
          <Text style={styles.leise}>Evolution</Text>
          <Switch
            value={evolution}
            onValueChange={setEvolution}
            disabled={daten.checkIns.length < 2}
            trackColor={{ true: farben.primary, false: '#D9D9E3' }}
            thumbColor={farben.weiss}
            accessibilityLabel="Ersten CheckIn zum Vergleich einblenden"
          />
        </View>
      </View>
      {evolution ? <Text style={styles.leise}>Grau: dein erster CheckIn. Pink: heute.</Text> : null}
      <MessBox>
        {(b) => <NetzDiagramm aktuell={letzter} vergleich={evolution ? erster : undefined} groesse={Math.min(b, 400)} />}
      </MessBox>
    </Karte>
  );

  const verlaufKarte = (
    <Karte titel="Meine Entwicklung">
      <MessBox>{(b) => <VerlaufDiagramm checkIns={daten.checkIns} breite={b} />}</MessBox>
    </Karte>
  );

  const coachingKarte = (
    <Karte titel="Mein letzter CheckIn">
      <Coaching checkIn={letzter} />
    </Karte>
  );

  // Coaching hat auf dem Handy einen eigenen Tab, sonst ist es Teil des Dashboards
  const mitCoaching = geraet !== 'handy';
  const verteilung =
    spalten === 3
      ? [[held, kacheln, statusKarte], [netzKarte, verlaufKarte], [coachingKarte]]
      : spalten === 2
        ? [[held, kacheln, netzKarte], [statusKarte, coachingKarte, verlaufKarte]]
        : [[held, kacheln, statusKarte, netzKarte, verlaufKarte, ...(mitCoaching ? [coachingKarte] : [])]];

  return (
    <ScrollView
      contentContainerStyle={styles.seite}
      refreshControl={<RefreshControl refreshing={laedt} onRefresh={neuLaden} tintColor={farben.primary} />}
    >
      {kopf}
      <View style={styles.raster} onLayout={(e) => setInhalt(e.nativeEvent.layout.width)}>
        {verteilung.map((spalte, i) => (
          <View key={i} style={styles.spalte}>
            {spalte.map((el, j) => <View key={j}>{el}</View>)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  seite: { padding: 16, gap: 16, maxWidth: 1500, width: '100%', alignSelf: 'center' },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 },
  logo: { width: 183, height: 55, marginRight: 8 },
  logoHandy: { width: 133, height: 40 },
  gruss: { fontSize: 28, fontWeight: '900', color: farben.text },
  unter: { fontSize: 15, color: farben.textLeise, marginTop: 2 },
  raster: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  spalte: { flex: 1, gap: 16, minWidth: 0 },
  kacheln: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  zeile: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kartenTitel: { fontSize: 17, fontWeight: '800', color: farben.text },
  leise: { color: farben.textLeise, fontSize: 13 },
});
