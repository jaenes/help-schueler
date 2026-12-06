# HeLP Schüler-App ohne Azure: Elementrechte per Power Automate

**Ziel:** Jede Schülerin und jeder Schüler kann in SharePoint **nur die eigenen CheckIns** und den **eigenen Status** (Ordnungsdienst, Strike) lesen. Bemerkungen und Unterschrift aus „HeLP Lernprofis“ sehen Schüler nie. Die Lehrer-App bleibt unverändert.

So funktioniert es:

| Liste | Wer liest? | Wie geschützt? |
|---|---|---|
| HeLP CheckIns | Lehrkräfte alle, Schüler nur eigene | Flow 1 setzt beim Anlegen Rechte pro Eintrag |
| HeLP Lernprofis | nur Lehrkräfte | Schüler haben gar keinen Zugriff mehr |
| HeLP Schülerstatus (neu) | Lehrkräfte alle, Schüler nur eigene | Flow 2 spiegelt Ordnungsdienst/Strike, Rechte pro Eintrag |

Die Flows nutzen nur den Standard-Connector **SharePoint** (keine Premium-Lizenz) und **verschicken keine Mails**.

> **Reihenfolge einhalten.** Die Schüler verlieren den breiten Zugriff erst in Schritt 6, wenn alles getestet ist. Bis dahin ändert sich für niemanden etwas.

---

## Schritt 0: Werte nachschlagen

**Erledigt am 06.12.2026.** Die HeLP-Site gehört zur Microsoft-365-Gruppe „HeLP - Kernteam“:

| Gruppe | Id | Rolle in den Flows |
|---|---|---|
| Besitzer von HeLP - Kernteam | **3** | Vollzugriff |
| **HeLP Lehrkräfte** | **465** | Lehrkräfte, Bearbeiten. Mitglieder: Teams „HeLP - Kernteam“ und „HeLP Support“. Keine eigene Berechtigungsstufe auf der Site. |
| Mitglieder von HeLP - Kernteam | 5 | erbt weiter Bearbeiten auf der Site |
| Besucher von HeLP - Kernteam | 4 | wird nicht verwendet, Schüler dürfen hier nicht drin sein |

Wer nach der Fortbildung ins Team „HeLP Support“ kommt, sieht damit automatisch alle CheckIns. Für die übrige Lehrer-App (andere Listen) braucht die Gruppe später „Bearbeiten“ auf der Site.

Stand 06.12.2026: Schüler haben **nirgends** Zugriff auf die HeLP-Site (Site, CheckIns, Lernprofis, Help_StudentCheckinView geprüft). Schritt 6 ist damit nur eine Kontrolle. **Der Flow muss unter einem Konto laufen, das Besitzer des Teams ist**, sonst darf er keine Rechte setzen.

Die folgende allgemeine Beschreibung gilt nur, falls sich das einmal ändert.

Öffne im Browser (als Besitzer der Site):

```
https://bbsiiklde.sharepoint.com/sites/HeLP/_api/web/sitegroups?$select=Id,Title
```

Notiere die **Id** von:
- der Gruppe der **Lehrkräfte** (z. B. „HeLP Lehrkräfte“ oder „HeLP-Mitglieder“) → im Folgenden `LEHRKRAEFTE_ID`
- der Gruppe **„HeLP-Besitzer“** → `BESITZER_ID`

Falls es keine eigene Lehrkräfte-Gruppe gibt, lege sie an (Website-Einstellungen → Websiteberechtigungen → Gruppe erstellen, Berechtigung „Bearbeiten“) und nimm nur Lehrkräfte auf. **Schüler dürfen in keiner dieser Gruppen sein.**

Berechtigungsstufen (fest in SharePoint):

| Stufe | roledefid |
|---|---|
| Lesen | `1073741826` |
| Bearbeiten | `1073741830` |
| Vollzugriff | `1073741829` |

---

## Schritt 1: Listen vorbereiten

**a) HeLP CheckIns:** neue Spalte
- `StudentEmail`, Typ **Eine Textzeile**. Beim Anlegen genau so schreiben (der interne Name entsteht beim ersten Speichern).
- Listeneinstellungen → **Indizierte Spalten** → Index auf `StudentEmail` anlegen.

**b) Neue Liste „HeLP Schülerstatus“** (Leere Liste) mit Spalten:

| Spalte | Typ |
|---|---|
| Titel (vorhanden) | Name des Schülers |
| `StudentEmail` | Eine Textzeile, **indiziert** |
| `LernprofiId` | Zahl |
| `Ordnungsdienst1` | Ja/Nein, Standard Nein |
| `Ordnungsdienst2` | Ja/Nein, Standard Nein |
| `Strike` | Eine Textzeile |

