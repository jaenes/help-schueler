import { Platform } from 'react-native';

export const farben = {
  primary: '#FE0075', // rgba(254,0,117) wie in der Power App
  primaryDunkel: '#C8005C',
  primaryZart: '#FFE3EF',
  hellgrau: '#F4F4F7',
  rahmen: '#ECECF1',
  text: '#16161D',
  textLeise: '#7A7A8C',
  hintergrund: '#F5F4F9',
  gruen: '#16A34A',
  rot: '#DC2626',
  weiss: '#FFFFFF',
  // Reihenfolge wie ItemColorSet in LineChart1 (Series1..4 = Fach, Methoden, Personal, Sozial)
  serie: {
    Fach: '#3B82F6',
    Methoden: '#EF4444',
    Personal: '#22C55E',
    Sozial: '#F59E0B',
  },
  strike: {
    'Strike 1': '#FFCC00',
    'Strike 2': '#FF8C00',
    'Ausweis eingezogen': '#DC3545',
    Probezeit: '#007BFF',
  },
} as const;

export const schatten = {
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

/** Im Web nutzen SVG-Texte sonst eine Serifenschrift. */
export const svgSchrift = Platform.OS === 'web' ? 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;
