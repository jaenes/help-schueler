import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Hinweis, Knopf, Segmente } from '../../components/orga/gemeinsam';
import { Einreichen } from '../../components/punkte/Einreichen';
import { NotePlakette, StatusPille, noteFarbe } from '../../components/punkte/gemeinsam';
import { Ring } from '../../components/Ring';
import { Fehler, Laden } from '../../components/Zustand';
import { useGeraet } from '../../lib/layout';
import {
  anzahlChallenge, anzahlWoche, KATEGORIEN, kurzDatum, noteText, restTermine, stand,
  type Challenge, type Kategorie,
} from '../../lib/punktekonto';
import type { KontoDaten } from '../../lib/punktekontoGraph';
import { farben, schatten } from '../../lib/theme';
import { heuteIso, usePunktekonto } from '../../lib/usePunktekonto';

export default function Punktekonto() {
  const p = usePunktekonto();
  const { geraet } = useGeraet();
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const heute = heuteIso();

  const daten = p.konten.find((k) => k.konto.id === gewaehlt) ?? p.konten[0] ?? null;

  if (p.laedt && !p.konten.length) return <Laden />;
  if (p.fehler && !p.konten.length) return <Fehler text={p.fehler} nochmal={p.neuLaden} />;

  const handy = geraet === 'handy';
  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.seite, !handy && { padding: 24 }]}
        refreshControl={<RefreshControl refreshing={p.laedt} onRefresh={p.neuLaden} tintColor={farben.primary} />}
      >
        {p.konten.length > 1 ? (
          <Segmente
            werte={p.konten.map((k) => ({ key: k.konto.id, titel: k.konto.k.thema || k.konto.kursName || k.konto.titel }))}
            aktiv={daten?.konto.id ?? ''}
            onWahl={setGewaehlt}
            style={!handy ? { maxWidth: 640 } : undefined}
          />
        ) : null}
        {p.hinweis ? <Hinweis text={p.hinweis} icon="account-check-outline" /> : null}
        {p.demo ? <Hinweis text="Demo: Einreichungen werden nicht gespeichert." icon="flask-outline" farbe={farben.textLeise} hintergrund="#EFEFF4" /> : null}

        {daten ? (
          <KontoAnsicht daten={daten} heute={heute} handy={handy} onChallenge={setChallenge} onNeuLaden={p.neuLaden} />
        ) : (
          <View style={styles.leer}>
            <MaterialCommunityIcons name="medal-outline" size={56} color={farben.primary} />
            <Text style={styles.leerTitel}>Noch kein Punktekonto</Text>
            <Text style={styles.leerText}>Sobald deine Lehrkraft ein Punktekonto für deinen Kurs startet, sammelst du hier Punkte für Challenges.</Text>
            <Knopf text="Aktualisieren" icon="refresh" art="leise" onPress={p.neuLaden} />
          </View>
        )}
      </ScrollView>

      {daten ? (
        <Einreichen
          daten={daten}
          challenge={challenge}
          heute={heute}
          geraet={geraet}
          onSchliessen={() => setChallenge(null)}
          onEinreichen={(datum, notiz, ep) => p.einreichen(daten.konto.id, { challengeId: challenge!.id, datum, notiz, ep })}
        />
      ) : null}
    </>
  );
}

