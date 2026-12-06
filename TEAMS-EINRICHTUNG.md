# HeLP Schüler-App in Teams einrichten

> **Stand 06.12.2026: Variante ohne Azure ist aktiv** (`"datenquelle": "graph"` in config.json). Die App liest direkt aus SharePoint, geschützt durch Elementrechte. Einrichtung: **FLOWS-EINRICHTUNG.md**. Abschnitt 3 (Azure Function) gilt nur, wenn die Schule später ein Azure-Abo bezahlt.

Die Einrichtung läuft wie bei der Methodenbox: eine Webseite auf GitHub Pages, die Teams als persönliche App anzeigt. Die Anmeldung erfolgt automatisch über das Teams-Konto.

Dazu kommt eine kleine **Azure Function** im Schul-Mandanten. Sie gibt jedem Schüler nur seine eigenen CheckIns heraus, und zwar ohne Lehrernotizen.

```
Teams (persönliche App „HeLP“)
  └─ lädt https://jaenes.github.io/help-schueler/?teams=1   (GitHub Pages)
       ├─ Anmeldung: Teams-Konto (Entra-App „HeLP App“, Nested App Authentication)
       └─ GET /api/me → Azure Function (Schul-Mandant)
             └─ Graph, App-Berechtigung Sites.Selected → SharePoint /sites/HeLP
                  ├─ HeLP CheckIns    (nur eigene Einträge, nur freigegebene Spalten)
                  └─ HeLP Lernprofis  (Ordnungsdienste, Strike)
```

## 1. Repository und GitHub Pages

1. Ein Repository `jaenes/help-schueler` anlegen und den Projektordner hochladen.
2. Unter **Settings → Pages** als Quelle „GitHub Actions“ wählen.
3. Ab dann veröffentlicht jeder Push auf `main` die Web-App automatisch (`.github/workflows/pages.yml`). Nach etwa zwei Minuten ist sie live.
4. Zum Testen `https://jaenes.github.io/help-schueler/?demo=1` aufrufen.

> Heißt das Repository anders, müssen `experiments.baseUrl` in `app.json` und `webUrl` in `config.json` angepasst werden.

## 2. Entra-App „HeLP App“ (eine Registrierung für alles)

Entra Admin Center → App-Registrierungen → **Neue Registrierung**:
- **Name:** HeLP App. **Kontotyp:** nur dieses Verzeichnis.

Danach:
1. **Authentifizierung → Plattform hinzufügen → Single-Page-Anwendung** mit diesen Umleitungs-URIs:
   - `brk-multihub://jaenes.github.io` (für die Anmeldung in Teams, ohne Pfad)
   - `https://jaenes.github.io/help-schueler/` (für die Web-Version außerhalb von Teams)
2. **API verfügbar machen:**
   - App-ID-URI: `api://jaenes.github.io/<Anwendungs-ID>`
   - Scope `access_as_user` hinzufügen, Zustimmung durch Administratoren und Benutzer.
   - Nur als Rückfall für ältere Teams-Versionen diese Clientanwendungen autorisieren:
     - `1fec8e78-bce4-4aaf-ab1b-5451cc387264` (Teams Desktop/Mobil)
     - `5e3ce6c0-2b1f-4285-8d4b-75ee78787346` (Teams Web)
3. **Manifest:** `"requestedAccessTokenVersion": 2` setzen.
4. **API-Berechtigungen:** `HeLP App → access_as_user` hinzufügen und die **Administratorzustimmung** erteilen. Dann sehen die Schüler keinen Zustimmungsdialog.
5. Die Anwendungs-ID und die Verzeichnis-ID in `config.json` eintragen (`clientId`, `tenantId`).

## 3. Azure Function (Ordner `backend/`)

1. Eine Function App anlegen: Node 22, Verbrauchsplan, Region Westeuropa oder Deutschland. **Personendaten bleiben im Schul-Mandanten.**
2. `backend/` bereitstellen (VS Code, Erweiterung „Azure Functions“ → Deploy).
3. Unter **Umgebungsvariablen** die Werte aus `backend/local.settings.example.json` eintragen:
   - `API_CLIENT_ID` = Anwendungs-ID von „HeLP App“
   - `API_SCOPE` = `access_as_user`
   - `SITE_ID`, `LIST_CHECKINS` und `LIST_LERNPROFIS` sind schon passend ausgefüllt.
4. **CORS:** `https://jaenes.github.io` eintragen.
5. **Identität → Systemseitig zugewiesen:** einschalten.
6. Der verwalteten Identität die Graph-Anwendungsberechtigung **Sites.Selected** geben (PowerShell, einmalig):
   ```powershell
   Connect-MgGraph -Scopes "AppRoleAssignment.ReadWrite.All","Application.Read.All"
   $mi    = Get-MgServicePrincipal -Filter "displayName eq '<Name der Function App>'"
   $graph = Get-MgServicePrincipal -Filter "appId eq '00000003-0000-0000-c000-000000000000'"
   $rolle = $graph.AppRoles | Where-Object Value -eq "Sites.Selected"
   New-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $mi.Id -PrincipalId $mi.Id -ResourceId $graph.Id -AppRoleId $rolle.Id
   ```
7. Leserecht **nur auf die HeLP-Site** geben (Graph Explorer, als SharePoint-Admin):
   ```http
   POST https://graph.microsoft.com/v1.0/sites/bbsiiklde.sharepoint.com:/sites/HeLP:/permissions
   { "roles": ["read"], "grantedToIdentities": [{ "application": { "id": "<appId der verwalteten Identität>", "displayName": "HeLP App API" } }] }
   ```
8. Die Adresse der Function App in `config.json` als `apiBaseUrl` eintragen und pushen.

## 4. SharePoint

- In beiden Listen die Spalten **Student** bzw. **Name** indizieren (Listeneinstellungen → Indizierte Spalten).
- **Schülerrechte prüfen:** Schüler brauchen für die App **keine** Rechte auf „HeLP CheckIns“ und „HeLP Lernprofis“. Falls sie heute Leserechte haben, sollten diese entfernt werden. Sonst sehen sie über SharePoint die Einträge aller anderen, einschließlich AssessmentNote.

## 5. Teams-Paket bauen und hochladen

```bash
python3 werkzeuge/teams-paket.py
```
Das Skript erzeugt `teams/HeLP-Schueler-<version>.zip`. Diese Datei im **Teams Admin Center → Teams-Apps → Apps verwalten → Hochladen** einspielen.

- Beim Hochladen **nicht „Install app“ für alle wählen**, solange die App nicht mit einem Schülerkonto getestet ist. Zum Testen die App erst einer Testgruppe per Setup-Richtlinie zuweisen.
- Ein neues Paket ist nur nötig, wenn sich das Manifest ändert, also Name, Icons oder App-ID. Dafür in `config.json` die `teams.version` erhöhen. Änderungen an der Webseite allein brauchen kein neues Paket.

## 6. Test-Checkliste

- [ ] `?demo=1` im Browser zeigt die Testdaten.
- [ ] In Teams öffnet sich die App ohne Anmeldedialog, auf Desktop, im Web und auf dem Handy.
- [ ] Mit einem **Schülerkonto** erscheinen genau die eigenen CheckIns.
- [ ] Ein Schüler ohne CheckIns sieht „Noch kein HeLP-Profil“ und keinen Fehler.
- [ ] In den Entwicklertools des Browsers taucht unter Netzwerk → `/api/me` keine AssessmentNote auf.
- [ ] `datenschutz.html` ist mit dem Datenschutzbeauftragten abgestimmt.
