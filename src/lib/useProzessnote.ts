import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useAuth } from './auth';
import { PUNKTE_SCOPES } from './config';
import { DEMO_ICH_PN, demoProzessnote } from './demoProzessnote';
import { methodenListe, METHODENBOX_EINGEBAUT, mitLa, type Art, type Eintrag, type Inhalt, type Methode, type Prozessnote } from './prozessnote';
import { ladeMethodenbox, ladeProzessnoten, ProzessFehler, schickeAb } from './prozessnoteGraph';

export interface ProzessnoteWert {
  laedt: boolean;
  fehler: string | null;
  noten: Prozessnote[];
  eintraege: Eintrag[];
  methoden: Methode[];
  ich: string;
  demo: boolean;
  neuLaden: () => Promise<void>;
  /** Wirft ProzessFehler mit verständlicher Meldung */
  abschicken: (pnId: string, art: Art, laId: string, inhalt: Inhalt) => Promise<void>;
}

/** Daten nur im Arbeitsspeicher, wie im Rest der App; Entwürfe siehe unten. */
export function useProzessnote(): ProzessnoteWert {
  const { status, holeToken } = useAuth();
  const demo = status === 'demo';
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState<string | null>(null);
  const [noten, setNoten] = useState<Prozessnote[]>([]);
  const [eintraege, setEintraege] = useState<Eintrag[]>([]);
  const [methoden, setMethoden] = useState<Methode[]>(() => methodenListe(METHODENBOX_EINGEBAUT));
  const [ich, setIch] = useState('');

  const neuLaden = useCallback(async () => {
    setLaedt(true);
    setFehler(null);
    try {
      if (demo) {
        const d = demoProzessnote();
        setNoten((alt) => (alt.length ? alt : d.noten));
        setEintraege((alt) => (alt.length ? alt : d.eintraege));
        setIch(DEMO_ICH_PN);
        return;
      }
      const token = await holeToken();
      if (!token) throw new Error('Nicht angemeldet');
      const [d, box] = await Promise.all([ladeProzessnoten(token), ladeMethodenbox(token)]);
      setNoten(d.noten);
      setEintraege(d.eintraege);
      setIch(d.ich);
      setMethoden(methodenListe(box));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Unbekannter Fehler');
    } finally {
      setLaedt(false);
    }
  }, [demo, holeToken]);

  useEffect(() => {
    neuLaden();
  }, [neuLaden]);

  const abschicken = useCallback(
    async (pnId: string, art: Art, laId: string, inhalt: Inhalt) => {
      const pn = noten.find((p) => p.id === pnId);
      if (!pn) throw new ProzessFehler(404, 'Prozessreflexion nicht gefunden.');
      if (pn.status !== 'aktiv') throw new ProzessFehler(409, 'Diese Prozessreflexion ist abgeschlossen.');
      let neu: Eintrag;
      if (demo) {
        neu = { id: `d${Date.now()}`, pnId, art, laId: mitLa(art) ? laId : '', inhalt: inhalt as unknown as Record<string, unknown>, status: 'abgegeben', rueck: '', t: Date.now() };
      } else {
        let token: string | null = null;
        try {
          token = await holeToken(PUNKTE_SCOPES);
        } catch {
          token = null;
        }
        if (!token) throw new ProzessFehler(403, 'Abschicken ist noch nicht freigeschaltet. Bitte deine HeLP-Lehrkraft informieren. Dein Entwurf bleibt erhalten.');
        neu = await schickeAb(token, pn, ich, art, laId, inhalt);
      }
      setEintraege((alt) => [...alt, neu]);
      loescheEntwurf(ich, pnId, art, laId);
    },
    [noten, demo, holeToken, ich],
  );

  return { laedt, fehler, noten, eintraege, methoden, ich, demo, neuLaden, abschicken };
}

// ---------- Entwürfe: bis zum Abschicken auf dem Gerät ----------
// Web/Teams: localStorage, getrennt je Konto. iOS/Android: vorerst nur im Arbeitsspeicher (wie die Selbstorganisation).

const speicher = new Map<string, string>();
function ablage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => void speicher.set(k, v), removeItem: (k) => void speicher.delete(k) };
}
const schluessel = (ich: string, pnId: string, art: Art, laId: string) => `help.prozessnote.${ich || 'demo'}.${pnId}.${art}.${art === 'la' ? laId : ''}`;

export function ladeEntwurf<T>(ich: string, pnId: string, art: Art, laId: string): T | null {
  try {
    const roh = ablage().getItem(schluessel(ich, pnId, art, laId));
    return roh ? (JSON.parse(roh) as T) : null;
  } catch {
    return null;
  }
}
export function speichereEntwurf(ich: string, pnId: string, art: Art, laId: string, inhalt: unknown) {
  try {
    ablage().setItem(schluessel(ich, pnId, art, laId), JSON.stringify(inhalt));
  } catch {
    /* Speicher voll oder gesperrt – dann eben nur für diese Sitzung */
  }
}
export function loescheEntwurf(ich: string, pnId: string, art: Art, laId: string) {
  try {
    ablage().removeItem(schluessel(ich, pnId, art, laId));
  } catch {
    /* egal */
  }
}
