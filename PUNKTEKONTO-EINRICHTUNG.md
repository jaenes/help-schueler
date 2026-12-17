# Punktekonto einrichten (SharePoint-Listen, Rechte, Flow)

Das Punktekonto ist ein Bonussystem für einen HeLP-Plan: Schülerinnen und Schüler reichen erledigte Challenges ein (z. B. „Aufwärmprogramm angeleitet“), die Lehrkraft bestätigt sie, die bestätigten Punkte ergeben über eine Notentabelle eine Note. Vorlage ist das Punktekonto-Verfahren von Björn Busch (Sport).

| Wer | Was |
|---|---|
| **HeLP Desk** (Lehrkraft) | Punktekonto im Plan konfigurieren, für einen Kurs starten, Anwesenheit erfassen, Einreichungen bestätigen oder ablehnen |
| **Schüler-App** (Modul „Punktekonto“) | Kontostand und Note sehen, Challenges einreichen, eigene Einreichungen verfolgen |
| **SharePoint** (Site HeLP) | drei Listen, siehe unten |

Diese Anleitung richtet SharePoint, den Flow und die Entra-Berechtigung ein.

**Stand 09.12.2026:** Schritte 1 bis 4 sind auf der HeLP-Site erledigt. Die Schülergruppe ist die Microsoft-365-Gruppe *HeLP Lernprofis* (SharePoint-Id 468), die Stufe „Einreichen“ hat die Id 1073741926. Offen sind Flow 3 (Schritt 5) und die Entra-Berechtigung (Schritt 6).

Was ohne die offenen Schritte passiert:
- **Ohne Flow 3** sehen Lernende ihre Anwesenheit nicht. Die App findet ihr Punktekonto dann über ihre Kursteams (braucht `EduRoster.ReadBasic` wie die Selbstorganisation), Punkte und Einreichen funktionieren.
- **Ohne `Sites.ReadWrite.All`** sehen Lernende Kontostand und Challenges, beim Einreichen kommt „Einreichen ist noch nicht freigeschaltet“.

## Überblick

| Liste | Inhalt | Lehrkräfte | Schüler:innen | Schutz |
|---|---|---|---|---|
| **HeLP Punktekonten** | ein Eintrag je Plan und Kurs: Zeitraum, Challenges, Notentabelle | bearbeiten | lesen | Rechte auf Listenebene; enthält keine Personendaten |
| **HeLP Punktekonto-Teilnahme** | ein Eintrag je Schüler:in und Konto: wer dabei ist, Anwesenheit | bearbeiten | nur den eigenen Eintrag lesen | Flow 3 setzt Rechte pro Eintrag (wie „HeLP Schülerstatus“) |
| **HeLP Punkte** | die Einreichungen | alle sehen und bearbeiten | eigene anlegen und lesen, **nicht ändern, nicht löschen** | Berechtigungsstufe „Einreichen“ + „Nur eigene Elemente lesen“, kein Flow |

Warum die Einreichungen keinen Flow brauchen: Schüler:innen dürfen dort nur **hinzufügen und anzeigen**. Was sie einmal eingereicht haben, können sie nicht mehr ändern, also auch nicht selbst auf „bestätigt“ setzen. Die Listeneinstellung „Nur eigene Elemente lesen“ sorgt dafür, dass sie die Einreichungen der anderen nicht sehen. Lehrkräfte sehen trotzdem alle Einträge, weil sie auf dieser Liste die Stufe **„Entwerfen“** haben: Nur sie (und Vollzugriff) enthält das Recht „Listenverhalten außer Kraft setzen“, das die Sperre aufhebt. „Bearbeiten“ reicht **nicht** – „Listen verwalten“ hebt die Sperre nicht auf, Lehrkräfte sähen dann nur eigene Einträge, also keine.

> **Reihenfolge einhalten.** Schüler:innen bekommen erst in Schritt 4 Zugriff, nachdem die Listen fertig und geschützt sind.

---

## Schritt 0: Werte nachschlagen

Aus FLOWS-EINRICHTUNG.md bekannt (Stand 06.12.2026):

| Gruppe | Id |
|---|---|
| Besitzer von HeLP - Kernteam | **3** |
| HeLP Lehrkräfte | **465** |

Neu gebraucht wird eine Gruppe, in der **alle Schüler:innen** sind, die HeLP nutzen, z. B. die Entra-/M365-Gruppe „HeLP Lernprofis“ (siehe SELBSTORGA-EINRICHTUNG.md). Sie wird in Schritt 2 und 4 direkt bei der Liste berechtigt und braucht keine Rolle auf der Site. **Lehrkräfte dürfen in dieser Gruppe sein, das schadet nicht.**

