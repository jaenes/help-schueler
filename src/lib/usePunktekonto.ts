import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './auth';
import { ORGA_SCOPES, PUNKTE_SCOPES } from './config';
import { DEMO_ICH, demoPunktekonto } from './demoPunktekonto';
import { isoVon, type Einreichung, type Eintrag } from './punktekonto';
import { ladeKursIds, ladePunkte, reicheEin, PunkteFehler, type KontoDaten } from './punktekontoGraph';

export interface PunktekontoWert {
  laedt: boolean;
  fehler: string | null;
  hinweis: string | null;
  konten: KontoDaten[];
  demo: boolean;
  neuLaden: () => Promise<void>;
  /** Wirft PunkteFehler mit verständlicher Meldung */
  einreichen: (kontoId: string, e: Einreichung) => Promise<void>;
}

/** Daten nur im Arbeitsspeicher, wie im Rest der App. */
export function usePunktekonto(): PunktekontoWert {
  const { status, holeToken } = useAuth();
  const demo = status === 'demo';
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState<string | null>(null);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [konten, setKonten] = useState<KontoDaten[]>([]);
  const [ich, setIch] = useState('');

  const neuLaden = useCallback(async () => {
    setLaedt(true);
    setFehler(null);
    try {
      if (demo) {
        setKonten((alt) => (alt.length ? alt : demoPunktekonto()));
        setIch(DEMO_ICH);
        setHinweis(null);
        return;
      }
      const token = await holeToken();
      if (!token) throw new Error('Nicht angemeldet');
      // Kursteams nur als Rückfall, solange die Anwesenheit (Flow) noch nicht freigegeben ist
      const kurse = async () => {
        const t = await holeToken(ORGA_SCOPES);
        return t ? ladeKursIds(t) : [];
      };
      const d = await ladePunkte(token, kurse);
      setKonten(d.konten);
      setIch(d.ich);
      setHinweis(d.hinweis);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Unbekannter Fehler');
    } finally {
      setLaedt(false);
    }
  }, [demo, holeToken]);

  useEffect(() => {
    neuLaden();
  }, [neuLaden]);

  const einreichen = useCallback(
    async (kontoId: string, e: Einreichung) => {
      const kd = konten.find((k) => k.konto.id === kontoId);
      if (!kd) throw new PunkteFehler(404, 'Punktekonto nicht gefunden.');
      let neu: Eintrag;
      if (demo) {
        const c = kd.konto.k.challenges.find((x) => x.id === e.challengeId);
        neu = {
          id: `d${Date.now()}`, kontoId, mail: DEMO_ICH, titel: c?.name ?? '', challengeId: e.challengeId, ep: c?.ep ?? e.ep, datum: e.datum,
          notiz: e.notiz.trim(), status: 'eingereicht', grund: '', t: Date.now(), von: DEMO_ICH, vonId: 'ich', geaendertId: 'ich',
        };
      } else {
        let token: string | null = null;
        try {
          token = await holeToken(PUNKTE_SCOPES);
        } catch {
          token = null;
        }
        if (!token) throw new PunkteFehler(403, 'Einreichen ist noch nicht freigeschaltet. Bitte deine HeLP-Lehrkraft informieren.');
        neu = await reicheEin(token, kd.konto, ich, e);
      }
      setKonten((alt) => alt.map((k) => (k.konto.id === kontoId ? { ...k, eintraege: [...k.eintraege, neu] } : k)));
    },
    [konten, demo, holeToken, ich],
  );

  return { laedt, fehler, hinweis, konten, demo, neuLaden, einreichen };
}

export const heuteIso = () => isoVon(new Date());