Listeneinstellungen → Berechtigungen für diese Liste → **Eindeutige Berechtigungen** (Vererbung beenden) → Besucher-Gruppe entfernen → **Berechtigungen erteilen** → `HeLP Lehrkräfte` mit „Bearbeiten“ (E-Mail-Einladung abwählen).

---

## Schritt 2: Flow 1 „HeLP CheckIn freigeben“

Power Automate → Erstellen → **Automatisierter Cloud-Flow**.

1. **Trigger:** SharePoint „Wenn ein Element erstellt wird“. Website `https://bbsiiklde.sharepoint.com/sites/HeLP`, Liste `HeLP CheckIns`.

2. **Verfassen** (umbenennen in `Email`):
   ```
   toLower(triggerOutputs()?['body/Student/Email'])
   ```

3. **An SharePoint eine HTTP-Anforderung senden** (umbenennen in `Benutzer`), Methode **POST**:
   - URI: `_api/web/ensureuser`
   - Header: `Accept` = `application/json;odata=nometadata`, `Content-Type` = `application/json;odata=nometadata`
   - Text:
     ```json
     { "logonName": "i:0#.f|membership|@{outputs('Email')}" }
     ```

4. **HTTP-Anforderung**, POST, StudentEmail eintragen, ohne neue Version und ohne „Geändert von“ zu verändern:
   - URI: `_api/web/lists/getbytitle('HeLP CheckIns')/items(@{triggerOutputs()?['body/ID']})/validateUpdateListItem`
   - Header wie oben
   - Text:
     ```json
     { "formValues": [ { "FieldName": "StudentEmail", "FieldValue": "@{outputs('Email')}" } ], "bNewDocumentUpdate": true }
     ```

5. **HTTP-Anforderung**, POST, Vererbung für diesen Eintrag beenden:
   ```
   _api/web/lists/getbytitle('HeLP CheckIns')/items(@{triggerOutputs()?['body/ID']})/breakroleinheritance(copyRoleAssignments=false,clearSubscopes=true)
   ```

6. **Drei HTTP-Anforderungen**, jeweils POST (Text leer):
   ```
   _api/web/lists/getbytitle('HeLP CheckIns')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=3,roledefid=1073741829)
   _api/web/lists/getbytitle('HeLP CheckIns')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=465,roledefid=1073741830)
   _api/web/lists/getbytitle('HeLP CheckIns')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=@{body('Benutzer')?['Id']},roledefid=1073741826)
   ```

Speichern. **Test:** Einen CheckIn mit einem Testschüler anlegen. In der Liste den Eintrag → „…“ → **Zugriff verwalten**: Dort stehen nur Besitzer, Lehrkräfte und der Testschüler (Lesen). Die Spalte StudentEmail ist gefüllt.

---

## Schritt 3: Flow 2 „HeLP Schülerstatus spiegeln“

**Erledigt am 06.12.2026** (gebaut im neuen Designer, Verbindung Jans Konto). Alle HTTP-Aktionen auf die Site HeLP, Liste Schülerstatus per GUID `1c7df90f-480f-42f1-bf4f-bd4c36058c2b` (vermeidet das ü in der URI).

1. **Trigger:** „Wenn ein Element erstellt oder geändert wird“, Liste `HeLP Lernprofis`.
2. **Email** (Verfassen): `toLower(coalesce(triggerBody()?['Name']?['Email'], triggerBody()?['Email']))`
3. **Felder** (Verfassen):
   `addProperty(addProperty(addProperty(addProperty(json('{}'), 'Title', coalesce(triggerBody()?['Name']?['DisplayName'], '')), 'Ordnungsdienst1', not(empty(triggerBody()?['Ordnungsdienste']))), 'Ordnungsdienst2', not(empty(triggerBody()?['Ordnungsdienst2']))), 'Strike', coalesce(triggerBody()?['Strike']?['Value'], ''))`
4. **Vorhanden** (HTTP GET, Header `Accept: application/json;odata=nometadata`):
   `_api/web/lists(guid'…')/items?$select=Id&$top=1&$filter=LernprofiId eq @{triggerBody()?['ID']}`