---

## Schritt 1: Berechtigungsstufe „Einreichen“ anlegen

Website-Einstellungen → **Websiteberechtigungen** → oben **Berechtigungsstufen** → **Berechtigungsstufe hinzufügen**:

- **Name:** `Einreichen`
- **Beschreibung:** `Elemente hinzufügen und anzeigen, nicht bearbeiten oder löschen (HeLP Punkte)`
- **Listenberechtigungen:** nur **Elemente hinzufügen** und **Elemente anzeigen**
- **Websiteberechtigungen:** nur **Seiten anzeigen** und **Öffnen** (werden beim Anhaken oben meist automatisch mit gesetzt)
- Alles andere aus, insbesondere *Elemente bearbeiten*, *Elemente löschen* und *Versionen anzeigen*.

Erstellen.

---

## Schritt 2: Liste „HeLP Punktekonten“

**Neu → Liste → Leere Liste**, Name `HeLP Punktekonten`. Spalten anlegen, **Namen genau so schreiben** (ohne Leerzeichen und Umlaute, daraus entsteht der interne Name; den Anzeigenamen kann man danach beliebig ändern):

| Spalte | Typ | Hinweis |
|---|---|---|
| Titel (vorhanden) | | „Planname · Kurs“, nur zur Übersicht |
| `PlanId` | Eine Textzeile | Kennung des Plans in HeLP Desk, **indiziert** |
| `KursId` | Eine Textzeile | Id des Kursteams in Teams, **indiziert** |
| `KursName` | Eine Textzeile | |
| `LehrkraftEmail` | Eine Textzeile | wer das Konto angelegt hat, kleingeschrieben |
| `Beginn` | Eine Textzeile | `JJJJ-MM-TT` |
| `Ende` | Eine Textzeile | `JJJJ-MM-TT` |
| `Status` | Auswahl | `aktiv`, `abgeschlossen`; Standard `aktiv` |
| `Konfiguration` | Mehrere Textzeilen | **Nur-Text** (nicht „Erweiterter Text“), JSON im Format `help-punktekonto/1`, siehe unten |

Daten sind absichtlich Textspalten: SharePoint-Datumsspalten liefern über Graph Uhrzeiten in UTC, dadurch verrutscht ein Tag leicht. Text im Format `JJJJ-MM-TT` lässt sich trotzdem richtig sortieren und vergleichen.

**Indizes:** Listeneinstellungen → **Indizierte Spalten** → je einen Index auf `PlanId` und `KursId`.

**Rechte:** Listeneinstellungen → **Berechtigungen für diese Liste** → **Eindeutige Berechtigungen** (Vererbung beenden) → alle Gruppen außer *Besitzer* entfernen → **Berechtigungen erteilen**:
- `HeLP Lehrkräfte` → **Bearbeiten**
- Schülergruppe (Schritt 0) → **Lesen**

Jeweils die E-Mail-Einladung abwählen.

---

## Schritt 3: Liste „HeLP Punktekonto-Teilnahme“

**Leere Liste**, Name `HeLP Punktekonto-Teilnahme`:

| Spalte | Typ | Hinweis |
|---|---|---|
| Titel (vorhanden) | | Name der Schülerin / des Schülers |
| `KontoId` | Zahl | Id des Eintrags in „HeLP Punktekonten“, 0 Dezimalstellen, **indiziert** |
| `StudentEmail` | Eine Textzeile | kleingeschrieben, **indiziert** |
| `Anwesenheit` | Mehrere Textzeilen | **Nur-Text**, JSON, siehe unten |

**Rechte:** Eindeutige Berechtigungen → alles außer *Besitzer* entfernen → `HeLP Lehrkräfte` → **Bearbeiten**. Die Schülergruppe bekommt hier **keinen** Zugriff. Den bekommt jede:r nur für den eigenen Eintrag, durch Flow 3.

---

## Schritt 4: Liste „HeLP Punkte“

**Leere Liste**, Name `HeLP Punkte`:

