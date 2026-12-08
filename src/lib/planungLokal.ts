import { Platform } from 'react-native';
import { pruefePlanung, type Planung } from './planung';

/**
 * Rückfall, wenn das OneDrive (noch) nicht erreichbar ist: Planung nur auf diesem Gerät.
 * Web/Teams: localStorage, getrennt je Konto. iOS/Android: vorerst nur im Arbeitsspeicher.
 */
const speicher = new Map<string, string>();

function ablage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return {
    getItem: (k) => speicher.get(k) ?? null,
    setItem: (k, v) => void speicher.set(k, v),
    removeItem: (k) => void speicher.delete(k),
  };
}

const schluessel = (konto: string) => `help.selbstorga.${konto}`;

export function ladeLokal(konto: string): Planung | null {
  try {
    const roh = ablage().getItem(schluessel(konto));
    return roh ? pruefePlanung(JSON.parse(roh)) : null;
  } catch {
    return null;
  }
}

export function speichereLokal(konto: string, plan: Planung) {
  try {
    ablage().setItem(schluessel(konto), JSON.stringify(plan));
  } catch {
    /* Speicher voll oder gesperrt – dann eben nur für diese Sitzung */
  }
}

export function loescheLokal(konto: string) {
  try {
    ablage().removeItem(schluessel(konto));
  } catch {
    /* egal */
  }
}

/** Konto-ID (oid) aus dem Access Token – nur, um lokale Planungen verschiedener Schüler zu trennen. */
export function kontoAusToken(token: string): string {
  try {
    const teil = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(typeof atob === 'function' ? atob(teil) : '') as { oid?: string };
    return json.oid ?? 'unbekannt';
  } catch {
    return 'unbekannt';
  }
}
