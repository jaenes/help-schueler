import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './auth';
import { ORGA_SCOPES } from './config';
import { demoPlanung, demoTeamsAufgaben } from './demoPlanung';
import {
  bereinigen, eigeneLoeschen, eigeneSpeichern, leerePlanung, setzeEintrag, zusammenfuehren,
  type Aufgabe, type EigeneAufgabe, type PlanEintrag, type Planung, type Spalte, type TeamsAufgabe,
} from './planung';
import { ladePlanungOneDrive, ladeTeamsAufgaben, OrgaFehler, speicherePlanungOneDrive } from './planungGraph';
import { kontoAusToken, ladeLokal, loescheLokal, speichereLokal } from './planungLokal';

export type Speicherort = 'onedrive' | 'lokal' | 'demo';
export type SpeicherStatus = 'gespeichert' | 'speichert' | 'fehler';

export interface PlanungWert {
  laedt: boolean;
  aufgaben: Aufgabe[];
  speicherort: Speicherort;
  speicherStatus: SpeicherStatus;
  /** Hinweis, warum nur lokal gespeichert wird */
  speicherHinweis: string | null;
  /** Hinweis, warum keine Teams-Aufgaben da sind */
  teamsHinweis: string | null;
  neuLaden: () => Promise<void>;
  verschieben: (id: string, spalte: Spalte) => void;
  priorisieren: (id: string, wichtig: boolean | null, dringend: boolean | null) => void;
  speichereEigene: (a: Omit<EigeneAufgabe, 'erstellt'>) => void;
  loesche: (id: string) => void;
  /** "Nicht mehr bearbeiten" (true) oder "Wieder aufnehmen" (false) */
  verwerfen: (id: string, ja: boolean) => void;
  /** Alles aus dem Bearbeiten-Dialog auf einmal (ein Speichervorgang) */
  uebernehmen: (id: string, eigene: Omit<EigeneAufgabe, 'erstellt'> | null, eintrag: PlanEintrag) => void;
}

const WARTEZEIT_MS = 800;

