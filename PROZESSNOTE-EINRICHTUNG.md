# Prozessnote einrichten (SharePoint-Listen, Rechte)

Die Prozessnote macht den Arbeitsprozess zu einem HeLP-Plan sichtbar und bewertbar, unabhängig vom Ergebnis. In der Schüler-App heißt das Modul **Prozessreflexion**. Lernende vereinbaren Ziele, reflektieren jede Lernaufgabe und schließen mit einer Abschlussreflexion ab. Die Lehrkraft bewertet in HeLP Desk mit Kriterien K1–K4 und der Abgabe-Pünktlichkeit; daraus wird ein Notenvorschlag.

| Wer | Was |
|---|---|
| **HeLP Desk** (Lehrkraft) | Prozessnote im Plan einschalten und einstellen, je Kursteam starten, Reflexionen lesen, zurückgeben, bewerten, KI-Prüfung, CSV-Export |
| **Schüler-App** (Modul „Prozessreflexion“) | Zielvereinbarung, Reflexion je Lernaufgabe, Abschlussreflexion mit Selbsteinschätzung; Entwürfe bleiben bis zum Abschicken auf dem Gerät |
| **SharePoint** (Site HeLP) | drei Listen, siehe unten |
| **Methodenbox** (Site Methodenbox) | Liste „Methoden“ – die App liest sie für die Methodenauswahl |

Der Aufbau folgt dem Punktekonto ([PUNKTEKONTO-EINRICHTUNG.md](PUNKTEKONTO-EINRICHTUNG.md)). Die Berechtigungsstufe **„Einreichen“**, die Schülergruppe *HeLP Lernprofis* und die Entra-Berechtigung `Sites.ReadWrite.All` von dort werden wiederverwendet. **Ein Flow ist nicht nötig.**

## Überblick

| Liste | Inhalt | Lehrkräfte | Schüler:innen | Schutz |
|---|---|---|---|---|
| **HeLP Prozessnoten** | ein Eintrag je Plan und Kurs: Lernaufgaben, Kompetenzen, Kursliste, Regeln | bearbeiten | lesen | Rechte auf Listenebene |
| **HeLP Reflexionen** | Zielvereinbarung, Reflexionen und Abschluss der Lernenden | alle sehen und bearbeiten | eigene anlegen und lesen, **nicht ändern, nicht löschen** | Stufe „Einreichen“ + „Nur eigene Elemente lesen“ |
| **HeLP Prozessnoten-Bewertung** | Bewertung je Schüler:in: K1–K4, Abgaben, Entschuldigungen, Note, Notiz | bearbeiten | **kein Zugriff** | Rechte auf Listenebene |

Warum das ohne Flow reicht:
- Lernende finden ihre Prozessnote über die **Kursliste** in der Konfiguration (Name und Adresse). Die Liste „HeLP Prozessnoten“ enthält deshalb Namen und Schuladressen der Kursmitglieder. Alle Schüler:innen der Schülergruppe können sie lesen, so wie sie in Teams ohnehin die Mitglieder ihrer Kurse sehen. Die Namen braucht die App für die Auswahl „mit wem“ bei Partner- und Gruppenarbeit.
- Was einmal abgeschickt ist, können Lernende nicht mehr ändern („Einreichen“). Gibt die Lehrkraft einen Teil zurück, setzt sie den Eintrag auf `zurueckgegeben`; die App legt beim erneuten Abschicken einen **neuen** Eintrag an. Der alte bleibt als Verlauf.
- Bewertungen und Noten stehen in einer eigenen Liste, die Lernende gar nicht sehen.

> **Reihenfolge einhalten.** Die Schülergruppe bekommt erst Zugriff, wenn die Listen fertig und geschützt sind.

---

## Schritt 1: Liste „HeLP Prozessnoten“

**Neu → Liste → Leere Liste**, Name `HeLP Prozessnoten`. Spaltennamen **genau so** schreiben (daraus entsteht der interne Name):

| Spalte | Typ | Hinweis |
|---|---|---|
| Titel (vorhanden) | | „Planname · Kurs“ |
| `PlanId` | Eine Textzeile | Kennung des Plans in HeLP Desk, **indiziert** |
| `KursId` | Eine Textzeile | Id des Kursteams, **indiziert** |
| `KursName` | Eine Textzeile | |
| `LehrkraftEmail` | Eine Textzeile | kleingeschrieben |
| `Status` | Auswahl | `aktiv`, `abgeschlossen`; Standard `aktiv` |
| `Konfiguration` | Mehrere Textzeilen | **Nur-Text**, JSON `help-prozessnote/1`, siehe unten |

