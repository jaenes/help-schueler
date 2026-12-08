/** Native Plattformen (iOS/Android): Teams gibt es hier nicht – siehe teams.web.ts. */
export interface TeamsSitzung {
  holeToken: (scopes?: string[]) => Promise<string>;
  verfahren: 'naa' | 'sso';
}

export async function teamsAnmeldung(): Promise<TeamsSitzung | null> {
  return null;
}