| Spalte | Typ | Wer füllt sie | Hinweis |
|---|---|---|---|
| Titel (vorhanden) | | Schüler-App | Name der Challenge |
| `KontoId` | Zahl | Schüler-App | 0 Dezimalstellen, **indiziert** |
| `StudentEmail` | Eine Textzeile | Schüler-App | kleingeschrieben, **indiziert**; maßgeblich ist trotzdem „Erstellt von“, siehe Auswerteregeln |
| `ChallengeId` | Eine Textzeile | Schüler-App | `id` aus der Konfiguration |
| `EP` | Zahl | Schüler-App, Lehrkraft beim Bestätigen | bei „Deine Idee“ ein Vorschlag, die Lehrkraft setzt den endgültigen Wert |
| `Datum` | Eine Textzeile | Schüler-App | Unterrichtstag, `JJJJ-MM-TT` |
| `Notiz` | Mehrere Textzeilen, Nur-Text | Schüler-App | kurze Begründung |
| `Status` | Auswahl | Schüler-App (`eingereicht`), Lehrkraft | `eingereicht`, `bestaetigt`, `abgelehnt`; Standard `eingereicht` |
| `Ablehnungsgrund` | Eine Textzeile | Lehrkraft | |
| `LernaufgabeId` | Eine Textzeile | Schüler-App | optional, wenn die Challenge an einer Lernaufgabe hängt |

Die Auswahlwerte bewusst ohne Umlaut schreiben (`bestaetigt`), weil Programme sie vergleichen.

**Erweiterte Einstellungen** (Listeneinstellungen → Erweiterte Einstellungen) → *Berechtigungen auf Elementebene*:
- **Lesezugriff:** „Vom Benutzer erstellte Elemente lesen“
- **Erstellungs- und Bearbeitungszugriff:** „Elemente erstellen und vom Benutzer erstellte Elemente bearbeiten“ (das Bearbeiten verhindert die Stufe „Einreichen“ ohnehin)
- **Anlagen:** deaktiviert

Außerdem unter *Versionsverwaltungseinstellungen* die **Versionsverwaltung** eingeschaltet lassen. So ist nachvollziehbar, wer wann bestätigt oder abgelehnt hat.

**Rechte:** Eindeutige Berechtigungen → alles außer *Besitzer* entfernen → `HeLP Lehrkräfte` → **Entwerfen** (nicht „Bearbeiten“, siehe oben), Schülergruppe → **Einreichen** (Stufe aus Schritt 1).

---

## Schritt 5: Flow 3 „HeLP Punktekonto-Teilnahme freigeben“

Aufbau wie Flow 1 in FLOWS-EINRICHTUNG.md, nur liest er die E-Mail aus der Textspalte, die HeLP Desk beim Anlegen füllt. **Der Flow muss unter einem Konto laufen, das Besitzer des Teams ist.**

1. **Trigger:** SharePoint „Wenn ein Element erstellt wird“, Website `https://bbsiiklde.sharepoint.com/sites/HeLP`, Liste `HeLP Punktekonto-Teilnahme`.
2. **Verfassen** `Email`:
   ```
   toLower(trim(triggerOutputs()?['body/StudentEmail']))
   ```
3. **HTTP-Anforderung** `Benutzer`, POST `_api/web/ensureuser`, Header `Accept` und `Content-Type` = `application/json;odata=nometadata`, Text:
   ```json
   { "logonName": "i:0#.f|membership|@{outputs('Email')}" }
   ```
4. **HTTP-Anforderung**, POST, Vererbung beenden:
   ```
   _api/web/lists/getbytitle('HeLP Punktekonto-Teilnahme')/items(@{triggerOutputs()?['body/ID']})/breakroleinheritance(copyRoleAssignments=false,clearSubscopes=true)
   ```
5. **Drei HTTP-Anforderungen**, POST, Text leer:
   ```
   _api/web/lists/getbytitle('HeLP Punktekonto-Teilnahme')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=3,roledefid=1073741829)
   _api/web/lists/getbytitle('HeLP Punktekonto-Teilnahme')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=465,roledefid=1073741830)
   _api/web/lists/getbytitle('HeLP Punktekonto-Teilnahme')/items(@{triggerOutputs()?['body/ID']})/roleassignments/addroleassignment(principalid=@{body('Benutzer')?['Id']},roledefid=1073741826)
   ```

Speichern. Wird bei einem Teilnahme-Eintrag später die E-Mail geändert, passt der Flow die Rechte nicht an. Dann den Eintrag löschen; HeLP Desk legt ihn beim nächsten Abgleich mit dem Kursteam neu an.

---

## Schritt 6: Entra-Berechtigung der Schüler-App

Bisher liest die Schüler-App nur (`Sites.Read.All`). Zum Einreichen braucht sie Schreibrecht:

