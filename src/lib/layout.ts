import { useWindowDimensions } from 'react-native';

export type Geraet = 'handy' | 'tablet' | 'pc';

/** Breakpoints: < 700 px Handy, < 1100 px Tablet, sonst PC. Reagiert live auf Drehen/Fenstergröße. */
export function useGeraet(): { geraet: Geraet; breite: number } {
  const { width } = useWindowDimensions();
  const geraet: Geraet = width < 700 ? 'handy' : width < 1100 ? 'tablet' : 'pc';
  return { geraet, breite: width };
}

export function seitenleisteBreite(g: Geraet): number {
  return g === 'pc' ? 270 : g === 'tablet' ? 266 : 0;
}