**Indizes** auf `PlanId` und `KursId`.

**Rechte:** Eindeutige Berechtigungen → alles außer *Besitzer* entfernen → `HeLP Lehrkräfte` → **Bearbeiten**, Schülergruppe → **Lesen**. E-Mail-Einladung abwählen.

---

## Schritt 2: Liste „HeLP Reflexionen“

**Leere Liste**, Name `HeLP Reflexionen`:

| Spalte | Typ | Wer füllt sie | Hinweis |
|---|---|---|---|
| Titel (vorhanden) | | Schüler-App | z. B. „Reflexion LA 2“ |
| `ProzessnoteId` | Zahl | Schüler-App | Id aus „HeLP Prozessnoten“, 0 Dezimalstellen, **indiziert** |
| `StudentEmail` | Eine Textzeile | Schüler-App | kleingeschrieben, **indiziert**; maßgeblich ist trotzdem „Erstellt von“ |
| `Art` | Auswahl | Schüler-App | `ziel`, `la`, `abschluss`, `kons` (Anmeldung zur Konsolidierung) |
| `LernaufgabeId` | Eine Textzeile | Schüler-App | nur bei `la` und `kons` |
| `Inhalt` | Mehrere Textzeilen | Schüler-App | **Nur-Text**, JSON, siehe unten |
| `Status` | Auswahl | Schüler-App (`abgegeben`), Lehrkraft | `abgegeben`, `zurueckgegeben`; Standard `abgegeben` |
| `Rueckmeldung` | Mehrere Textzeilen, Nur-Text | Lehrkraft | Hinweis beim Zurückgeben, die App zeigt ihn an |

**Erweiterte Einstellungen** → *Berechtigungen auf Elementebene*:
- **Lesezugriff:** „Vom Benutzer erstellte Elemente lesen“
- **Erstellungs- und Bearbeitungszugriff:** „Elemente erstellen und vom Benutzer erstellte Elemente bearbeiten“
- **Anlagen:** deaktiviert

> **Bestehende Liste nachrüsten (Konsolidierung, an der BBS II am 18.12.2026 erledigt):** In „HeLP Reflexionen“ → Spalte `Art` bearbeiten → Auswahlmöglichkeit `kons` ergänzen. Ohne diesen Wert lehnt SharePoint die Anmeldung zur Konsolidierung ab; Reflexionen gehen weiter.

**Versionsverwaltung** eingeschaltet lassen.

**Rechte:** Eindeutige Berechtigungen → alles außer *Besitzer* entfernen → `HeLP Lehrkräfte` → **Bearbeiten**, Schülergruppe → **Einreichen**.

> Lehrkräfte lesen diese Liste trotz „Nur eigene Elemente lesen“ vollständig, weil „Bearbeiten“ das Recht *Listen verwalten* enthält. HeLP Desk fragt dafür `Sites.Manage.All` an – wie beim Punktekonto, also keine neue Zustimmung, wenn das dort schon erteilt ist.

---

## Schritt 3: Liste „HeLP Prozessnoten-Bewertung“

**Leere Liste**, Name `HeLP Prozessnoten-Bewertung`:

| Spalte | Typ | Hinweis |
|---|---|---|
| Titel (vorhanden) | | Name der Schülerin / des Schülers |
| `ProzessnoteId` | Zahl | 0 Dezimalstellen, **indiziert** |
| `StudentEmail` | Eine Textzeile | kleingeschrieben, **indiziert** |
| `Bewertung` | Mehrere Textzeilen | **Nur-Text**, JSON, siehe unten |

**Rechte:** Eindeutige Berechtigungen → alles außer *Besitzer* entfernen → `HeLP Lehrkräfte` → **Bearbeiten**. Die Schülergruppe bekommt **keinen** Zugriff.

HeLP Desk legt beim Starten je Kursmitglied einen Eintrag an; „Kursliste abgleichen“ ergänzt später Hinzugekommene.

---

## Schritt 4: Methodenbox lesbar machen

