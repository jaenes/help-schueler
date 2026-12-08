import * as AuthSession from 'expo-auth-session';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { config, datenScopes, echteAnmeldungKonfiguriert } from './config';
import { teamsAnmeldung, type TeamsSitzung } from './teams';

WebBrowser.maybeCompleteAuthSession();

const REFRESH_KEY = 'help.refreshToken';
const SCOPES = ['openid', 'profile', 'offline_access', ...datenScopes];

/** teams = in Microsoft Teams, Anmeldung läuft automatisch über das Teams-Konto */
type Status = 'laedt' | 'abgemeldet' | 'angemeldet' | 'demo' | 'teams';

interface AuthWert {
  status: Status;
  fehler: string | null;
  anmelden: () => Promise<void>;
  demoStarten: () => void;
  abmelden: () => Promise<void>;
  /**
   * Gültiges Access Token (Graph oder Backend-API, je nach Datenquelle), im Demo-Modus null.
   * Mit `scopes` gibt es ein eigenes Graph-Token für genau diese Rechte (z. B. Selbstorganisation).
   */
  holeToken: (scopes?: string[]) => Promise<string | null>;
  bereit: boolean;
  inTeams: boolean;
}

const AuthContext = createContext<AuthWert | null>(null);

// Refresh Token nur in der sicheren Ablage des Geräts (Keychain/Keystore), im Web gar nicht.
const ablage = {
  async lesen() {
    return Platform.OS === 'web' ? null : SecureStore.getItemAsync(REFRESH_KEY);
  },
  async schreiben(wert: string | undefined) {
    if (Platform.OS === 'web') return;
    if (wert) await SecureStore.setItemAsync(REFRESH_KEY, wert);
    else await SecureStore.deleteItemAsync(REFRESH_KEY);
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const discovery = AuthSession.useAutoDiscovery(
    `https://login.microsoftonline.com/${config.tenantId || 'common'}/v2.0`,
  );
  // Im Browser zurück auf die App-Startseite (exakt so in Entra eingetragen). makeRedirectUri
  // würde auf GitHub Pages den Pfad /help-schueler verlieren (https://jaenes.github.io/auth).
  const redirectUri =
    Platform.OS === 'web' && config.webUrl
      ? config.webUrl
      : AuthSession.makeRedirectUri({ scheme: 'helpschueler', path: 'auth' });
  const [request, , promptAsync] = AuthSession.useAuthRequest(
    { clientId: config.clientId || 'demo', scopes: SCOPES, redirectUri, usePKCE: true },
    discovery,
  );

  const [status, setStatus] = useState<Status>('laedt');
  const [fehler, setFehler] = useState<string | null>(null);
  const token = useRef<AuthSession.TokenResponse | null>(null);
  /** Zusatz-Tokens je Scope-Liste (nur Arbeitsspeicher) */
  const zusatz = useRef<Record<string, AuthSession.TokenResponse>>({});
  const teams = useRef<TeamsSitzung | null>(null);

  const uebernehme = useCallback(async (t: AuthSession.TokenResponse) => {
    token.current = t;
    await ablage.schreiben(t.refreshToken);
    setStatus('angemeldet');
  }, []);

  // Beim Start: zuerst prüfen, ob wir in Teams laufen, sonst Refresh Token einlösen
  const [teamsGeprueft, setTeamsGeprueft] = useState(false);
  useEffect(() => {
    // wie bei der Methodenbox: ?demo=1 startet direkt mit Testdaten
    if (Platform.OS === 'web' && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo')) {
      setStatus('demo');
      return;
    }
    teamsAnmeldung()
      .then((s) => {
        if (s) {
          teams.current = s;
          setStatus('teams');
        }
      })
      .catch((e) => {
        setFehler(`Anmeldung über Teams fehlgeschlagen: ${e instanceof Error ? e.message : e}`);
      })
      .finally(() => setTeamsGeprueft(true));
  }, []);

  useEffect(() => {
    if (!teamsGeprueft || teams.current) return;
    if (!echteAnmeldungKonfiguriert) {
      setStatus('abgemeldet');
      return;
    }
    if (!discovery) return;
    (async () => {
      const refreshToken = await ablage.lesen();
      if (!refreshToken) return setStatus('abgemeldet');
      try {
        const t = await AuthSession.refreshAsync({ clientId: config.clientId, refreshToken, scopes: SCOPES }, discovery);
        await uebernehme(t);
      } catch {
        await ablage.schreiben(undefined);
        setStatus('abgemeldet');
      }
    })();
  }, [discovery, uebernehme, teamsGeprueft]);

  const anmelden = useCallback(async () => {
    setFehler(null);
    if (!echteAnmeldungKonfiguriert) {
      setFehler('Die Anmeldung ist noch nicht eingerichtet (fehlende App-Registrierung). Nutze den Demo-Modus.');
      return;
    }
    if (!request || !discovery) return;
    const res = await promptAsync();
    if (res.type !== 'success') {
      if (res.type === 'error') setFehler(res.error?.message ?? 'Anmeldung fehlgeschlagen');
      return;
    }
    try {
      const t = await AuthSession.exchangeCodeAsync(
        {
          clientId: config.clientId,
          code: res.params.code,
          redirectUri,
          scopes: SCOPES,
          extraParams: { code_verifier: request.codeVerifier ?? '' },
        },
        discovery,
      );
      await uebernehme(t);
    } catch (e) {
      setFehler(e instanceof Error ? e.message : 'Anmeldung fehlgeschlagen');
    }
  }, [request, discovery, promptAsync, redirectUri, uebernehme]);

  const holeToken = useCallback(async (scopes?: string[]) => {
    if (status === 'demo') return null;
    if (status === 'teams' && teams.current) return teams.current.holeToken(scopes);
    const t = token.current;
    if (!t || !discovery) throw new Error('Nicht angemeldet');
    if (scopes) {
      // Gleicher Refresh Token, andere Rechte – Microsoft stellt dafür ein eigenes Access Token aus
      const key = scopes.join(' ');
      const vorhanden = zusatz.current[key];
      if (vorhanden && !vorhanden.shouldRefresh()) return vorhanden.accessToken;
      const refreshToken = token.current?.refreshToken;
      if (!refreshToken) throw new Error('Nicht angemeldet');
      const neu = await AuthSession.refreshAsync({ clientId: config.clientId, refreshToken, scopes }, discovery);
      zusatz.current[key] = neu;
      return neu.accessToken;
    }
    if (t.shouldRefresh() && t.refreshToken) {
      const neu = await AuthSession.refreshAsync(
        { clientId: config.clientId, refreshToken: t.refreshToken, scopes: SCOPES },
        discovery,
      );
      await uebernehme(neu);
      return neu.accessToken;
    }
    return t.accessToken;
  }, [status, discovery, uebernehme]);

  const abmelden = useCallback(async () => {
    token.current = null;
    zusatz.current = {};
    await ablage.schreiben(undefined);
    setStatus('abgemeldet');
  }, []);

  const wert = useMemo<AuthWert>(
    () => ({
      status,
      fehler,
      anmelden,
      demoStarten: () => setStatus('demo'),
      inTeams: status === 'teams',
      abmelden,
      holeToken,
      bereit: !echteAnmeldungKonfiguriert || Boolean(request),
    }),
    [status, fehler, anmelden, abmelden, holeToken, request],
  );

  return <AuthContext.Provider value={wert}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth außerhalb von AuthProvider');
  return ctx;
}