5. **Bedingung:** `empty(body('Vorhanden')?['value'])` ist gleich `true`
   - **Wahr (neu):**
     - **Anlegen** (POST `…/items`, Header Accept + Content-Type nometadata), Text: `addProperty(addProperty(outputs('Felder'), 'StudentEmail', outputs('Email')), 'LernprofiId', triggerBody()?['ID'])`
     - **Benutzer** (ensureuser wie Flow 1)
     - **Vererbung beenden**, **Recht Besitzer** (3, Vollzugriff), **Recht Lehrkraefte** (465, Bearbeiten), **Recht Schueler** (`body('Benutzer')?['Id']`, Lesen), jeweils auf `items(@{body('Anlegen')?['Id']})`
   - **Falsch (aktualisieren):** **Aktualisieren** (POST `…/items(@{first(body('Vorhanden')?['value'])?['Id']})`, Header `X-HTTP-Method: MERGE`, `IF-MATCH: *`, `Content-Type: application/json;odata=nometadata`), Text: `outputs('Felder')`

Hinweis: Der Abgleich läuft über `LernprofiId`. Wird im Lernprofi später die Person geändert, bleiben die Rechte des alten Schülers am Schülerstatus-Eintrag bestehen. Dann den Eintrag in „HeLP Schülerstatus“ löschen und das Lernprofi einmal speichern.

**Test:** Beim Testschüler in der Lehrer-App einen Ordnungsdienst eintragen. In „HeLP Schülerstatus“ erscheint ein Eintrag, Zugriff nur Besitzer, Lehrkräfte, Testschüler.

---

## Schritt 4: Bestand einmalig freigeben

Für alle bereits vorhandenen Einträge je einen **Sofort-Cloud-Flow** (manuell auslösen):

- **CheckIns:** „Elemente abrufen“ `HeLP CheckIns` (Einstellungen → Paginierung an, Schwellenwert 5000) → **Auf alle anwenden** → darin die Aktionen 2 bis 6 aus Flow 1. Statt `triggerOutputs()?['body/…']` steht dann `items('Auf_alle_anwenden')?['…']`.
- **Lernprofis:** „Elemente abrufen“ `HeLP Lernprofis` → Auf alle anwenden → Logik aus Flow 2.

Tipp: In Flow 1 die Aktionen markieren → „Kopieren“ und im neuen Flow in die Schleife einfügen, dann nur die Ausdrücke anpassen.

---

## Schritt 5: Entra-Berechtigung für die App

Entra → App-Registrierungen → **HeLP App** → API-Berechtigungen → Berechtigung hinzufügen → **Microsoft Graph** → **Delegierte Berechtigungen** → `Sites.Read.All` → hinzufügen → **Administratorzustimmung erteilen**.

Delegiert bedeutet: Die App kann nur lesen, was die angemeldete Person in SharePoint ohnehin lesen darf. Der Schutz liegt also in den Elementrechten aus Schritt 2 bis 4.

---

## Schritt 6: Breiten Schülerzugriff entfernen (erst nach erfolgreichem Test!)

Website-Einstellungen → **Websiteberechtigungen**: Prüfen, wie Schüler heute Zugriff haben (z. B. Mitglied in „HeLP-Besucher“/„HeLP-Mitglieder“ oder „Jeder außer externen Benutzern“). Diesen Zugriff entfernen.

Danach mit einem Schülerkonto prüfen (oder als Besitzer: Websiteberechtigungen → **Berechtigungen prüfen** → Schülerkonto eingeben):
- HeLP CheckIns: nur eigene Einträge, Stufe „Lesen“
- HeLP Lernprofis: **kein** Zugriff
- HeLP Schülerstatus: nur eigener Eintrag

SharePoint vergibt automatisch „Beschränkter Zugriff“ auf Site und Liste. Das ist normal und erlaubt nur den Weg zum freigegebenen Eintrag.

> **Achtung:** Falls Schüler bisher selbst die Power App nutzen, sehen sie danach dort keine Lernprofi-Daten mehr. Die Teams-App ersetzt diese Ansicht.

---

## Grenzen und Pflege

- SharePoint empfiehlt höchstens **ca. 5.000 Einträge mit eigenen Rechten pro Liste** (hartes Limit 50.000). Bei rund 400 Schülern mit 4 CheckIns pro Jahr ist das nach etwa drei Jahren erreicht. Dann alte Schuljahre in eine Archivliste verschieben.
- Wird bei einem CheckIn nachträglich der Schüler geändert, passt Flow 1 die Rechte nicht an (er reagiert nur auf neue Einträge). In dem Fall den Eintrag löschen und neu anlegen.
- Wenn die Schule später doch ein Azure-Abo bezahlt: In `config.json` `"datenquelle": "backend"` setzen und das Backend nach TEAMS-EINRICHTUNG.md einrichten. Die Elementrechte schaden dann nicht.