Die App liest die Liste **„Methoden“** der Site `https://bbsiiklde.sharepoint.com/sites/Methodenbox` (Spalten `Title`, `Daten` mit JSON `titel`/`kategorie`/`icon`, `Reihenfolge`). Lernende brauchen darauf **Lesen**; das ist der Fall, wenn die Methodenbox-App bei ihnen schon funktioniert. Neue Methoden erscheinen ohne weiteres Zutun.

Liegt die Methodenbox unter einer anderen Adresse, in `config.json` eintragen:

```json
"sharepoint": { "methodenbox": "bbsiiklde.sharepoint.com:/sites/Methodenbox:" }
```

Klappt das Lesen nicht, zeigt die App eine eingebaute Auswahl. Abschicken geht trotzdem.

---

## Schritt 5: Test

Mit einer Lehrkraft in HeLP Desk:
- [ ] Im Plan **Prozessnote** einschalten (Werkzeugleiste → Prozessnote) und für ein Testteam starten.
- [ ] In „HeLP Prozessnoten“ steht ein Eintrag mit Konfiguration; in „HeLP Prozessnoten-Bewertung“ je Mitglied einer.

Mit einem Testschüler:
- [ ] Die App zeigt sie unter **Prozessreflexion**, sortiert nach Fach.
- [ ] Zielvereinbarung abschicken → danach nur noch ansehen.
- [ ] In „HeLP Reflexionen“ ist der Eintrag sichtbar, aber nicht bearbeitbar oder löschbar.
- [ ] „HeLP Prozessnoten-Bewertung“ ist nicht erreichbar.
- [ ] Ein zweiter Testschüler sieht die Reflexion des ersten nicht.

Zurück in HeLP Desk:
- [ ] Die Reflexion erscheint; **Zurückgeben** mit Hinweis → die App zeigt den Teil als „zurückgegeben“ mit dem Hinweis und lässt ihn neu abschicken.

---

## Datenformate

### Konfiguration (`HeLP Prozessnoten` → `Konfiguration`)

HeLP Desk schreibt sie beim Starten aus dem Plan.

```json
{
  "format": "help-prozessnote/1",
  "fach": "Mathe",
  "thema": "Bruchrechnung",
  "skala": "mss",
  "kompetenzen": ["F1", "F5", "M4", "P5"],
  "anzahlPlan": 3,
  "lernaufgaben": [
    { "id": "la1", "nummer": "1", "titel": "Wie stelle ich einen Anteil als Bruch dar?", "stufe": 0, "sozialform": "Einzelarbeit", "aufgabeId": "…", "faellig": 1765580400000 },
    { "id": "la1v", "nummer": "1.1", "titel": "Wo begegnen mir Brüche im Alltag?", "stufe": 1, "sozialform": "frei", "aufgabeId": null, "faellig": null }
  ],
  "mitglieder": [ { "name": "Ada Muster", "mail": "ada.muster@schule.de" } ],
  "regeln": { "gewichte": { "reflexion": 40, "abgabe": 35, "puenktlich": 25 }, "vertiefungSoll": 0, "bonusJe": 2.5, "bonusMax": 5, "minMethoden": 3, "minSozialformen": 2, "malus": 25 }
}
```

| Feld | Bedeutung |
|---|---|
| `skala` | `mss` (0–15 Notenpunkte) oder `note` (1–6) – für die Selbsteinschätzung |
| `kompetenzen` | Handlungskompetenzcodes des Plans; nur Codes, die Texte hängen als Plakat im Raum |
| `anzahlPlan` | so viele Codes wählen Lernende aus dem Plan (Standard 3) |
| `lernaufgaben[].stufe` | `0` Pflicht, ab `1` Vertiefung (freiwillig, Bonus) |
| `lernaufgaben[].aufgabeId` / `faellig` | die zugeordnete Teams-Aufgabe; HeLP Desk liest daraus Abgabe und Pünktlichkeit |
| `regeln` | Berechnung des Notenvorschlags, siehe unten |

### Inhalt (`HeLP Reflexionen` → `Inhalt`)