export function usePlanung(): PlanungWert {
  const { status, holeToken } = useAuth();
  const demo = status === 'demo';

  const [laedt, setLaedt] = useState(true);
  const [teams, setTeams] = useState<TeamsAufgabe[]>([]);
  const [plan, setPlanState] = useState<Planung>(() => leerePlanung());
  const planRef = useRef(plan);
  const setPlan = useCallback((p: Planung | ((alt: Planung) => Planung)) => {
    planRef.current = typeof p === 'function' ? p(planRef.current) : p;
    setPlanState(planRef.current);
  }, []);
  const [speicherort, setSpeicherort] = useState<Speicherort>(demo ? 'demo' : 'lokal');
  const [speicherStatus, setSpeicherStatus] = useState<SpeicherStatus>('gespeichert');
  const [speicherHinweis, setSpeicherHinweis] = useState<string | null>(null);
  const [teamsHinweis, setTeamsHinweis] = useState<string | null>(null);

  const konto = useRef('unbekannt');
  const ortRef = useRef<Speicherort>(speicherort);
  ortRef.current = speicherort;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geladen = useRef(false);

  const neuLaden = useCallback(async () => {
    setLaedt(true);
    geladen.current = false;
    if (demo) {
      setTeams(demoTeamsAufgaben());
      setPlan((p) => (p.eigene.length || Object.keys(p.eintraege).length ? p : demoPlanung()));
      setSpeicherort('demo');
      setLaedt(false);
      geladen.current = true;
      return;
    }

    let token: string | null = null;
    try {
      token = await holeToken(ORGA_SCOPES);
    } catch {
      token = null;
    }
    if (!token) {
      // Ohne Token (fehlende Zustimmung o. Ä.): eigene TODOs trotzdem nutzbar
      setTeams([]);
      setTeamsHinweis('Teams-Aufgaben können noch nicht geladen werden: Der App fehlt die Berechtigung. Bitte deine HeLP-Lehrkraft informieren.');
      setSpeicherHinweis('Deine Planung wird vorerst nur auf diesem Gerät gespeichert.');
      setPlan(ladeLokal(konto.current) ?? leerePlanung());
      setSpeicherort('lokal');
      setLaedt(false);
      geladen.current = true;
      return;
    }
    konto.current = kontoAusToken(token);

    const [teamsErg, planErg] = await Promise.allSettled([ladeTeamsAufgaben(token), ladePlanungOneDrive(token)]);
    const lokal = ladeLokal(konto.current);

    let neuerPlan: Planung;
    if (planErg.status === 'fulfilled') {
      setSpeicherort('onedrive');
      setSpeicherHinweis(null);
      if (planErg.value) {
        neuerPlan = planErg.value;
        if (lokal) loescheLokal(konto.current); // OneDrive ist die Wahrheit
      } else if (lokal) {
        // Erst lokal geplant, jetzt ist OneDrive da: einmalig hochladen
        neuerPlan = lokal;
        try {
          await speicherePlanungOneDrive(token, lokal);
          loescheLokal(konto.current);
        } catch {
          /* nächster Speicherversuch */
        }
      } else {
        neuerPlan = leerePlanung();
      }
    } else {
      const f = planErg.reason;
      setSpeicherort('lokal');
      setSpeicherHinweis(
        f instanceof OrgaFehler && f.art === 'keinOneDrive'
          ? 'Dein OneDrive ist noch nicht eingerichtet. Öffne einmal OneDrive (office.com → OneDrive), danach wird deine Planung dort gespeichert. Bis dahin bleibt sie nur auf diesem Gerät.'
          : f instanceof OrgaFehler && f.art === 'rechte'
            ? 'Speichern im OneDrive ist noch nicht freigegeben. Deine Planung bleibt vorerst nur auf diesem Gerät.'
            : 'OneDrive ist gerade nicht erreichbar. Deine Planung bleibt vorerst nur auf diesem Gerät.',
      );
      neuerPlan = lokal ?? leerePlanung();
    }

    if (teamsErg.status === 'fulfilled') {
      setTeams(teamsErg.value);
      setTeamsHinweis(null);
      neuerPlan = bereinigen(neuerPlan, teamsErg.value.map((t) => t.id));
    } else {
      setTeams([]);
      const f = teamsErg.reason;
      setTeamsHinweis(
        f instanceof OrgaFehler && f.art === 'rechte'
          ? 'Teams-Aufgaben können noch nicht geladen werden: Der App fehlt die Berechtigung. Bitte deine HeLP-Lehrkraft informieren.'
          : `Teams-Aufgaben konnten nicht geladen werden${f instanceof Error ? `: ${f.message}` : '.'}`,
      );
    }
    setPlan(neuerPlan);
    setSpeicherStatus('gespeichert');
    setLaedt(false);
    geladen.current = true;
  }, [demo, holeToken, setPlan]);

  useEffect(() => {
    if (status === 'angemeldet' || status === 'demo' || status === 'teams') neuLaden();
  }, [status, neuLaden]);

  // Speichern mit kurzer Verzögerung, damit schnelles Klicken nur einen Upload auslöst
  const speichern = useCallback(
    (neu: Planung) => {
      if (timer.current) clearTimeout(timer.current);
      if (ortRef.current === 'demo') return;
      if (ortRef.current === 'lokal') {
        speichereLokal(konto.current, neu);
        setSpeicherStatus('gespeichert');
        return;
      }
      setSpeicherStatus('speichert');
      timer.current = setTimeout(async () => {
        try {
          const token = await holeToken(ORGA_SCOPES);
          if (!token) throw new Error('kein Token');
          await speicherePlanungOneDrive(token, neu);
          setSpeicherStatus('gespeichert');
        } catch {
          // Nichts verlieren: lokal sichern, beim nächsten Laden wird hochgeladen
          speichereLokal(konto.current, neu);
          setSpeicherStatus('fehler');
        }
      }, WARTEZEIT_MS);
    },
    [holeToken],
  );

  const aendern = useCallback(
    (f: (p: Planung) => Planung) => {
      const neu = f(planRef.current);
      setPlan(neu);
      if (geladen.current) speichern(neu);
    },
    [speichern, setPlan],
  );

  const aufgaben = useMemo(() => zusammenfuehren(teams, plan), [teams, plan]);

  return {
    laedt,
    aufgaben,
    speicherort,
    speicherStatus,
    speicherHinweis,
    teamsHinweis,
    neuLaden,
    verschieben: (id, spalte) => aendern((p) => setzeEintrag(p, id, { spalte })),
    priorisieren: (id, wichtig, dringend) => aendern((p) => setzeEintrag(p, id, { wichtig, dringend })),
    speichereEigene: (a) => aendern((p) => eigeneSpeichern(p, a)),
    loesche: (id) => aendern((p) => eigeneLoeschen(p, id)),
    verwerfen: (id, ja) => aendern((p) => setzeEintrag(p, id, { verworfen: ja ? new Date().toISOString() : null })),
    uebernehmen: (id, eigene, eintrag) => aendern((p) => setzeEintrag(eigene ? eigeneSpeichern(p, eigene) : p, id, eintrag)),
  };
}
