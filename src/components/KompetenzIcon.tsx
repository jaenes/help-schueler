import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Kompetenz } from '../lib/types';
import { farben } from '../lib/theme';

// Platzhalter, bis die SVG-Icons aus der Power App (varIconMethoden usw.) vorliegen.
const ICONS: Record<Kompetenz, keyof typeof MaterialCommunityIcons.glyphMap> = {
  Methoden: 'format-list-checks',
  Personal: 'account-clock-outline',
  Fach: 'chart-bar',
  Sozial: 'account-group-outline',
};

export function KompetenzIcon({ k, size = 28, color = farben.primary }: { k: Kompetenz; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={ICONS[k]} size={size} color={color} />;
}
