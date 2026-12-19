import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import {
  aktuell, alleKompetenzen, alsAbschluss, alsAnmeldung, hatRaster, leseAnmeldung, OHNE_RASTER, pruefeAnmeldung, ZUSTIMMUNG, type Zustimmung, alsReflexion, alsZiel, KOMPETENZBEREICHE, leererAbschluss, leereReflexion, leeresZiel,
  METHODE_PLAN, METHODE_SONSTIGES, METHODEN_GRUPPEN, offeneRueckgabe, pruefeAbschluss, pruefeReflexion, pruefeZiel, selbstnoteText, SOZIALFORMEN,
  type Abschluss, type Art, type Eintrag, type Inhalt, type LaReflexion, type Methode, type Prozessnote, type Sozialform, type Ziel,
} from '../../lib/prozessnote';
import { ladeEntwurf, speichereEntwurf } from '../../lib/useProzessnote';
import { isoTag, kurzDatum } from '../../lib/planung';
import { DatumWahl } from '../orga/AufgabeBearbeiten';
import { farben } from '../../lib/theme';
import { Hinweis } from '../orga/gemeinsam';
import { Chips, Frage, KompetenzKnopf, Textfeld } from './Felder';

const TITEL: Record<Art, string> = { ziel: 'Zielvereinbarung', la: 'Reflexion', abschluss: 'Abschlussreflexion', kons: 'Konsolidierung' };

/**
 * Ein Teil der Prozessnote: ausfüllen (mit Entwurf auf dem Gerät) oder – wenn abgeschickt – nur ansehen.
 * Zurückgegebene Teile werden mit dem alten Inhalt vorbelegt und neu abgeschickt.
 */