Entra → App-Registrierungen → **HeLP App** → API-Berechtigungen → Berechtigung hinzufügen → Microsoft Graph → **Delegierte Berechtigungen** → `Sites.ReadWrite.All` → **Administratorzustimmung erteilen**. `Sites.Read.All` kann danach entfernt werden.

Delegiert heißt: Die App darf nur, was die angemeldete Person in SharePoint ohnehin darf. Schüler:innen können also nur in „HeLP Punkte“ Einträge hinzufügen, weil sie nur dort die Stufe „Einreichen“ haben. Wer die Berechtigung enger fassen will, nimmt stattdessen delegiertes `Sites.Selected` und gibt der App per Graph nur die HeLP-Site frei.

HeLP Desk braucht nichts Neues: Die App „HeLP Desk“ hat `Sites.ReadWrite.All` schon für die Lernprofis.

---

## Schritt 7: Test

Mit dem Konto einer Lehrkraft:
- [ ] In „HeLP Punktekonten“ einen Testeintrag anlegen, Konfiguration = Beispiel unten.
- [ ] In „HeLP Punktekonto-Teilnahme“ einen Eintrag für den Testschüler anlegen (`KontoId` = Id des Testkontos, `StudentEmail` = seine Adresse). Nach etwa einer Minute unter „…“ → **Zugriff verwalten**: nur Besitzer, Lehrkräfte und der Testschüler (Lesen).

Mit dem Testschüler (oder als Besitzer: Websiteberechtigungen → **Berechtigungen prüfen**):
- [ ] „HeLP Punktekonten“: alle Einträge sichtbar, kein „Neu“, nichts änderbar.
- [ ] „HeLP Punktekonto-Teilnahme“: nur der eigene Eintrag.
- [ ] „HeLP Punkte“: **Neu** funktioniert. Danach ist der eigene Eintrag sichtbar, aber nicht bearbeitbar und nicht löschbar.
- [ ] Ein zweiter Testschüler sieht den Eintrag des ersten nicht.
- [ ] Die Lehrkraft sieht beide Einträge und kann den Status ändern.
- [ ] HeLP Lernprofis und HeLP CheckIns sehen für den Testschüler aus wie vorher (nur eigene CheckIns, keine Lernprofis).

---

## Datenformate

### Konfiguration (`HeLP Punktekonten` → `Konfiguration`)

HeLP Desk schreibt sie beim Starten des Kontos aus dem Plan. Die Schüler-App liest sie nur.

```json
{
  "format": "help-punktekonto/1",
  "fach": "Sport",
  "thema": "Ausdauer",
  "skala": "mss",
  "wochenlimit": 2,
  "anwesenheitPflicht": true,
  "mindestAnwesenheit": 50,
  "ideeMaxEp": 10,
  "rhythmus": [ { "wochentag": 1, "beginn": "08:00", "ende": "09:30" } ],
  "ausfall": [ { "datum": "2026-12-23", "grund": "Weihnachtsferien" } ],
  "challenges": [
    { "id": "mitarbeit", "kategorie": "starter", "name": "Mitarbeit/aktive Teilnahme", "icon": "⚡", "ep": 6, "max": 7, "absprache": false, "beschreibung": "Pünktlich im Unterricht, stelle Rückfragen …", "lernaufgabeId": null },
    { "id": "idee", "kategorie": "idee", "name": "Deine Idee", "icon": "💡", "ep": null, "max": 1, "absprache": true, "beschreibung": "… die Punktzahl legt die Lehrkraft fest.", "lernaufgabeId": null }
  ],
  "notentabelle": [ { "min": 95, "max": 999, "note": 15 }, { "min": 0, "max": 20, "note": 0 } ]
}
```

| Feld | Bedeutung |
|---|---|
| `skala` | `mss` (0–15 Notenpunkte), `note` (1–6) oder `punkte` (nur Punktzahl, keine Note) |
| `wochenlimit` | höchstens so viele Einreichungen je Kalenderwoche (ohne abgelehnte); `null` = kein Limit |
| `anwesenheitPflicht` | `true`: einreichen nur für Tage, an denen die Person laut Teilnahme-Eintrag anwesend war |
| `mindestAnwesenheit` | Prozent der erfassten Termine (entschuldigte Fehltage abgezogen), ab denen es eine Note gibt; Standard 50, 0 = aus |
| `rhythmus` | Unterrichtstermine; `wochentag` 1 = Montag … 7 = Sonntag; für den Countdown „noch n Termine“ |
| `ausfall` | Ferien und freie Tage im Zeitraum, schon von HeLP Desk ausgerechnet; die App braucht keinen eigenen Ferienkalender |
| `challenges[].kategorie` | `starter`, `wildcard` oder `idee` |
| `challenges[].ep` | feste Punktzahl; `null` = die Lehrkraft legt sie beim Bestätigen fest (höchstens `ideeMaxEp`) |
| `challenges[].max` | höchstens so oft im Zeitraum (ohne abgelehnte); `null` = unbegrenzt |
| `challenges[].lernaufgabeId` | optional: Lernaufgabe des Plans, zu der die Challenge gehört |
| `notentabelle` | Punktebereiche → Note, `min` und `max` jeweils einschließlich |