function KontoAnsicht({ daten, heute, handy, onChallenge, onNeuLaden }: {
  daten: KontoDaten;
  heute: string;
  handy: boolean;
  onChallenge: (c: Challenge) => void;
  onNeuLaden: () => void;
}) {
  const { konto, teil, eintraege } = daten;
  const k = konto.k;
  const s = useMemo(() => stand(konto, eintraege, teil), [konto, eintraege, teil]);
  const rest = restTermine(konto, heute);
  const aktiv = konto.status === 'aktiv';
  const woche = anzahlWoche(eintraege, konto.id, heute);
  const oben = s.tabelle.length ? s.tabelle[s.tabelle.length - 1].min : Math.max(s.summe, 1);
  const meine = [...eintraege].sort((a, b) => b.datum.localeCompare(a.datum) || b.t - a.t);

  return (
    <>
      {/* Kontostand */}
      <View style={[styles.held, handy && { padding: 18, gap: 14 }]}>
        <Ring wert={s.summe} max={oben} groesse={handy ? 112 : 132} dicke={handy ? 11 : 13} farbe={farben.weiss} spur="rgba(255,255,255,0.28)">
          <Text style={[styles.heldZahl, handy && { fontSize: 32 }]}>{s.summe}</Text>
          <Text style={styles.heldEinheit}>Punkte</Text>
        </Ring>
        <View style={{ flex: 1, gap: 6, minWidth: 170 }}>
          <View style={styles.heldPille}><Text style={styles.heldPilleText}>{konto.kursName || 'Punktekonto'}{aktiv ? '' : ' · abgeschlossen'}</Text></View>
          <Text style={styles.heldTitel}>{k.thema || konto.titel}</Text>
          {k.skala !== 'punkte' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <View style={styles.heldNote}><Text style={[styles.heldNoteText, { color: noteFarbe(s.note, k.skala) }]}>{noteText(s.note, k.skala)}</Text></View>
              <Text style={styles.heldText}>
                {s.naechste && s.fehlen != null ? `Noch ${s.fehlen} Punkt${s.fehlen === 1 ? '' : 'e'} bis ${noteText(s.naechste.note, k.skala)}` : 'Höchste Stufe erreicht!'}
              </Text>
            </View>
          ) : null}
          <Text style={styles.heldKlein}>
            {aktiv ? `${rest ? `Noch ${rest} Termin${rest === 1 ? '' : 'e'}` : 'Letzter Termin vorbei'} · bis ${kurzDatum(konto.ende)}` : `Abgeschlossen am ${kurzDatum(konto.ende)}`}
          </Text>
        </View>
      </View>

      {/* Kennzahlen */}
      <View style={styles.kacheln}>
        <Kachel klein={handy} zahl={teil && s.erfasst ? `${Math.round(s.quote * 100)} %` : '–'} text="anwesend" unter={teil && s.erfasst ? `${s.anwesend} von ${s.erfasst}` : 'noch nicht sichtbar'} farbe={s.quote < 1 ? '#B45309' : farben.gruen} />
        <Kachel klein={handy} zahl={String(s.offen)} text="warten" unter="auf Bestätigung" farbe={s.offen ? '#B45309' : farben.textLeise} />
        {k.wochenlimit != null ? (
          <Kachel klein={handy} zahl={`${woche}/${k.wochenlimit}`} text="diese Woche" unter="eingereicht" farbe={woche >= k.wochenlimit ? farben.rot : farben.primary} />
        ) : null}
        <Kachel klein={handy} zahl={String(s.abgelehnt)} text="abgelehnt" unter="ohne Punkte" farbe={s.abgelehnt ? farben.rot : farben.textLeise} />
      </View>
      {s.quote < 1 && k.skala !== 'punkte' ? (
        <Hinweis text={`Du warst bei ${Math.round(s.quote * 100)} % der Termine da. Deshalb brauchst du für jede Stufe anteilig weniger Punkte.`} icon="information-outline" farbe={farben.primary} hintergrund={farben.primaryZart} />
      ) : null}

      {/* Challenges */}
      {aktiv ? (
        <View style={{ gap: 14 }}>
          <Text style={styles.abschnitt}>Challenges – antippen zum Einreichen</Text>
          {(Object.keys(KATEGORIEN) as Kategorie[]).map((kat) => {
            const liste = k.challenges.filter((c) => c.kategorie === kat);
            if (!liste.length) return null;
            return (
              <View key={kat} style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                  <Text style={[styles.katName, { color: KATEGORIEN[kat].farbe }]}>{KATEGORIEN[kat].name}</Text>
                  <Text style={styles.leise}>{KATEGORIEN[kat].info}</Text>
                </View>
                <View style={styles.raster}>
                  {liste.map((c) => (
                    <ChallengeKarte key={c.id} c={c} genutzt={anzahlChallenge(eintraege, konto.id, c.id)} ideeMax={k.ideeMaxEp} handy={handy} onPress={() => onChallenge(c)} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Meine Einreichungen */}
      <View style={styles.karte}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={styles.karteTitel}>Meine Einreichungen</Text>
          <Knopf text="Aktualisieren" icon="refresh" art="leise" klein onPress={onNeuLaden} />
        </View>
        {meine.length ? (
          meine.map((e, i) => {
            const c = k.challenges.find((x) => x.id === e.challengeId);
            return (
              <View key={e.id} style={[styles.eintrag, i > 0 && styles.eintragLinie]}>
                <Text style={{ fontSize: 22, width: 30, textAlign: 'center' }}>{c?.icon ?? '⭐'}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.eintragTitel}>{c?.name ?? e.titel}</Text>
                  <Text style={styles.leise}>{kurzDatum(e.datum)}{e.notiz ? ` · „${e.notiz}“` : ''}</Text>
                  {e.status === 'abgelehnt' && e.grund ? <Text style={styles.grund}>{e.grund}</Text> : null}
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={[styles.eintragEp, e.status === 'abgelehnt' && { color: farben.textLeise, textDecorationLine: 'line-through' }]}>
                    {e.ep != null ? `+${e.ep}` : '?'}
                  </Text>
                  <StatusPille status={e.status} />
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.leise}>Noch nichts eingereicht. Tippe oben auf eine Challenge.</Text>
        )}
      </View>

      {/* Notentabelle */}
      {k.skala !== 'punkte' && s.tabelle.length ? (
        <View style={styles.karte}>
          <Text style={styles.karteTitel}>So viele Punkte brauchst du{s.quote < 1 ? ' (angepasst)' : ''}</Text>
          <View style={styles.tabelle}>
            {[...s.tabelle].reverse().map((g) => {
              const hier = s.note === g.note;
              return (
                <View key={g.note} style={[styles.stufe, hier && { borderColor: noteFarbe(g.note, k.skala), backgroundColor: farben.weiss }]}>
                  <NotePlakette note={g.note} skala={k.skala} />
                  <Text style={[styles.stufeText, hier && { color: farben.text, fontWeight: '800' }]}>ab {g.min}</Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </>
  );
}

function ChallengeKarte({ c, genutzt, ideeMax, handy, onPress }: { c: Challenge; genutzt: number; ideeMax: number; handy: boolean; onPress: () => void }) {
  const kat = KATEGORIEN[c.kategorie];
  const voll = c.max != null && genutzt >= c.max;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${c.name}, ${c.ep != null ? `${c.ep} Punkte` : `bis ${ideeMax} Punkte`}${voll ? ', ausgeschöpft' : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.ch, handy && { flexBasis: '100%', maxWidth: '100%' }, { borderLeftColor: kat.farbe }, pressed && { transform: [{ scale: 0.98 }] }, voll && { opacity: 0.55 }]}
    >
      <View style={[styles.chIcon, { backgroundColor: kat.zart }]}><Text style={{ fontSize: 22 }}>{c.icon}</Text></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.chName} numberOfLines={2}>{c.name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {c.max != null ? <Text style={styles.leise}>{genutzt}/{c.max}×</Text> : null}
          {c.absprache ? <Text style={styles.absprache}>Absprache</Text> : null}
        </View>
      </View>
      <View style={[styles.chEp, { backgroundColor: kat.zart }]}>
        <Text style={[styles.chEpZahl, { color: kat.farbe }]}>{c.ep != null ? `+${c.ep}` : `≤${ideeMax}`}</Text>
      </View>
    </Pressable>
  );
}

function Kachel({ zahl, text, unter, farbe, klein }: { zahl: string; text: string; unter: string; farbe: string; klein?: boolean }) {
  return (
    <View style={[styles.kachel, klein && { flexBasis: 140, paddingHorizontal: 12, paddingVertical: 8 }]}>
      <Text style={[styles.kachelZahl, { color: farbe }, klein && { fontSize: 20 }]}>{zahl}</Text>
      <Text style={styles.kachelText} numberOfLines={1}>{text}</Text>
      <Text style={styles.kachelUnter} numberOfLines={1}>{unter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  seite: { padding: 12, gap: 14, paddingBottom: 40 },
  held: { backgroundColor: farben.primary, borderRadius: 26, padding: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  heldZahl: { color: farben.weiss, fontSize: 38, fontWeight: '900' },
  heldEinheit: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', marginTop: -2 },
  heldPille: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  heldPilleText: { color: farben.weiss, fontSize: 12, fontWeight: '700' },
  heldTitel: { color: farben.weiss, fontSize: 24, fontWeight: '900' },
  heldNote: { backgroundColor: farben.weiss, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 },
  heldNoteText: { fontSize: 18, fontWeight: '900' },
  heldText: { color: farben.weiss, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  heldKlein: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  kacheln: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kachel: { flexGrow: 1, flexBasis: 150, backgroundColor: farben.weiss, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: farben.rahmen },
  kachelZahl: { fontSize: 24, fontWeight: '900' },
  kachelText: { fontSize: 12, fontWeight: '700', color: farben.text },
  kachelUnter: { fontSize: 11, color: farben.textLeise },
  abschnitt: { fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 0.8 },
  katName: { fontSize: 15, fontWeight: '900' },
  raster: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  ch: { flexGrow: 1, flexBasis: 280, maxWidth: 440, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: farben.weiss, borderRadius: 18, padding: 12, borderLeftWidth: 4, ...schatten },
  chIcon: { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chName: { fontSize: 15, fontWeight: '800', color: farben.text },
  chEp: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, minWidth: 52, alignItems: 'center' },
  chEpZahl: { fontSize: 18, fontWeight: '900' },
  absprache: { fontSize: 11, fontWeight: '700', color: '#7C3AED', backgroundColor: '#EDE9FE', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1, overflow: 'hidden' },
  karte: { backgroundColor: farben.weiss, borderRadius: 22, padding: 18, gap: 10, ...schatten },
  karteTitel: { fontSize: 17, fontWeight: '800', color: farben.text },
  eintrag: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  eintragLinie: { borderTopWidth: 1, borderTopColor: farben.rahmen },
  eintragTitel: { fontSize: 15, fontWeight: '700', color: farben.text },
  eintragEp: { fontSize: 17, fontWeight: '900', color: farben.text },
  grund: { fontSize: 13, color: farben.rot },
  leise: { fontSize: 13, color: farben.textLeise },
  tabelle: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stufe: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: farben.hellgrau, borderRadius: 999, paddingRight: 10, padding: 3, borderWidth: 2, borderColor: 'transparent' },
  stufeText: { fontSize: 12, color: farben.textLeise, fontWeight: '600' },
  leer: { alignItems: 'center', gap: 10, padding: 32 },
  leerTitel: { fontSize: 20, fontWeight: '800', color: farben.text },
  leerText: { fontSize: 15, color: farben.textLeise, textAlign: 'center', maxWidth: 420 },
});
