import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

/**
 * Modul-Register: jedes Modul ist ein Tab bzw. ein Eintrag in der Seitenleiste.
 * Ein neues Modul = Datei in src/app/(tabs)/ + Eintrag hier.
 */
export interface Modul {
  route: 'index' | 'coaching' | 'prozessreflexion' | 'selbstorga' | 'punktekonto';
  titel: string;
  /** Kurzer Name für die Tab-Leiste auf dem Handy. */
  kurz?: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  /** Nur auf dem Handy als eigener Tab (auf Tablet/PC ist es Teil des Dashboards). */
  nurHandy?: boolean;
  /** Noch nicht freigeschaltet: erscheint als "in Vorbereitung". */
  inVorbereitung?: boolean;
}

export const MODULE: Modul[] = [
  { route: 'index', titel: 'Dashboard', icon: 'view-dashboard-outline' },
  { route: 'coaching', titel: 'Coaching', icon: 'message-text-outline', nurHandy: true },
  { route: 'prozessreflexion', titel: 'Prozessreflexion', kurz: 'Reflexion', icon: 'cog-sync-outline', inVorbereitung: true },
  { route: 'punktekonto', titel: 'Punktekonto', kurz: 'Punkte', icon: 'medal-outline' },
  { route: 'selbstorga', titel: 'Selbstorganisation', kurz: 'Orga', icon: 'calendar-check-outline' },
];