Fachnote und eine daraus berechnete Gesamtnote stehen **nicht** in SharePoint. Sie bleiben bei der Lehrkraft in HeLP Desk.

### Anwesenheit (`HeLP Punktekonto-Teilnahme` → `Anwesenheit`)

```json
{ "2026-12-07": true, "2026-12-09": false, "2026-12-11": "u" }
```

Nur Tage, an denen die Lehrkraft Anwesenheit erfasst hat. `true` = anwesend, `false` = entschuldigt gefehlt, `"u"` = unentschuldigt gefehlt. Fehltage, die vor Einführung von `"u"` eingetragen wurden, stehen als `false` und gelten damit als entschuldigt.

### Auswerteregeln (HeLP Desk und Schüler-App rechnen gleich)

1. **Wer hat eingereicht:** Maßgeblich ist „Erstellt von“ (`createdBy`) des Eintrags, nicht die Spalte `StudentEmail`. Weichen beide voneinander ab, zeigt HeLP Desk den Eintrag als auffällig an und zählt ihn nicht.
2. **Was zählt:** Ein Eintrag zählt nur, wenn `Status` = `bestaetigt` **und** „Geändert von“ (`lastModifiedBy`) nicht die einreichende Person ist. Schüler:innen könnten einen Eintrag theoretisch gleich mit `bestaetigt` anlegen. Weil sie ihn danach nicht mehr ändern können, ist er dann von ihnen selbst zuletzt geändert und zählt nicht.
3. **Kontostand** = Summe `EP` der zählenden Einträge des Kontos.
4. **Quote für die Notentabelle** = (erfasste Tage − entschuldigte Fehltage) / erfasste Tage. Nur entschuldigte Fehltage senken sie; unentschuldigte zählen wie Anwesenheit, gleichen also nichts aus. An Fehltagen (beiden Arten) kann man bei `anwesenheitPflicht` nichts einreichen. Unter 100 % wird die Notentabelle anteilig abgesenkt: `min` und `max` jeder Zeile werden mit der Quote multipliziert und gerundet, nur das `max` der obersten Zeile bleibt.
   **Mindestanwesenheit** (`mindestAnwesenheit` in Prozent, Standard und bei älteren Konten ohne Angabe 50, 0 = aus): Die Tabelle sinkt höchstens bis zu diesem Anteil. Liegt die Quote darunter (oder bei 0), gibt es keine Note („nicht bewertbar“). So bringt es nichts, einmal viele Punkte zu sammeln und danach dauerhaft entschuldigt zu fehlen.
5. **Limits** (`max`, `wochenlimit`, Anwesenheit) prüft die Schüler-App beim Einreichen. SharePoint selbst kann sie nicht erzwingen; HeLP Desk weist beim Bestätigen auf Verstöße hin.

---

## Grenzen und Pflege

- **Einträge mit eigenen Rechten:** Nur „HeLP Punktekonto-Teilnahme“ hat Rechte pro Eintrag, ein Eintrag je Schüler:in und Konto. SharePoint empfiehlt höchstens ca. 5.000 solcher Einträge pro Liste. Bei 400 Schüler:innen mit drei Punktekonten im Jahr ist das nach gut vier Jahren erreicht; dann abgeschlossene Konten in eine Archivliste verschieben.
- **Listenansichtsschwelle:** „HeLP Punkte“ wächst schneller (bei zwei Einreichungen pro Woche einige Tausend im Jahr). Abfragen filtern deshalb immer auf die indizierte Spalte `KontoId`.
- **Zurückziehen:** Schüler:innen können eine Einreichung nicht selbst zurückziehen. Die Lehrkraft lehnt sie ab.
- **Konto abschließen:** In HeLP Desk auf `abgeschlossen` setzen. Die Daten bleiben als Nachweis stehen; die Schüler-App zeigt das Konto nur noch zum Ansehen.
