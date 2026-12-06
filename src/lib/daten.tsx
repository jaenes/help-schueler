import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ladeMeineDaten } from './api';
import { useAuth } from './auth';
import type { MeineDaten } from './types';

interface DatenWert {
  daten: MeineDaten | null;
  laedt: boolean;
  fehler: string | null;
  neuLaden: () => Promise<void>;
}

const DatenContext = createContext<DatenWert | null>(null);

/** Daten liegen nur im Arbeitsspeicher – nichts wird dauerhaft auf dem Gerät gespeichert. */
export function DatenProvider({ children }: { children: ReactNode }) {
  const { status, holeToken } = useAuth();
  const [daten, setDaten] = useState<MeineDaten | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  const neuLaden = useCallback(async () => {
    setLaedt(true);
    setFehler(null);
    try {
      setDaten(await ladeMeineDaten(await holeToken()));
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Unbekannter Fehler');
    } finally {
      setLaedt(false);
    }
  }, [holeToken]);

  useEffect(() => {
    if (status === 'angemeldet' || status === 'demo' || status === 'teams') neuLaden();
    else setDaten(null);
  }, [status, neuLaden]);

  return <DatenContext.Provider value={{ daten, laedt, fehler, neuLaden }}>{children}</DatenContext.Provider>;
}

export function useDaten() {
  const ctx = useContext(DatenContext);
  if (!ctx) throw new Error('useDaten außerhalb von DatenProvider');
  return ctx;
}
