/**
 * Wechselnde Überschrift der Seite Selbstorganisation.
 * Kurz, per du, ohne Druck, mit Bezug zu Selbststeuerung (HeLP).
 * Passt zur Lage: Bei Überfälligem oder fehlenden Prioritäten kommt öfter ein passender Impuls.
 */
export const SPRUECHE = {
  allgemein: [
    'Du steuerst dein Lernen.',
    'Ein Schritt nach dem anderen.',
    'Plan schlägt Panik.',
    'Kleine Schritte, großer Fortschritt.',
    'Heute ist ein guter Tag zum Anfangen.',
    'Erst denken, dann starten.',
    'Fokus auf das, was zählt.',
    'Was du heute planst, entlastet dich morgen.',
    'Du hast mehr im Griff, als du denkst.',
    'Struktur gibt dir Freiheit.',
    'Lernprofis planen, bevor es eng wird.',
    'Weniger gleichzeitig, mehr fertig.',
    'Dein Plan, dein Tempo, dein Ziel.',
    'Anfangen ist der schwerste Teil, und den schaffst du.',
    'Gute Organisation ist halbe Arbeit.',
  ],
  ueberfaellig: [
    'Liegen geblieben? Jetzt ist ein guter Moment zum Nachholen.',
    'Einmal kurz sortieren, dann geht es weiter.',
    'Nicht perfekt, aber dran: Das zählt.',
    'Rückstand ist kein Stillstand. Fang mit einer Aufgabe an.',
  ],
  ohnePrio: [
    'Was ist heute wirklich wichtig?',
    'Erst sortieren, dann loslegen.',
    'Wichtig oder nur dringend? Du entscheidest.',
  ],
  heute: [
    'Heute ist etwas fällig. Du schaffst das.',
    'Ein Blick auf heute, dann ran an die Arbeit.',
  ],
  leer: [
    'Alles erledigt. Stark!',
    'Freie Bahn: Zeit für eigene Ziele.',
  ],
} as const;

export interface Lage {
  offen: number;
  ueberfaellig: number;
  heute: number;
  ohnePrio: number;
}

let letzter: string | null = null;

/** Wählt einen Spruch; nie zweimal hintereinander derselbe. `zufall` ist für Tests austauschbar. */
export function waehleSpruch(lage: Lage, zufall: () => number = Math.random): string {
  const situativ: readonly string[] =
    lage.offen === 0 ? SPRUECHE.leer
      : lage.ueberfaellig > 0 ? SPRUECHE.ueberfaellig
        : lage.heute > 0 ? SPRUECHE.heute
          : lage.ohnePrio > 0 ? SPRUECHE.ohnePrio
            : [];
  // Ist nichts offen, immer situativ; sonst in etwa jedem zweiten Fall
  const pool: readonly string[] = situativ.length && (lage.offen === 0 || zufall() < 0.5) ? situativ : SPRUECHE.allgemein;
  const auswahl = pool.length > 1 ? pool.filter((s) => s !== letzter) : pool;
  const spruch = auswahl[Math.floor(zufall() * auswahl.length) % auswahl.length];
  letzter = spruch;
  return spruch;
}
