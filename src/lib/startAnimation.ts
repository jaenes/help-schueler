import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Startanimation des Dashboards: läuft einmal pro App-Start.
 * Alle Teile teilen sich eine Uhr, die beim ersten animierten Element startet –
 * wer später wieder aufs Dashboard kommt, sieht sofort den Endzustand.
 */
let start: number | null = null;

let ruhig = Platform.OS === 'web' && typeof window !== 'undefined'
  && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (v) ruhig = true; }).catch(() => {});

const begrenzt = (x: number) => Math.max(0, Math.min(1, x));

function stand(verzoegerung: number, dauer: number): number {
  if (ruhig) return 1;
  if (start === null) start = Date.now();
  return begrenzt((Date.now() - start - verzoegerung) / dauer);
}

/** Fortschritt 0 … 1 der Startanimation (linear); verzoegerung und dauer in ms. */
export function useStartAnimation(verzoegerung = 0, dauer = 1000, aktiv = true): number {
  const [p, setP] = useState(() => (aktiv ? stand(verzoegerung, dauer) : 1));
  useEffect(() => {
    if (!aktiv || p >= 1) return;
    let id = 0;
    const schritt = () => {
      const w = stand(verzoegerung, dauer);
      setP(w);
      if (w < 1) id = requestAnimationFrame(schritt);
    };
    id = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return aktiv ? p : 1;
}

/** Bremst zum Ende hin ab. */
export const auslaufen = (t: number) => 1 - Math.pow(1 - t, 3);

/** Schießt leicht über das Ziel hinaus und federt zurück. */
export const federn = (t: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
