import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Hinweis, Knopf } from '../../components/orga/gemeinsam';
import { TeilDialog } from '../../components/prozess/TeilDialog';
import { Ring } from '../../components/Ring';
import { Fehler, Laden } from '../../components/Zustand';
import { useGeraet } from '../../lib/layout';
import { stand, type Art, type PnLernaufgabe, type PnStand, type Prozessnote as Pn, type TeilStatus } from '../../lib/prozessnote';
import { farben, schatten } from '../../lib/theme';
import { useProzessnote } from '../../lib/useProzessnote';

const LILA = '#6D28D9';
const STATUS: Record<TeilStatus, { text: string; farbe: string; zart: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  gesperrt: { text: 'noch gesperrt', farbe: farben.textLeise, zart: '#EFEFF4', icon: 'lock-outline' },
  offen: { text: 'offen', farbe: '#B45309', zart: '#FEF3C7', icon: 'pencil-outline' },
  zurueckgegeben: { text: 'zurückgegeben', farbe: farben.primary, zart: farben.primaryZart, icon: 'backup-restore' },
  abgegeben: { text: 'abgeschickt', farbe: farben.gruen, zart: '#DCFCE7', icon: 'check-circle' },
};
const datum = (t: number) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });

export default function Prozessreflexion() {
  const p = useProzessnote();
  const { geraet } = useGeraet();
  const [offen, setOffen] = useState<Set<string>>(() => new Set());
  const [teil, setTeil] = useState<{ pnId: string; art: Art; laId: string } | null>(null);
  const handy = geraet === 'handy';

  // nach Fach gruppiert, aktive zuerst
  const gruppen = useMemo(() => {
    const m = new Map<string, Pn[]>();
    for (const n of p.noten) {
      const f = n.k.fach || 'Ohne Fach';
      m.set(f, [...(m.get(f) ?? []), n]);
    }
    return [...m.entries()];
  }, [p.noten]);
  const mehrere = p.noten.length > 1;
  const umschalten = (id: string) => setOffen((alt) => {
    const neu = new Set(alt);
    if (neu.has(id)) neu.delete(id); else neu.add(id);
    return neu;
  });
  const fuerTeil = p.noten.find((n) => n.id === teil?.pnId) ?? null;

  if (p.laedt && !p.noten.length) return <Laden />;
  if (p.fehler && !p.noten.length) return <Fehler text={p.fehler} nochmal={p.neuLaden} />;

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.seite, !handy && { padding: 24 }]}
        refreshControl={<RefreshControl refreshing={p.laedt} onRefresh={p.neuLaden} tintColor={farben.primary} />}
      >
        {p.demo ? <Hinweis text="Demo: Was du abschickst, wird nicht gespeichert." icon="flask-outline" farbe={farben.textLeise} hintergrund="#EFEFF4" /> : null}
        {!p.noten.length ? (
          <View style={styles.leer}>
            <MaterialCommunityIcons name="cog-sync-outline" size={56} color={farben.primary} />
            <Text style={styles.leerTitel}>Noch keine Prozessreflexion</Text>
            <Text style={styles.leerText}>Sobald deine Lehrkraft für einen HeLP-Plan die Prozessreflexion startet, vereinbarst du hier deine Ziele und reflektierst deine Lernaufgaben.</Text>
            <Knopf text="Aktualisieren" icon="refresh" art="leise" onPress={p.neuLaden} />
          </View>
        ) : (
          gruppen.map(([fach, liste]) => (
            <View key={fach} style={{ gap: 10 }}>
              {mehrere ? <Text style={styles.fach}>{fach}</Text> : null}
              {liste.map((n) => {
                const s = stand(n, p.eintraege);
                const auf = !mehrere || offen.has(n.id);
                return auf ? (
                  <Ansicht key={n.id} pn={n} s={s} handy={handy} onTeil={(art, laId = '') => setTeil({ pnId: n.id, art, laId })} onZuklappen={mehrere ? () => umschalten(n.id) : undefined} />
                ) : (
                  <Karte key={n.id} pn={n} s={s} handy={handy} onPress={() => umschalten(n.id)} />
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {fuerTeil && teil ? (
        <TeilDialog
          pn={fuerTeil}
          art={teil.art}
          laId={teil.laId}
          eintraege={p.eintraege}
          methoden={p.methoden}
          ich={p.ich}
          geraet={geraet}
          onSchliessen={() => setTeil(null)}
          onAbschicken={(inhalt, art) => p.abschicken(fuerTeil.id, art ?? teil.art, teil.laId, inhalt)}
        />
      ) : null}
    </>
  );
}

/** Zugeklappt: Fach, Thema, Fortschritt und nächster Schritt */
function Karte({ pn, s, handy, onPress }: { pn: Pn; s: PnStand; handy: boolean; onPress: () => void }) {
  const aktiv = pn.status === 'aktiv';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${pn.k.fach ? `${pn.k.fach}, ` : ''}${pn.k.thema || pn.titel}, ${s.erledigt} von ${s.gesamt} Schritten${s.naechstes ? `, als Nächstes: ${s.naechstes.text}` : ''}. Aufklappen`}
      onPress={onPress}
      style={({ pressed }) => [styles.kk, !aktiv && { opacity: 0.7 }, pressed && { transform: [{ scale: 0.99 }] }]}
    >
      <Ring wert={s.erledigt} max={s.gesamt} groesse={handy ? 54 : 62} dicke={6} farbe={farben.primary} spur={farben.primaryZart}>
        <Text style={styles.kkZahl}>{s.erledigt}/{s.gesamt}</Text>
      </Ring>
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={[styles.kkTitel, handy && { fontSize: 16 }]} numberOfLines={2}>
          {pn.k.fach ? <Text style={{ color: farben.primary }}>{pn.k.fach} · </Text> : null}
          {pn.k.thema || pn.titel}
        </Text>
        <Text style={styles.leise} numberOfLines={1}>{pn.kursName || 'Prozessreflexion'}{aktiv ? '' : ' · abgeschlossen'}</Text>
        {s.naechstes ? (
          <View style={[styles.pille, { backgroundColor: s.naechstes.text.includes('überarbeiten') ? farben.primaryZart : '#FEF3C7' }]}>
            <MaterialCommunityIcons name="arrow-right" size={13} color={s.naechstes.text.includes('überarbeiten') ? farben.primary : '#B45309'} />
            <Text style={[styles.pilleText, { color: s.naechstes.text.includes('überarbeiten') ? farben.primary : '#B45309' }]} numberOfLines={1}>{s.naechstes.text}</Text>
          </View>
        ) : null}
      </View>
      <MaterialCommunityIcons name="chevron-down" size={26} color={farben.textLeise} />
    </Pressable>
  );
}

function Ansicht({ pn, s, handy, onTeil, onZuklappen }: { pn: Pn; s: PnStand; handy: boolean; onTeil: (art: Art, laId?: string) => void; onZuklappen?: () => void }) {
  const aktiv = pn.status === 'aktiv';
  const pflicht = pn.k.lernaufgaben.filter((l) => !l.stufe), vert = pn.k.lernaufgaben.filter((l) => l.stufe);
  return (
    <>
      <View style={[styles.held, handy && { padding: 18, gap: 14 }]}>
        {onZuklappen ? <Pressable accessibilityRole="button" accessibilityLabel="Zuklappen" onPress={onZuklappen} style={styles.heldZu}><MaterialCommunityIcons name="chevron-up" size={24} color={farben.weiss} /></Pressable> : null}
        <Ring wert={s.erledigt} max={s.gesamt} groesse={handy ? 104 : 122} dicke={handy ? 10 : 12} farbe={farben.weiss} spur="rgba(255,255,255,0.28)">
          <Text style={[styles.heldZahl, handy && { fontSize: 28 }]}>{s.erledigt}/{s.gesamt}</Text>
          <Text style={styles.heldEinheit}>Schritte</Text>
        </Ring>
        <View style={{ flex: 1, gap: 6, minWidth: 170 }}>
          <View style={styles.heldPille}><Text style={styles.heldPilleText}>{pn.kursName || 'Prozessreflexion'}{aktiv ? '' : ' · abgeschlossen'}</Text></View>
          <Text style={[styles.heldTitel, onZuklappen && { paddingRight: 36 }, handy && { fontSize: 20 }]}>
            {pn.k.fach ? <Text style={{ color: 'rgba(255,255,255,0.78)' }}>{pn.k.fach} · </Text> : null}
            {pn.k.thema || pn.titel}
          </Text>
          <Text style={styles.heldText}>
            {s.reflektiert}/{s.pflicht} Lernaufgaben reflektiert{s.vertiefungen ? ` · ${s.vertiefungen} Vertiefung${s.vertiefungen === 1 ? '' : 'en'}` : ''}
          </Text>
          {s.naechstes ? (
            <Pressable accessibilityRole="button" onPress={() => onTeil(s.naechstes!.art, s.naechstes!.laId)} style={({ pressed }) => [styles.weiter, pressed && { opacity: 0.85 }]}>
              <Text style={styles.weiterText}>{s.naechstes.text}</Text>
              <MaterialCommunityIcons name="arrow-right" size={18} color={farben.primary} />
            </Pressable>
          ) : s.abschluss === 'abgegeben' ? <Text style={styles.heldText}>✓ Alles abgeschickt – stark!</Text> : null}
        </View>
      </View>

      {/* 1. Zielvereinbarung */}
      <Schritt nummer={1} titel="Zielvereinbarung" text="Welche Kompetenzen willst du vertiefen, mit welchen Methoden und Sozialformen?">
        <Zeile titel="Meine Ziele für diesen Plan" status={s.ziel} onPress={() => onTeil('ziel')} />
      </Schritt>

      {/* 2. Lernaufgaben */}
      <Schritt nummer={2} titel="Reflexion je Lernaufgabe" text={s.ziel === 'abgegeben' ? 'Hast du eine Lernaufgabe bearbeitet und abgegeben? Dann reflektiere sie hier.' : 'Erst nach der Zielvereinbarung.'}>
        {pflicht.map((l) => <LaZeile key={l.id} la={l} status={s.la[l.id]} kons={s.kons[l.id]} onPress={() => onTeil('la', l.id)} />)}
        {vert.length ? (
          <>
            <Text style={styles.unter}>Vertiefungen · freiwillig, bringen einen Bonus</Text>
            {vert.map((l) => <LaZeile key={l.id} la={l} status={s.la[l.id]} kons={s.kons[l.id]} onPress={() => onTeil('la', l.id)} />)}
          </>
        ) : null}
      </Schritt>

      {/* 3. Abschluss */}
      <Schritt nummer={3} titel="Abschlussreflexion" text={s.abschluss === 'gesperrt' ? `Sobald alle ${s.pflicht} Lernaufgaben reflektiert sind.` : 'Was hast du gelernt, was nimmst du mit – und welche Note würdest du dir geben?'}>
        <Zeile titel="Rückblick auf den ganzen Plan" status={s.abschluss} onPress={() => onTeil('abschluss')} />
      </Schritt>
    </>
  );
}

function Schritt({ nummer, titel, text, children }: { nummer: number; titel: string; text: string; children: ReactNode }) {
  return (
    <View style={styles.karte}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={styles.nr}><Text style={styles.nrText}>{nummer}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.karteTitel}>{titel}</Text>
          <Text style={styles.leise}>{text}</Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>{children}</View>
    </View>
  );
}

function StatusPille({ status }: { status: TeilStatus }) {
  const st = STATUS[status];
  return (
    <View style={[styles.pille, { backgroundColor: st.zart, marginTop: 0 }]}>
      <MaterialCommunityIcons name={st.icon} size={13} color={st.farbe} />
      <Text style={[styles.pilleText, { color: st.farbe }]}>{st.text}</Text>
    </View>
  );
}

function Zeile({ titel, status, onPress }: { titel: string; status: TeilStatus; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${titel}, ${STATUS[status].text}`} disabled={status === 'gesperrt'} onPress={onPress} style={({ pressed }) => [styles.zeile, status === 'gesperrt' && { opacity: 0.55 }, pressed && { backgroundColor: farben.hellgrau }]}>
      <Text style={styles.zeileTitel}>{titel}</Text>
      <StatusPille status={status} />
      {status !== 'gesperrt' ? <MaterialCommunityIcons name={status === 'abgegeben' ? 'eye-outline' : 'chevron-right'} size={20} color={farben.textLeise} /> : null}
    </Pressable>
  );
}

function LaZeile({ la, status, kons, onPress }: { la: PnLernaufgabe; status: TeilStatus; kons?: boolean; onPress: () => void }) {
  const v = la.stufe > 0;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Lernaufgabe ${la.nummer}: ${la.titel}, ${STATUS[status].text}`} disabled={status === 'gesperrt'} onPress={onPress} style={({ pressed }) => [styles.zeile, status === 'gesperrt' && { opacity: 0.55 }, pressed && { backgroundColor: farben.hellgrau }]}>
      <View style={[styles.laNr, v && { backgroundColor: '#EDE9FE' }]}><Text style={[styles.laNrText, v && { color: LILA }]}>{la.nummer}</Text></View>
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        <Text style={[styles.zeileTitel, { flex: 0 }]}>{la.titel}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <StatusPille status={status} />
          {kons ? (
            <View style={[styles.pille, { backgroundColor: farben.primaryZart, marginTop: 0 }]}>
              <MaterialCommunityIcons name="presentation" size={13} color={farben.primaryDunkel} />
              <Text style={[styles.pilleText, { color: farben.primaryDunkel }]}>zur Konsolidierung angemeldet</Text>
            </View>
          ) : null}
          {la.faellig ? <Text style={styles.leise}>fällig {datum(la.faellig)}</Text> : null}
        </View>
      </View>
      {status !== 'gesperrt' ? <MaterialCommunityIcons name={status === 'abgegeben' ? 'eye-outline' : 'chevron-right'} size={20} color={farben.textLeise} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seite: { padding: 12, gap: 14, paddingBottom: 40 },
  fach: { fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 4 },
  held: { backgroundColor: farben.primary, borderRadius: 26, padding: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  heldZu: { position: 'absolute', top: 14, right: 14, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  heldZahl: { color: farben.weiss, fontSize: 32, fontWeight: '900' },
  heldEinheit: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', marginTop: -2 },
  heldPille: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  heldPilleText: { color: farben.weiss, fontSize: 12, fontWeight: '700' },
  heldTitel: { color: farben.weiss, fontSize: 24, fontWeight: '900' },
  heldText: { color: farben.weiss, fontSize: 14, fontWeight: '600' },
  weiter: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: farben.weiss, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 4 },
  weiterText: { color: farben.primary, fontWeight: '800', fontSize: 14 },
  kk: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: farben.weiss, borderRadius: 22, padding: 14, borderLeftWidth: 5, borderLeftColor: farben.primary, ...schatten },
  kkZahl: { fontSize: 13, fontWeight: '900', color: farben.primary },
  kkTitel: { fontSize: 18, fontWeight: '900', color: farben.text },
  pille: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginTop: 3, maxWidth: '100%' },
  pilleText: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  karte: { backgroundColor: farben.weiss, borderRadius: 22, padding: 18, gap: 12, ...schatten },
  karteTitel: { fontSize: 17, fontWeight: '800', color: farben.text },
  nr: { width: 30, height: 30, borderRadius: 15, backgroundColor: farben.primaryZart, alignItems: 'center', justifyContent: 'center' },
  nrText: { color: farben.primary, fontWeight: '900', fontSize: 15 },
  unter: { fontSize: 12, fontWeight: '800', color: LILA, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 8 },
  zeile: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: farben.rahmen },
  zeileTitel: { fontSize: 15, fontWeight: '700', color: farben.text, flex: 1 },
  laNr: { minWidth: 34, height: 34, borderRadius: 10, backgroundColor: farben.primaryZart, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  laNrText: { color: farben.primaryDunkel, fontWeight: '900', fontSize: 13 },
  leise: { fontSize: 13, color: farben.textLeise },
  leer: { alignItems: 'center', gap: 10, padding: 32 },
  leerTitel: { fontSize: 20, fontWeight: '800', color: farben.text },
  leerText: { fontSize: 15, color: farben.textLeise, textAlign: 'center', maxWidth: 420 },
});
