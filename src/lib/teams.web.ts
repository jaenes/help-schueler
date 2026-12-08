import {
  createNestablePublicClientApplication,
  InteractionRequiredAuthError,
  type AccountInfo,
  type IPublicClientApplication,
} from '@azure/msal-browser';
import { app, authentication, nestedAppAuth } from '@microsoft/teams-js';
import { config, datenScopes } from './config';

export interface TeamsSitzung {
  holeToken: (scopes?: string[]) => Promise<string>;
  /** naa = Nested App Authentication (empfohlen), sso = klassisches Teams-SSO als Rückfall */
  verfahren: 'naa' | 'sso';
}

/**
 * Läuft die App als Teams-Tab? Das Manifest ruft die App mit ?teams=1 auf.
 * So wartet die normale Web-Version nicht auf eine Teams-Initialisierung.
 */
function inTeams(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('teams');
}

export async function teamsAnmeldung(): Promise<TeamsSitzung | null> {
  if (!inTeams()) return null;
  // Außerhalb von Teams antwortet niemand – nicht endlos warten
  await Promise.race([
    app.initialize(),
    new Promise((_, nein) => setTimeout(() => nein(new Error('Teams antwortet nicht. Bitte die App in Teams öffnen.')), 8000)),
  ]);
  const ctx = await app.getContext();

  if (nestedAppAuth.isNAAChannelRecommended()) {
    const pca: IPublicClientApplication = await createNestablePublicClientApplication({
      auth: {
        clientId: config.clientId,
        authority: `https://login.microsoftonline.com/${ctx.user?.tenant?.id ?? config.tenantId}`,
      },
    });
    const loginHint = ctx.user?.loginHint ?? ctx.user?.userPrincipalName;

    const holeToken = async (scopes: string[] = datenScopes) => {
      const konto: AccountInfo | null =
        pca.getActiveAccount() ?? (loginHint ? pca.getAccount({ loginHint }) : null);
      try {
        const res = konto
          ? await pca.acquireTokenSilent({ scopes, account: konto })
          : await pca.ssoSilent({ scopes, loginHint });
        pca.setActiveAccount(res.account);
        return res.accessToken;
      } catch (e) {
        if (!(e instanceof InteractionRequiredAuthError)) throw e;
        // z. B. fehlende Zustimmung: Teams zeigt einmalig ein Anmeldefenster
        const res = await pca.acquireTokenPopup({ scopes, loginHint });
        pca.setActiveAccount(res.account);
        return res.accessToken;
      }
    };
    return { holeToken, verfahren: 'naa' };
  }

  // Ältere Teams-Clients: klassisches SSO liefert nur ein Token für die eigene App (webApplicationInfo).
  // Damit kann man Graph nicht direkt aufrufen – das ginge nur über ein Backend (On-Behalf-Of).
  if (config.datenquelle === 'graph') {
    throw new Error('Diese Teams-Version wird nicht unterstützt. Bitte Teams aktualisieren oder die App im Browser über teams.microsoft.com öffnen.');
  }
  return {
    holeToken: (scopes?: string[]) => {
      if (scopes) return Promise.reject(new Error('Diese Teams-Version unterstützt die Selbstorganisation nicht. Bitte Teams aktualisieren.'));
      return authentication.getAuthToken();
    },
    verfahren: 'sso',
  };
}
