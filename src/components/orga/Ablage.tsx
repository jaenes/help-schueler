import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { UEBERFAELLIG_TAGE, type Aufgabe } from '../../lib/planung';
import { farben } from '../../lib/theme';
import { AufgabenKarte } from './AufgabenKarte';
import { Knopf } from './gemeinsam';

/**
 * Eingeklappte Bereiche unter dem Board:
 *  - "Überfällig seit über 14 Tagen": Zahl bleibt sichtbar, Karten nehmen keinen Platz weg
 *  - "Nicht mehr bearbeiten": bewusste Entscheidungen, jederzeit umkehrbar
 */
export function Ablage({ aufgaben, heute, onOeffnen, onVerwerfen }: {
  aufgaben: Aufgabe[];
  heute: string;
  onOeffnen: (a: Aufgabe) => void;
  onVerwerfen: (id: string, ja: boolean) => void;
}) {
  const alt = aufgaben.filter((a) => a.bereich === 'altUeberfaellig');
  const weg = aufgaben.filter((a) => a.bereich === 'verworfen');
  if (!alt.length && !weg.length) return null;
  return (
    <View style={{ gap: 10 }}>
      {alt.length ? (
        <Bereich
          titel={`Überfällig (${alt.length})`}
          text={`Diese Aufgaben sind seit mehr als ${UEBERFAELLIG_TAGE} Tagen überfällig. Reiche sie nach oder entscheide bewusst, sie nicht mehr zu bearbeiten.`}
          icon="alert-circle-outline"
          farbe={farben.rot}
        >
          {alt.map((a) => (
            <View key={a.id} style={{ gap: 6 }}>
              <AufgabenKarte a={a} heute={heute} onOeffnen={() => onOeffnen(a)} pfeile={false} />
              <View style={{ alignSelf: 'flex-end' }}>
                <Knopf text="Nicht mehr bearbeiten" icon="archive-arrow-down-outline" art="leise" klein onPress={() => onVerwerfen(a.id, true)} />
              </View>
            </View>
          ))}
        </Bereich>
      ) : null}
      {weg.length ? (
        <Bereich
          titel={`Nicht mehr bearbeiten (${weg.length})`}
          text="Hier liegen Aufgaben, bei denen du entschieden hast, sie nicht mehr zu bearbeiten. Überlege in deiner Reflexion: Was hat dazu geführt?"
          icon="archive-outline"
          farbe={farben.textLeise}
        >
          {weg.map((a) => (
            <View key={a.id} style={{ gap: 6 }}>
              <AufgabenKarte a={a} heute={heute} onOeffnen={() => onOeffnen(a)} pfeile={false} />
              <View style={{ alignSelf: 'flex-end' }}>
                <Knopf text="Wieder aufnehmen" icon="restore" art="leise" klein onPress={() => onVerwerfen(a.id, false)} />
              </View>
            </View>
          ))}
        </Bereich>
      ) : null}
    </View>
  );
}

function Bereich({ titel, text, icon, farbe, children }: {
  titel: string;
  text: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  farbe: string;
  children: React.ReactNode;
}) {
  const [offen, setOffen] = useState(false);
  return (
    <View style={styles.bereich}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: offen }}
        onPress={() => setOffen(!offen)}
        style={styles.kopf}
      >
        <MaterialCommunityIcons name={icon} size={20} color={farbe} />
        <Text style={[styles.titel, { color: farbe }]}>{titel}</Text>
        <MaterialCommunityIcons name={offen ? 'chevron-up' : 'chevron-down'} size={22} color={farben.textLeise} />
      </Pressable>
      {offen ? (
        <View style={{ gap: 10 }}>
          <Text style={styles.text}>{text}</Text>
          {children}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bereich: { backgroundColor: farben.weiss, borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: farben.rahmen },
  kopf: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titel: { flex: 1, fontSize: 15, fontWeight: '800' },
  text: { fontSize: 13, color: farben.textLeise, lineHeight: 18 },
});
