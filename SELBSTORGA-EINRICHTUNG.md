# Selbstorganisation einrichten

Die Seite **Selbstorganisation** zeigt die Teams-Aufgaben (Assignments) der Schüler als Kanban-Board
(Geplant / In Arbeit / Erledigt), als Eisenhower-Matrix und im Wochenkalender. Schüler können eigene
Aufgaben anlegen. Die Planung liegt privat im OneDrive des Schülers (`Apps/HeLP App/selbstorganisation.json`).

Demo ohne Anmeldung: https://jaenes.github.io/help-schueler/selbstorga?demo=1

## 1. Berechtigungen in der Entra-App „HeLP App“ (einmalig, als Admin)

1. Entra Admin Center → **App-Registrierungen** → Reiter **Alle Anwendungen** → „HeLP App“
   (Client-ID `d3d87494-0289-452b-a2ad-2be864e43598`).
2. **API-Berechtigungen** → **Berechtigung hinzufügen** → **Microsoft Graph** → **Delegierte Berechtigungen**:
   - `EduAssignments.ReadBasic` – eigene Teams-Aufgaben und Abgabestatus lesen (ohne Noten/Feedback)
   - `EduRoster.ReadBasic` – Namen der eigenen Klassenteams (z. B. „BWL 11a“)
   - `Files.ReadWrite.AppFolder` – nur der App-Ordner im eigenen OneDrive
3. **Administratorzustimmung für „BBS II …“ erteilen** klicken. Alle drei Zeilen müssen danach den grünen Haken zeigen.

Nichts davon ist eine Anwendungsberechtigung: Die App sieht immer nur, was der angemeldete Schüler selbst sehen darf.
Solange die Zustimmung fehlt, läuft das Dashboard normal weiter. Die Seite Selbstorganisation zeigt dann einen Hinweis,
eigene Aufgaben funktionieren trotzdem (nur auf dem Gerät gespeichert).

Ein neues Teams-Paket ist **nicht** nötig. Die Seite ist nach dem Zusammenführen in `main` automatisch live.

## 2. OneDrive vorab einrichten (empfohlen)

OneDrive wird erst beim ersten Öffnen angelegt. Wer es nie geöffnet hat, sieht in der App den Hinweis
„Öffne einmal OneDrive“ und plant bis dahin nur auf dem Gerät. Vorab einrichten (SharePoint-Admin, PowerShell):

```powershell
Install-Module Microsoft.Online.SharePoint.PowerShell   # einmalig
Connect-SPOService -Url https://bbsiiklde-admin.sharepoint.com
# Mitglieder der Gruppe "HeLP Lernprofis", max. 200 Adressen pro Aufruf
$mails = @("schueler1@bbs2-kl.de", "schueler2@bbs2-kl.de")
Request-SPOPersonalSite -UserEmails $mails -NoWait
```

Die Einrichtung läuft im Hintergrund und kann bis zu 24 Stunden dauern. Voraussetzung: Die Schülerlizenz enthält OneDrive (bei A1/A3 der Fall).

## 3. Test mit dem Testkonto

1. Als Lehrkraft in einem Klassenteam, in dem „Max“ Mitglied ist, eine Aufgabe mit Fälligkeit zuweisen.
2. Als Max die HeLP-App in Teams öffnen → Selbstorganisation. Die Aufgabe steht unter „Geplant“.
3. Aufgabe nach „In Arbeit“ schieben, priorisieren, eigene Aufgabe anlegen.
4. Oben muss „Privat in deinem OneDrive gespeichert“ stehen. In Max' OneDrive liegt danach `Apps/HeLP App/selbstorganisation.json`.
5. In Teams abgeben → in der App „Aktualisieren“ → die Aufgabe steht unter „Erledigt“ mit Badge „Abgegeben“.

## Regeln der Seite (didaktisch)

- **Abgabe in Teams ist die Wahrheit:** Abgegebene Aufgaben landen automatisch in „Erledigt“. Wer eine Teams-Aufgabe nur
  nach „Erledigt“ schiebt, ohne abzugeben, bekommt den roten Hinweis „In Teams noch nicht abgegeben!“ und sie zählt weiter als überfällig.
- **Priorisieren ist eine bewusste Entscheidung:** Es gibt keine automatische Priorität. Neue Aufgaben stehen unter
  „Noch nicht eingeordnet“. Ist eine Frist in ≤ 2 Tagen und der Schüler wählt „nicht dringend“, kommt ein Tipp.
- Abgegebene Aufgaben, deren Frist mehr als 14 Tage zurückliegt, werden ausgeblendet.
- **Überfällige Aufgaben:** Ist die Abgabe in Teams geschlossen (Abgabeende vorbei oder keine verspätete Abgabe erlaubt) und nichts abgegeben,
  verschwindet die Aufgabe automatisch. Bis 14 Tage überfällig bleibt sie im Board. Älteres liegt eingeklappt unter „Überfällig (n)“.
- **Nicht mehr bearbeiten:** Schüler können offene Aufgaben bewusst ablegen. Sie liegen eingeklappt unter „Nicht mehr bearbeiten (n)“
  (mit Reflexionsimpuls) und lassen sich wieder aufnehmen. Die Entscheidung steht in der OneDrive-Datei (`verworfen` mit Zeitpunkt).
