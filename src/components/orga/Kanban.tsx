import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Geraet } from '../../lib/layout';
import { SPALTEN, type Aufgabe, type Spalte } from '../../lib/planung';
import { farben } from '../../lib/theme';
import { AufgabenKarte } from './AufgabenKarte';
import { Segmente, useAblage } from './gemeinsam';

interface Props {
  aufgaben: Aufgabe[];
  heute: string;
  geraet: Geraet;
  onOeffnen: (a: Aufgabe) => void;
  onVerschieben: (id: string, s: Spalte) => void;
}

const LEER: Record<Spalte, string> = {
  geplant: 'Nichts geplant. Neue Teams-Aufgaben landen automatisch hier.',
  inArbeit: 'Woran arbeitest du gerade? Schiebe eine Aufgabe hierher.',
  erledigt: 'Noch nichts erledigt. Abgegebene Teams-Aufgaben erscheinen automatisch hier.',
};

export function Kanban({ aufgaben, heute, geraet, onOeffnen, onVerschieben }: Props) {
  const [aktiv, setAktiv] = useState<Spalte>('geplant');
  const proSpalte = (s: Spalte) => aufgaben.filter((a) => a.spalte === s);

  if (geraet === 'handy') {
    // Handy: eine Spalte auf einmal, umschalten über Segmente
    return (
      <View style={{ gap: 12 }}>
        <Segmente
          werte={SPALTEN.map((s) => ({ key: s.key, titel: s.titel, zahl: proSpalte(s.key).length }))}
          aktiv={aktiv}
          onWahl={setAktiv}
        />
        <SpaltenInhalt liste={proSpalte(aktiv)} spalte={aktiv} heute={heute} onOeffnen={onOeffnen} onVerschieben={onVerschieben} />
      </View>
    );
  }

  return (
    <View style={styles.board}>
      {SPALTEN.map((s) => (
        <SpalteBox key={s.key} spalte={s.key} titel={s.titel} icon={s.icon} liste={proSpalte(s.key)} heute={heute} onOeffnen={onOeffnen} onVerschieben={onVerschieben} />
      ))}
    </View>
  );
}

function SpalteBox({ spalte, titel, icon, liste, heute, onOeffnen, onVerschieben }: {
  spalte: Spalte;
  titel: string;
  icon: (typeof SPALTEN)[number]['icon'];
  liste: Aufgabe[];
  heute: string;
  onOeffnen: (a: Aufgabe) => void;
  onVerschieben: (id: string, s: Spalte) => void;
}) {
  const [ueber, setUeber] = useState(false);
  const ref = useAblage((id) => {
    const a = liste.find((x) => x.id === id);
    if (!a) onVerschieben(id, spalte);
  }, setUeber);
  return (
    <View ref={ref} style={[styles.spalte, ueber && styles.spalteUeber]}>
      <View style={styles.spaltenKopf}>
        <MaterialCommunityIcons name={icon} size={18} color={farben.primary} />
        <Text style={styles.spaltenTitel}>{titel}</Text>
        <Text style={styles.anzahl}>{liste.length}</Text>
      </View>
      <SpaltenInhalt liste={liste} spalte={spalte} heute={heute} onOeffnen={onOeffnen} onVerschieben={onVerschieben} />
    </View>
  );
}

function SpaltenInhalt({ liste, spalte, heute, onOeffnen, onVerschieben }: {
  liste: Aufgabe[];
  spalte: Spalte;
  heute: string;
  onOeffnen: (a: Aufgabe) => void;
  onVerschieben: (id: string, s: Spalte) => void;
}) {
  if (!liste.length) return <Text style={styles.leer}>{LEER[spalte]}</Text>;
  return (
    <View style={{ gap: 10 }}>
      {liste.map((a) => (
        <AufgabenKarte key={a.id} a={a} heute={heute} onOeffnen={() => onOeffnen(a)} onVerschieben={(s) => onVerschieben(a.id, s)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  spalte: { flex: 1, minWidth: 0, backgroundColor: '#ECEBF3', borderRadius: 18, padding: 12, gap: 10, minHeight: 220, borderWidth: 2, borderColor: 'transparent' },
  spalteUeber: { borderColor: farben.primary, backgroundColor: farben.primaryZart },
  spaltenKopf: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  spaltenTitel: { fontSize: 15, fontWeight: '800', color: farben.text, flex: 1 },
  anzahl: { fontSize: 12, fontWeight: '800', color: farben.textLeise, backgroundColor: farben.weiss, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  leer: { color: farben.textLeise, fontSize: 13, textAlign: 'center', paddingVertical: 24, paddingHorizontal: 12, lineHeight: 18 },
});