export function TeilDialog({ pn, art, laId, eintraege, methoden, ich, geraet, onSchliessen, onAbschicken }: {
  pn: Prozessnote;
  art: Art;
  laId: string;
  eintraege: Eintrag[];
  methoden: Methode[];
  ich: string;
  geraet: Geraet;
  onSchliessen: () => void;
  /** art 'kons': Anmeldung zur Konsolidierung statt der Reflexion */
  onAbschicken: (inhalt: Inhalt, art?: Art) => Promise<void>;
}) {
  const eig = useMemo(() => eintraege.filter((e) => e.pnId === pn.id), [eintraege, pn.id]);
  const fertig = aktuell(eig, art, laId);
  const zurueck = offeneRueckgabe(eig, art, laId);
  const lesen = !!fertig || pn.status !== 'aktiv';
  const la = pn.k.lernaufgaben.find((l) => l.id === laId);

  const start = (): Inhalt => {
    const quelle = fertig?.inhalt ?? ladeEntwurf<Record<string, unknown>>(ich, pn.id, art, laId) ?? zurueck?.inhalt ?? null;
    if (art === 'ziel') return quelle ? alsZiel(quelle) : leeresZiel();
    if (art === 'la') return quelle ? alsReflexion(quelle) : leereReflexion();
    return quelle ? alsAbschluss(quelle) : leererAbschluss();
  };
  const [inhalt, setInhalt] = useState<Inhalt>(start);
  const [sicher, setSicher] = useState(false);
  const [sendet, setSendet] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [gesendet, setGesendet] = useState(false);
  const [versucht, setVersucht] = useState(false);
  // Anmeldung zur Konsolidierung: eigener Eintrag (Art „kons“) vor der Reflexion; die Reflexion bleibt danach als Entwurf offen
  const konsDa = art === 'la' ? aktuell(eig, 'kons', laId) : null;
  const konsZurueck = art === 'la' && !konsDa ? offeneRueckgabe(eig, 'kons', laId) : null;
  const [anmelden, setAnmelden] = useState(false);
  const kons = art === 'la' && anmelden && !konsDa && !lesen;
  const [angemeldet, setAngemeldet] = useState(false);
  const [wann, setWann] = useState<string | null>(null);
  const heute = isoTag(new Date());

  // Entwurf bei jeder Änderung auf dem Gerät halten
  useEffect(() => {
    if (!lesen && !gesendet) speichereEntwurf(ich, pn.id, art, laId, inhalt);
  }, [inhalt, lesen, gesendet, ich, pn.id, art, laId]);

  const probleme = lesen ? [] : kons ? pruefeAnmeldung(inhalt as LaReflexion, wann ?? '', heute, methoden) : art === 'ziel' ? pruefeZiel(inhalt as Ziel, pn.k) : art === 'la' ? pruefeReflexion(inhalt as LaReflexion) : pruefeAbschluss(inhalt as Abschluss, pn.k.skala);
  const setze = <T extends Inhalt>(patch: Partial<T>) => { setInhalt((alt) => ({ ...(alt as T), ...patch })); setSicher(false); };

  const absenden = async () => {
    setVersucht(true);
    if (probleme.length || sendet) return;
    if (!sicher) return setSicher(true);
    setSendet(true);
    setFehler(null);
    try {
      if (kons) {
        await onAbschicken(alsAnmeldung(inhalt as LaReflexion, wann ?? ''), 'kons');
        setAngemeldet(true);
        setAnmelden(false);
        setVersucht(false);
      } else {
        await onAbschicken(inhalt);
        setGesendet(true);
      }
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Abschicken hat nicht geklappt.');
    } finally {
      setSendet(false);
      setSicher(false);
    }
  };

  const breit = geraet !== 'handy';
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onSchliessen}>
      <Pressable style={[styles.dunkel, !breit && { justifyContent: 'flex-end' }]} onPress={onSchliessen} accessibilityLabel="Schließen">
        <Pressable style={[styles.blatt, breit ? styles.blattBreit : styles.blattHandy]} onPress={() => {}}>
          <View style={styles.kopf}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.ober}>{pn.k.fach ? `${pn.k.fach} · ` : ''}{pn.k.thema || pn.titel}</Text>
              <Text style={styles.ueberschrift}>{art === 'la' && la ? `${kons ? 'Zur Konsolidierung anmelden' : TITEL.la} · LA ${la.nummer}` : TITEL[art]}</Text>
            </View>
            {fertig ? <View style={styles.fest}><MaterialCommunityIcons name="lock-check-outline" size={14} color={farben.gruen} /><Text style={styles.festText}>abgeschickt</Text></View> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Schließen" onPress={onSchliessen} hitSlop={10}>
              <MaterialCommunityIcons name="close" size={24} color={farben.textLeise} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ gap: 18, padding: 20, paddingTop: 4 }} keyboardShouldPersistTaps="handled">
            {angemeldet ? (
              <View style={styles.fertig}>
                <MaterialCommunityIcons name="presentation" size={56} color={farben.primary} />
                <Text style={styles.fertigTitel}>Angemeldet!</Text>
                <Text style={[styles.leise, { textAlign: 'center' }]}>{`Du bist zur Konsolidierung von LA ${la?.nummer ?? ''} angemeldet. Deine Lehrkraft sieht das in HeLP Desk.${(inhalt as LaReflexion).sozialform !== 'EA' ? ' Denk dran: Alle aus deinem Team müssen sich selbst anmelden.' : ''} Deine Reflexion schreibst du später – was du schon eingetragen hast, bleibt als Entwurf.`}</Text>
                <Pressable accessibilityRole="button" onPress={() => setAngemeldet(false)} style={[styles.senden, { alignSelf: 'stretch' }]}><Text style={styles.sendenText}>Weiter zur Reflexion</Text></Pressable>
                <Pressable accessibilityRole="button" onPress={onSchliessen} style={{ paddingVertical: 8 }}><Text style={styles.rasterKnopfText}>Schließen</Text></Pressable>
              </View>
            ) : gesendet ? (
              <View style={styles.fertig}>
                <MaterialCommunityIcons name="check-decagram" size={56} color={farben.gruen} />
                <Text style={styles.fertigTitel}>Abgeschickt!</Text>
                <Text style={styles.leise}>{art === 'ziel' ? 'Deine Zielvereinbarung steht. Jetzt kannst du deine Lernaufgaben reflektieren, sobald du sie bearbeitet hast.' : art === 'la' ? 'Gut gemacht. Deine Reflexion ist festgeschrieben – ansehen kannst du sie jederzeit.' : 'Geschafft! Deine Lehrkraft sieht jetzt deinen ganzen Lernprozess.'}</Text>
                <Pressable accessibilityRole="button" onPress={onSchliessen} style={[styles.senden, { alignSelf: 'stretch' }]}><Text style={styles.sendenText}>Fertig</Text></Pressable>
              </View>
            ) : (
              <>
                {zurueck && !fertig ? (
                  <Hinweis text={`Deine Lehrkraft hat diesen Teil zurückgegeben${zurueck.rueck ? `: „${zurueck.rueck}“` : '.'} Überarbeite ihn und schick ihn neu ab.`} icon="backup-restore" farbe={farben.primary} hintergrund={farben.primaryZart} />
                ) : null}
                {kons ? (
                  <Hinweis text="Mit der Anmeldung schickst du nur Methode, Sozialform und dein Team ab. Die Reflexion schreibst du später – sie bleibt hier als Entwurf." icon="presentation" farbe={farben.primaryDunkel} hintergrund={farben.primaryZart} />
                ) : !lesen && !zurueck ? (
                  <Hinweis text="Dein Entwurf bleibt auf diesem Gerät, bis du abschickst. Danach kannst du nichts mehr ändern, nur noch ansehen." icon="content-save-outline" farbe={farben.textLeise} hintergrund="#F4F4F7" />
                ) : null}
                {pn.status !== 'aktiv' && !fertig ? <Hinweis text="Diese Prozessreflexion ist abgeschlossen." icon="lock-outline" /> : null}

                {art === 'ziel' ? <ZielForm pn={pn} z={inhalt as Ziel} setze={setze} methoden={methoden} lesen={lesen} /> : null}
                {art === 'la' && la ? (
                  <>
                    {konsDa ? <KonsFest a={konsDa} /> : !lesen && pn.status === 'aktiv' ? (
                      <>
                        {konsZurueck ? <Hinweis text={`Deine Lehrkraft hat deine Anmeldung zur Konsolidierung zurückgegeben${konsZurueck.rueck ? `: „${konsZurueck.rueck}“` : '.'} Du kannst dich neu anmelden.`} icon="backup-restore" farbe={farben.primary} hintergrund={farben.primaryZart} /> : null}
                        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: anmelden }} onPress={() => { setAnmelden((a) => !a); setSicher(false); setVersucht(false); }} style={({ pressed }) => [styles.kons, anmelden && styles.konsAn, pressed && { opacity: 0.85 }]}>
                          <MaterialCommunityIcons name={anmelden ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={anmelden ? farben.primary : farben.textLeise} />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={styles.konsTitel}>Ich will diese Lernaufgabe konsolidieren</Text>
                            <Text style={styles.leise}>{anmelden ? 'Gib unten an, mit welcher Methode und in welcher Sozialform du vorstellst – bei Partner- oder Gruppenarbeit auch dein Team.' : 'Du willst dein Ergebnis vorstellen? Kreuz an und melde dich an – noch bevor du die Reflexion schreibst.'}</Text>
                          </View>
                        </Pressable>
                      </>
                    ) : null}
                    <ReflexionForm pn={pn} frage={la.titel} planSozialform={la.sozialform} r={inhalt as LaReflexion} setze={setze} methoden={methoden} ich={ich} lesen={lesen} nurAnmeldung={kons} />
                    {kons ? (
                      <View style={styles.abschnitt}>
                        <Frage nummer={3} titel="Wann möchtest du vorstellen? (optional)" hilfe="Dein Wunschtermin – deine Lehrkraft plant damit, entscheidet aber selbst." />
                        <DatumWahl wert={wann} heute={heute} onWahl={(t) => { setWann(t); setSicher(false); }} />
                      </View>
                    ) : null}
                  </>
                ) : null}
                {art === 'abschluss' ? <AbschlussForm pn={pn} a={inhalt as Abschluss} setze={setze} lesen={lesen} ziel={aktuell(eig, 'ziel')} /> : null}

                {!lesen ? (
                  <View style={{ gap: 10 }}>
                    {versucht ? probleme.map((f) => <Hinweis key={f} text={f} icon="alert-circle-outline" farbe={farben.rot} hintergrund="#FEF2F2" />) : null}
                    {fehler ? <Hinweis text={fehler} icon="cloud-alert-outline" farbe={farben.rot} hintergrund="#FEF2F2" /> : null}
                    {sicher ? <Hinweis text={kons ? 'Wirklich anmelden? Zurücknehmen kann die Anmeldung nur deine Lehrkraft.' : 'Wirklich abschicken? Danach kannst du nichts mehr ändern.'} icon="lock-alert-outline" farbe={farben.primary} hintergrund={farben.primaryZart} /> : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ disabled: sendet }}
                      onPress={absenden}
                      style={({ pressed }) => [styles.senden, { backgroundColor: pressed ? farben.primaryDunkel : farben.primary }, ((versucht && probleme.length > 0) || sendet) && { opacity: 0.45 }]}
                    >
                      {sendet ? <ActivityIndicator color={farben.weiss} /> : <MaterialCommunityIcons name={sicher ? 'lock-check' : kons ? 'presentation' : 'send'} size={20} color={farben.weiss} />}
                      <Text style={styles.sendenText}>{kons ? (sicher ? 'Ja, anmelden' : 'Zur Konsolidierung anmelden') : sicher ? 'Ja, endgültig abschicken' : 'Abschicken'}</Text>
                    </Pressable>
                    {!versucht && probleme.length ? <Text style={[styles.leise, { textAlign: 'center' }]}>Noch {probleme.length} {probleme.length === 1 ? 'Punkt' : 'Punkte'} offen</Text> : null}
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ---------- Zielvereinbarung ----------

function ZielForm({ pn, z, setze, methoden, lesen }: { pn: Prozessnote; z: Ziel; setze: (p: Partial<Ziel>) => void; methoden: Methode[]; lesen: boolean }) {
  const k = pn.k;
  const wie = (liste: Ziel['plan'], code: string, w: string) => liste.map((p) => (p.code === code ? { ...p, wie: w } : p));
  const umschalten = (liste: Ziel['plan'], code: string, max: number) =>
    liste.some((p) => p.code === code) ? liste.filter((p) => p.code !== code) : liste.length < max ? [...liste, { code, wie: '' }] : max === 1 ? [{ code, wie: '' }] : liste;
  const [raster, setRaster] = useState(false);
  return (
    <>
      <View style={styles.abschnitt}>
        <Frage nummer={1} titel={`Wähle ${k.anzahlPlan} Kompetenzen aus dem Plan`} hilfe="Schau dir die Handlungskompetenzcodes auf deinem HeLP-Plan an (das Raster hängt als Plakat im Raum). Welche sind für dich nach dem Durchsehen des Plans besonders wichtig?" />
        <View style={styles.kompetenzen}>
          {(lesen ? z.plan.map((p) => p.code) : k.kompetenzen).map((c) => (
            <KompetenzKnopf key={c} code={c} gross an={z.plan.some((p) => p.code === c)} onPress={lesen ? undefined : () => setze({ plan: umschalten(z.plan, c, k.anzahlPlan) })} aus={!lesen && z.plan.length >= k.anzahlPlan && !z.plan.some((p) => p.code === c)} />
          ))}
        </View>
        {z.plan.map((p) => (
          <View key={p.code} style={styles.kompZeile}>
            <KompetenzKnopf code={p.code} an />
            <View style={{ flex: 1 }}>
              <Textfeld lesen={lesen} wert={p.wie} onAendern={(w) => setze({ plan: wie(z.plan, p.code, w) })} platzhalter="Wie willst du diese Kompetenz im Laufe des Plans vertiefen?" zeilen={2} />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.abschnitt}>
        <Frage nummer={2} titel="Wähle 1–2 weitere Kompetenzen aus dem Raster" hilfe="Welche Kompetenz, die nicht auf dem Plan steht, willst du zusätzlich vertiefen – und wie?" />
        {!lesen ? (
          <>
            <Pressable accessibilityRole="button" onPress={() => setRaster((r) => !r)} style={styles.rasterKnopf}>
              <MaterialCommunityIcons name={raster ? 'chevron-up' : 'view-grid-outline'} size={18} color={farben.primary} />
              <Text style={styles.rasterKnopfText}>{raster ? 'Raster zuklappen' : z.zusatz.length ? 'Andere Kompetenz wählen' : 'Raster öffnen'}</Text>
            </Pressable>
            {raster ? (
              <View style={{ gap: 10 }}>
                {KOMPETENZBEREICHE.map((b) => (
                  <View key={b.k} style={{ gap: 5 }}>
                    <Text style={[styles.bereich, { color: b.farbe }]}>{b.name}</Text>
                    <View style={styles.kompetenzen}>
                      {alleKompetenzen().filter((c) => c[0] === b.k).map((c) => {
                        const imPlan = k.kompetenzen.includes(c), an = z.zusatz.some((p) => p.code === c);
                        return <KompetenzKnopf key={c} code={c} an={an} aus={imPlan || (!an && z.zusatz.length >= 2)} onPress={() => setze({ zusatz: umschalten(z.zusatz, c, 2) })} />;
                      })}
                    </View>
                  </View>
                ))}
                <Text style={styles.leise}>Ausgegraut: steht schon im Plan.</Text>
              </View>
            ) : null}
          </>
        ) : null}
        {z.zusatz.map((p) => (
          <View key={p.code} style={styles.kompZeile}>
            <KompetenzKnopf code={p.code} an />
            <View style={{ flex: 1 }}>
              <Textfeld lesen={lesen} wert={p.wie} onAendern={(w) => setze({ zusatz: wie(z.zusatz, p.code, w) })} platzhalter="Wie willst du sie vertiefen?" zeilen={2} />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.abschnitt}>
        <Frage nummer={3} titel="Welche Methoden nimmst du dir vor?" hilfe="Trau dich, Neues auszuprobieren! Mehrere sind möglich." />
        <MethodenWahl methoden={methoden} gewaehlt={z.methoden} mehrfach lesen={lesen} onWahl={(m) => setze({ methoden: z.methoden.includes(m) ? z.methoden.filter((x) => x !== m) : [...z.methoden, m] })} />
        <Textfeld lesen={lesen} label="Warum?" wert={z.methodenWarum} onAendern={(w) => setze({ methodenWarum: w })} platzhalter="Warum hast du diese Methoden gewählt?" zeilen={2} />
      </View>

      <View style={styles.abschnitt}>
        <Frage nummer={4} titel="Welche Sozialformen willst du wählen?" />
        <Chips lesen={lesen} optionen={(Object.keys(SOZIALFORMEN) as Sozialform[]).map((s) => ({ key: s, text: SOZIALFORMEN[s].name }))} gewaehlt={z.sozialformen} onWahl={(s) => setze({ sozialformen: z.sozialformen.includes(s as Sozialform) ? z.sozialformen.filter((x) => x !== s) : [...z.sozialformen, s as Sozialform] })} />
        <Textfeld lesen={lesen} label="Warum?" wert={z.sozialWarum} onAendern={(w) => setze({ sozialWarum: w })} platzhalter="Warum diese Sozialformen?" zeilen={2} />
      </View>
    </>
  );
}

function MethodenWahl({ methoden, gewaehlt, mehrfach, lesen, onWahl }: { methoden: Methode[]; gewaehlt: string[]; mehrfach?: boolean; lesen: boolean; onWahl: (m: string) => void }) {
  const [alle, setAlle] = useState(false);
  if (lesen) return <Chips lesen optionen={gewaehlt.map((g) => ({ key: g, text: g, icon: methoden.find((m) => m.name === g)?.icon }))} gewaehlt={gewaehlt} onWahl={() => {}} />;
  const gruppen = (['plan', 'grund', 'produkt', 'lernen', 'organisation', 'sonstiges'] as Methode['gruppe'][]).filter((g) => mehrfach ? g !== 'plan' : true);
  const box = (g: Methode['gruppe']) => g === 'produkt' || g === 'lernen' || g === 'organisation';
  return (
    <View style={{ gap: 10 }}>
      {gruppen.filter((g) => alle || !box(g) || methoden.some((m) => m.gruppe === g && gewaehlt.includes(m.name))).map((g) => {
        const l = methoden.filter((m) => m.gruppe === g && (alle || !box(g) || gewaehlt.includes(m.name)));
        if (!l.length || (mehrfach && g === 'sonstiges')) return null;
        return (
          <View key={g} style={{ gap: 5 }}>
            {METHODEN_GRUPPEN[g] ? <Text style={styles.bereich}>{METHODEN_GRUPPEN[g]}</Text> : null}
            <Chips optionen={l.map((m) => ({ key: m.name, text: m.name, icon: m.icon }))} gewaehlt={gewaehlt} onWahl={onWahl} />
          </View>
        );
      })}
      {methoden.some((m) => box(m.gruppe)) ? (
        <Pressable accessibilityRole="button" onPress={() => setAlle((a) => !a)} style={styles.rasterKnopf}>
          <MaterialCommunityIcons name={alle ? 'chevron-up' : 'toolbox-outline'} size={18} color={farben.primary} />
          <Text style={styles.rasterKnopfText}>{alle ? 'Weniger zeigen' : 'Mehr Methoden aus der Methodenbox'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- Reflexion zu einer Lernaufgabe ----------

function ReflexionForm({ pn, frage, planSozialform, r, setze, methoden, ich, lesen, nurAnmeldung }: {
  pn: Prozessnote; frage: string; planSozialform: string; r: LaReflexion; setze: (p: Partial<LaReflexion>) => void; methoden: Methode[]; ich: string; lesen: boolean;
  /** Anmeldung zur Konsolidierung: nur Methode, Sozialform und Team */
  nurAnmeldung?: boolean;
}) {
  const andere = pn.k.mitglieder.filter((m) => m.mail !== ich);
  const mitWemWahl = (name: string) => {
    if (r.sozialform === 'PA') return setze({ mitWem: r.mitWem.includes(name) ? [] : [name] });
    setze({ mitWem: r.mitWem.includes(name) ? r.mitWem.filter((x) => x !== name) : [...r.mitWem, name] });
  };
  return (
    <>
      <View style={styles.frageKarte}>
        <Text style={styles.frageKlein}>Die Frage der Lernaufgabe</Text>
        <Text style={styles.frageGross}>{frage}</Text>
      </View>
      {nurAnmeldung ? null : (
        <View style={styles.abschnitt}>
          <Frage nummer={1} titel="Beantworte die Frage in 1 bis 3 Sätzen" />
          <Textfeld lesen={lesen} wert={r.antwort} onAendern={(w) => setze({ antwort: w })} platzhalter="Deine Antwort in eigenen Worten …" zeilen={3} saetzeMax={3} />
        </View>
      )}
      <View style={styles.abschnitt}>
        <Frage nummer={nurAnmeldung ? 1 : 2} titel={nurAnmeldung ? 'Mit welcher Methode stellst du deine Lernaufgabe vor?' : 'Methodische Arbeit: welche Methode hast du genutzt?'} hilfe={nurAnmeldung ? 'Bewertet wird mit dem Raster der Methode – wähle eine mit Bewertungsraster aus der Methodenbox.' : undefined} />
        <MethodenWahl methoden={methoden} gewaehlt={r.methode ? [r.methode] : []} lesen={lesen} onWahl={(m) => setze({ methode: r.methode === m ? '' : m, ...(m === METHODE_PLAN ? { methodeWarum: '' } : {}) })} />
        {nurAnmeldung && !lesen && r.methode && !hatRaster(methoden, r.methode) ? <Hinweis text={OHNE_RASTER} icon="clipboard-alert-outline" /> : null}
        {r.methode === METHODE_SONSTIGES ? <Textfeld lesen={lesen} label="Welche?" wert={r.methodeSonstiges} onAendern={(w) => setze({ methodeSonstiges: w })} platzhalter="z. B. Comic, Quiz, Lernvideo angeschaut …" zeilen={1} /> : null}
        {r.methode === METHODE_PLAN || nurAnmeldung ? null : <Textfeld lesen={lesen} label="Begründe knapp, warum du dich für diese Methode entschieden hast" wert={r.methodeWarum} onAendern={(w) => setze({ methodeWarum: w })} platzhalter="Warum diese Methode?" zeilen={2} />}
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={nurAnmeldung ? 2 : 3} titel="Welche Sozialform hast du gewählt?" hilfe={planSozialform && planSozialform !== 'frei' ? `Im Plan steht: ${planSozialform}` : undefined} />
        <Chips lesen={lesen} optionen={(Object.keys(SOZIALFORMEN) as Sozialform[]).map((s) => ({ key: s, text: SOZIALFORMEN[s].name }))} gewaehlt={r.sozialform ? [r.sozialform] : []} onWahl={(s) => setze({ sozialform: r.sozialform === s ? '' : (s as Sozialform), mitWem: s === 'EA' ? [] : s === 'PA' ? r.mitWem.slice(0, 1) : r.mitWem })} />
        {r.sozialform === 'PA' || r.sozialform === 'GA' ? (
          <View style={{ gap: 5 }}>
            <Text style={styles.bereich}>{r.sozialform === 'PA' ? 'Mit wem?' : 'Mit wem? (alle aus deiner Gruppe)'}</Text>
            {andere.length || lesen ? <Chips lesen={lesen} optionen={(lesen ? r.mitWem.map((n) => ({ name: n })) : andere).map((m) => ({ key: m.name, text: m.name }))} gewaehlt={r.mitWem} onWahl={mitWemWahl} /> : <Text style={styles.leise}>Die Kursliste fehlt noch – bitte deiner Lehrkraft Bescheid geben.</Text>}
            {nurAnmeldung ? <Hinweis text="Konsolidierung im Team: Alle, die du hier auswählst, melden sich in ihrer eigenen App ebenfalls an – mit denselben Leuten." icon="account-group-outline" farbe={farben.primaryDunkel} hintergrund={farben.primaryZart} /> : null}
          </View>
        ) : null}
        {nurAnmeldung ? null : <Textfeld lesen={lesen} label="Warum?" wert={r.sozialWarum} onAendern={(w) => setze({ sozialWarum: w })} platzhalter="Warum hast du so gearbeitet?" zeilen={2} />}
      </View>
    </>
  );
}

/** Bereits abgeschickte Anmeldung zur Konsolidierung */
function KonsFest({ a }: { a: Eintrag }) {
  const k = leseAnmeldung(a.inhalt);
  const methode = k.methode === METHODE_SONSTIGES ? k.methodeSonstiges || k.methode : k.methode;
  const wer = k.sozialform && k.sozialform !== 'EA' ? ` · mit ${k.mitWem.join(', ')}` : k.sozialform ? ' · Einzelarbeit' : '';
  return (
    <View style={styles.konsFest}>
      <MaterialCommunityIcons name="presentation" size={20} color={farben.primaryDunkel} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.konsFestText}>Zur Konsolidierung angemeldet am {new Date(a.t).toLocaleDateString('de-DE')}</Text>
        <Text style={styles.leise}>{methode}{wer}{k.wann ? ` · Wunschtermin ${kurzDatum(k.wann)}` : ''}</Text>
      </View>
    </View>
  );
}

// ---------- Abschlussreflexion ----------

function AbschlussForm({ pn, a, setze, lesen, ziel }: { pn: Prozessnote; a: Abschluss; setze: (p: Partial<Abschluss>) => void; lesen: boolean; ziel: Eintrag | null }) {
  const z = ziel ? alsZiel(ziel.inhalt) : null;
  const skala = pn.k.skala;
  const werte = skala === 'note' ? [1, 2, 3, 4, 5, 6] : Array.from({ length: 16 }, (_, i) => 15 - i);
  return (
    <>
      {z && !lesen ? (
        <View style={styles.frageKarte}>
          <Text style={styles.frageKlein}>Deine Ziele aus der Zielvereinbarung</Text>
          <View style={[styles.kompetenzen, { marginTop: 4 }]}>{[...z.plan, ...z.zusatz].map((p) => <KompetenzKnopf key={p.code} code={p.code} an />)}</View>
          {[...z.plan, ...z.zusatz].map((p) => <Text key={p.code} style={styles.zielText}><Text style={{ fontWeight: '800' }}>{p.code}: </Text>{p.wie}</Text>)}
        </View>
      ) : null}
      <View style={styles.abschnitt}>
        <Frage nummer={1} titel="Was hast du dazugelernt?" hilfe="Was kannst oder weißt du jetzt, was du vorher nicht konntest oder wusstest? Beschreibe konkret – und beziehe dich auf deine Ziele aus der Zielvereinbarung." />
        <Textfeld lesen={lesen} wert={a.gelernt} onAendern={(w) => setze({ gelernt: w })} zeilen={4} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={2} titel="Was hat in deinem Lernprozess besonders gut funktioniert?" hilfe="z. B. Zeitplanung, Zusammenarbeit, Methodenwahl, Selbstorganisation – und warum?" />
        <Textfeld lesen={lesen} wert={a.gutFunktioniert} onAendern={(w) => setze({ gutFunktioniert: w })} zeilen={3} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={3} titel="Was würdest du beim nächsten HeLP-Plan in diesem Fach anders machen?" hilfe="Formuliere eine konkrete Konsequenz, die du mitnimmst." />
        <Textfeld lesen={lesen} wert={a.andersMachen} onAendern={(w) => setze({ andersMachen: w })} zeilen={3} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={4} titel="Was hast du inhaltlich gelernt – und was hat dich dabei überrascht?" hilfe="Geh über das bloße Wiedergeben hinaus: Was denkst du jetzt anders?" />
        <Textfeld lesen={lesen} wert={a.inhaltlich} onAendern={(w) => setze({ inhaltlich: w })} zeilen={3} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={5} titel="In Konsolidierungsphasen habe ich mitgearbeitet und mir Feedback eingeholt." hilfe="Wie sehr trifft das zu? Beschreibe ein Beispiel: Was hast du vorgestellt oder gefragt, welches Feedback hast du bekommen? Oder: Warum hat es nicht geklappt?" />
        <Chips lesen={lesen} optionen={(Object.keys(ZUSTIMMUNG) as Zustimmung[]).map((z) => ({ key: z, text: ZUSTIMMUNG[z] }))} gewaehlt={a.konsolidierung ? [a.konsolidierung] : []} onWahl={(z) => setze({ konsolidierung: a.konsolidierung === z ? '' : (z as Zustimmung) })} />
        <Textfeld lesen={lesen} wert={a.konsolidierungWie} onAendern={(w) => setze({ konsolidierungWie: w })} zeilen={3} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={6} titel="Mein Handlungsprodukt habe ich reflektiert und ggf. ergänzt oder verbessert." hilfe="Wie sehr trifft das zu? Was hast du nach Feedback oder Konsolidierung an deinem Handlungsprodukt ergänzt oder verbessert – oder warum nicht?" />
        <Chips lesen={lesen} optionen={(Object.keys(ZUSTIMMUNG) as Zustimmung[]).map((z) => ({ key: z, text: ZUSTIMMUNG[z] }))} gewaehlt={a.handlungsprodukt ? [a.handlungsprodukt] : []} onWahl={(z) => setze({ handlungsprodukt: a.handlungsprodukt === z ? '' : (z as Zustimmung) })} />
        <Textfeld lesen={lesen} wert={a.handlungsproduktWie} onAendern={(w) => setze({ handlungsproduktWie: w })} zeilen={3} />
      </View>
      <View style={styles.abschnitt}>
        <Frage nummer={7} titel="Welche Note würdest du dir für deinen Arbeitsprozess geben?" hilfe={skala === 'note' ? 'Note 1 bis 6' : 'Notenpunkte 0 bis 15'} />
        {lesen ? (
          <View style={styles.lesenNote}><Text style={styles.lesenNoteText}>{selbstnoteText(a.selbstnote, skala)}</Text></View>
        ) : (
          <View style={styles.noten}>
            {werte.map((w) => {
              const an = a.selbstnote === w;
              return (
                <Pressable key={w} accessibilityRole="radio" accessibilityState={{ checked: an }} accessibilityLabel={selbstnoteText(w, skala)} onPress={() => setze({ selbstnote: an ? null : w })} style={[styles.note, an && styles.noteAn]}>
                  <Text style={[styles.noteText, an && { color: farben.weiss }]}>{w}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  dunkel: { flex: 1, backgroundColor: 'rgba(22,22,29,0.45)', alignItems: 'center', justifyContent: 'center' },
  blatt: { backgroundColor: farben.weiss, maxHeight: '94%' },
  blattBreit: { width: 680, maxWidth: '94%', borderRadius: 24 },
  blattHandy: { width: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: farben.rahmen },
  ober: { fontSize: 12, fontWeight: '700', color: farben.textLeise },
  ueberschrift: { fontSize: 20, fontWeight: '900', color: farben.text },
  fest: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DCFCE7', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  festText: { fontSize: 12, fontWeight: '700', color: farben.gruen },
  abschnitt: { gap: 10 },
  kompetenzen: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  kompZeile: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bereich: { fontSize: 12, fontWeight: '800', color: farben.textLeise, textTransform: 'uppercase', letterSpacing: 0.6 },
  rasterKnopf: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  rasterKnopfText: { color: farben.primary, fontWeight: '700', fontSize: 14 },
  kons: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: farben.rahmen },
  konsAn: { borderColor: farben.primary, backgroundColor: farben.primaryZart },
  konsTitel: { fontSize: 16, fontWeight: '800', color: farben.text },
  konsFest: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: farben.primaryZart, borderRadius: 16, padding: 12 },
  konsFestText: { fontSize: 14, fontWeight: '800', color: farben.primaryDunkel },
  frageKarte: { backgroundColor: farben.primaryZart, borderRadius: 16, padding: 14, gap: 4 },
  frageKlein: { fontSize: 12, fontWeight: '800', color: farben.primary, textTransform: 'uppercase', letterSpacing: 0.6 },
  frageGross: { fontSize: 18, fontWeight: '900', color: farben.text },
  zielText: { fontSize: 13, color: farben.text, lineHeight: 18 },
  noten: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  note: { width: 42, height: 42, borderRadius: 12, backgroundColor: farben.hellgrau, alignItems: 'center', justifyContent: 'center' },
  noteAn: { backgroundColor: farben.primary },
  noteText: { fontSize: 16, fontWeight: '800', color: farben.text },
  lesenNote: { alignSelf: 'flex-start', backgroundColor: farben.hellgrau, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  lesenNoteText: { fontSize: 16, fontWeight: '800', color: farben.text },
  senden: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 16, paddingVertical: 15, backgroundColor: farben.primary },
  sendenText: { color: farben.weiss, fontWeight: '800', fontSize: 16 },
  leise: { fontSize: 13, color: farben.textLeise },
  fertig: { alignItems: 'center', gap: 10, paddingVertical: 16 },
  fertigTitel: { fontSize: 22, fontWeight: '900', color: farben.text },
});