```json
// Art "ziel"
{ "plan": [ { "code": "F1", "wie": "…" } ], "zusatz": [ { "code": "P7", "wie": "…" } ],
  "methoden": ["Mindmap"], "methodenWarum": "…", "sozialformen": ["EA", "PA"], "sozialWarum": "…" }
// Art "la"
{ "antwort": "…", "methode": "Mindmap", "methodeSonstiges": "", "methodeWarum": "…",
  "sozialform": "GA", "mitWem": ["Ada Muster", "Ben Beispiel"], "sozialWarum": "…" }
// Art "kons" – Anmeldung zur Konsolidierung, vor der Reflexion; je Lernaufgabe eine, je Plan beliebig viele
{ "methode": "Podcast", "methodeSonstiges": "", "sozialform": "PA", "mitWem": ["Ada Muster"], "wann": "2026-12-21" }   // wann: Wunschtermin, optional ("")
// Art "abschluss"
{ "gelernt": "…", "gutFunktioniert": "…", "andersMachen": "…", "inhaltlich": "…", "selbstnote": 12 }
```

`methode` ist entweder „Methode im HeLP Plan vorgegeben“, eine Grundform, eine Methode aus der Methodenbox oder „Sonstiges“ (dann mit `methodeSonstiges`).

### Bewertung (`HeLP Prozessnoten-Bewertung` → `Bewertung`)

```json
{ "k": [2, 1, 2, 2], "abgabe": { "la1": "puenktlich", "la2": "spaet" }, "entschuldigt": ["la3"], "note": 11, "notiz": "…", "ki": { "…": "…" } }
```

`k` = K1 Plausibilität, K2 Begründung, K3 Reflexionstiefe, K4 Zielbezug, je 0–2. `abgabe` überschreibt, was HeLP Desk aus Teams liest (`puenktlich`, `spaet`, `fehlt`). `entschuldigt` neutralisiert Verspätung und Ballung, z. B. bei Krankheit. `note` ist die von der Lehrkraft festgelegte Note; leer = Vorschlag übernehmen.

### Berechnung des Notenvorschlags (nur HeLP Desk)

- **Arbeitsprozess AP %** = max(0; min(100; Basis · 100 + Bonus) − Malus)
  - Basis = 0,40 · Anteil reflektierter Pflicht-LAs + 0,35 · Anteil abgegebener + 0,25 · Anteil pünktlicher
  - Bonus = min(5; max(0; Vertiefungen − Soll) · 2,5)
  - Malus je 25 %, wenn weniger als 3 verschiedene Methoden oder weniger als 2 Sozialformen genutzt wurden; „Methode im Plan vorgegeben“ zählt als eine Methode. Der Malus greift erst, wenn mindestens so viele Reflexionen vorliegen, wie für die Vielfalt nötig sind.
- **Reflexionsqualität RQ %** = (K1 + K2 + K3 + K4) / 8 · 100
- **Prozessnote %** = Mittelwert aus AP und RQ → Notenpunkte über die MSS-Schwellen 0, 20, 27, 33, 39, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95 → bei Skala `note` die Feinnote (15 = 1+ … 0 = 6).
- **Hinweise ohne Einfluss auf die Note:** Mindestanforderung nicht erfüllt, Selbsteinschätzung weicht um mehr als 3 NP ab, drei oder mehr Reflexionen am selben Tag (Ballung; entschuldigte Lernaufgaben zählen nicht mit).

Gewichte, Soll, Bonus und Malus stellt die Lehrkraft im Plan ein (`regeln`).

### Auswerteregeln

1. **Wer hat geschrieben:** maßgeblich ist „Erstellt von“, nicht `StudentEmail`. Weichen beide ab, zählt der Eintrag nicht.
2. **Gültig** ist je Teil der neueste Eintrag mit `Status` = `abgegeben`. Ist der neueste zurückgegeben, ist der Teil wieder offen.
3. **Reihenfolge** (prüft die App): erst Zielvereinbarung, dann Lernaufgaben, Abschluss erst nach allen Pflicht-Lernaufgaben. Vertiefungen sind freiwillig.

---

## Datenschutz und Pflege

- Reflexionen enthalten persönliche Einschätzungen. Lernende sehen nur ihre eigenen, Bewertungen gar nicht.
- Die KI-Prüfung in HeLP Desk kopiert die Daten **ohne Namen** (S01, S02 …) in die Zwischenablage; welche KI die Lehrkraft nutzt, entscheidet sie selbst nach den Vorgaben der Schule.
- **Abschließen:** In HeLP Desk auf `abgeschlossen` setzen. Die App zeigt dann alles nur noch zum Ansehen.
- **Listenansichtsschwelle:** Abfragen filtern immer auf die indizierte Spalte `ProzessnoteId`.
