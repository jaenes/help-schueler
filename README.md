# HeLP Schüler-App

Die App zeigt Schülerinnen und Schülern ihr HeLP-Profil: HeLP-Level, die vier Kompetenzen, den Verlauf, das Coaching sowie Ordnungsdienste und Strike-Status. Die Daten kommen aus den SharePoint-Listen **HeLP CheckIns** und **HeLP Lernprofis**.

**Bereitstellung wie bei der Methodenbox:** Die App ist eine Webseite auf GitHub Pages. Teams zeigt sie als persönliche App an, angemeldet wird automatisch über das Teams-Konto. Das Layout passt sich an Handy, Tablet und PC an.

Weil der Code auf Expo/React Native basiert, kann daraus später ohne Neubau auch eine iOS- und Android-App für die Stores entstehen.

![Vorschau auf PC, Tablet und Handy](docs/vorschau.png)

→ **Einrichtung Schritt für Schritt: [TEAMS-EINRICHTUNG.md](TEAMS-EINRICHTUNG.md)**

## Aufbau

```
config.json              Mandant, App-ID, Web-Adresse, API-Adresse (zentrale Einstellungen)
src/app/                 Bildschirme (Expo Router)
  index.tsx              Start/Anmeldung (Teams: automatisch, ?demo=1: Testdaten)
  (tabs)/                Module: Dashboard, Coaching (nur Handy), Prozessreflexion, Punktekonto, Selbstorganisation
  kompetenz/[key].tsx    Erklärtexte der Kompetenzen
src/components/          Ringe, Kacheln, Netzdiagramm, Verlauf …
src/lib/                 Lerntyp-Logik, Datenmodell, Anmeldung (teams.web.ts), API, Modul-Register
backend/                 optionale Azure Function GET /api/me (nur bei datenquelle "backend")
teams/                   Manifest-Vorlage und Icons
werkzeuge/teams-paket.py baut das Teams-Paket (ZIP)
public/                  datenschutz.html (Entwurf), .nojekyll
.github/workflows/       automatische Veröffentlichung auf GitHub Pages
```

## Lokal arbeiten

```bash
npm install
npx expo start --web     # im Browser öffnen, mit ?demo=1 erscheinen die Testdaten
npm test                 # Lerntyp-Logik
npx tsc --noEmit         # Typprüfung
cd backend && npm install && npm test   # Spalten-Mapping des Backends
```

## Neues Modul hinzufügen

1. Den Bildschirm in `src/app/(tabs)/<name>.tsx` anlegen.
2. Das Modul in `src/lib/module.ts` eintragen. Den Eintrag `inVorbereitung` dabei entfernen.
3. Sollen Schüler dabei Daten **schreiben**, braucht das Backend einen eigenen Endpunkt, und die Function bekommt Schreibrechte (Sites.Selected `write`).

## Datenschutz – technische Maßnahmen

- Die Webseite hat keinen direkten Zugriff auf SharePoint. Sie bekommt nur ein Token für die eigene API.
- Das Backend ermittelt die Person **ausschließlich aus dem signierten Token** und liest nur die Spalten, die angezeigt werden. AssessmentNote, Coach, Bemerkungen und Unterschrift werden nie übertragen, ein Test stellt das sicher.
- Lerndaten werden nicht auf dem Gerät gespeichert. Es gibt kein Tracking und keine personenbezogenen Daten im Log.
- Die Personendaten bleiben im Schul-Mandanten. GitHub liefert nur den Programmcode aus.

## Selbstorganisation

Kanban, Eisenhower-Matrix und Wochenkalender für Teams-Aufgaben und eigene TODOs. Logik in `src/lib/planung.ts` (getestet), Graph in `src/lib/planungGraph.ts`, Oberfläche in `src/components/orga/`. Einrichtung und benötigte Berechtigungen: [SELBSTORGA-EINRICHTUNG.md](SELBSTORGA-EINRICHTUNG.md).

## Punktekonto

Bonussystem für einen HeLP-Plan: Die Lehrkraft richtet es in HeLP Desk im Plan ein und startet es je Kursteam. In der App sehen Lernende ihren Kontostand mit Note und Abstand zur nächsten Stufe, ihre Anwesenheit und die Challenges. Sie reichen erledigte Challenges ein (Tag, kurze Notiz, bei eigener Idee ein Punktevorschlag) und verfolgen den Status. Was SharePoint nicht erzwingen kann (Wochenlimit, Höchstzahl je Challenge, Anwesenheit, Zeitraum), prüft die App vor dem Absenden.

Logik in `src/lib/punktekonto.ts` (getestet, dieselben Regeln wie HeLP Desk), Graph in `src/lib/punktekontoGraph.ts`, Oberfläche in `src/app/(tabs)/punktekonto.tsx` und `src/components/punkte/`. Gelesen wird mit den normalen Rechten, das Schreibrecht (`Sites.ReadWrite.All`, delegiert) fordert die App erst beim Einreichen an. SharePoint-Listen, Rechte und Flow: [PUNKTEKONTO-EINRICHTUNG.md](PUNKTEKONTO-EINRICHTUNG.md).

## Offene Punkte

- Das Backend ist noch nicht mit dem echten Mandanten getestet. Die Spaltennamen sind geprüft, die Abfrage der „User Information List“ noch nicht.
- Die Anmeldung über Teams ist nach Microsoft-Doku umgesetzt (Nested App Authentication mit Rückfall auf klassisches Teams-SSO). Getestet werden kann sie erst mit der echten App-Registrierung.
- Die Kompetenz-Icons sind Platzhalter, die SVGs aus der Power App fehlen noch.
- `datenschutz.html` muss mit dem Datenschutzbeauftragten abgestimmt werden.

## Prozessreflexion

In HeLP Desk heißt das Verfahren *Prozessnote*, in der App *Prozessreflexion*. Es macht den Arbeitsprozess zu einem HeLP-Plan sichtbar und bewertbar, unabhängig vom Ergebnis. Die Lehrkraft schaltet sie in HeLP Desk im Plan ein und startet sie je Kursteam. In der App (Modul „Prozessreflexion“, nach Fach sortiert) füllen Lernende zuerst eine **Zielvereinbarung** aus (3 Kompetenzen aus dem Plan, 1–2 aus dem Raster, Methoden und Sozialformen mit Begründung), reflektieren dann **jede Lernaufgabe** (Antwort auf die Frage in 1–3 Sätzen, Methode, Sozialform mit wem und warum; Vertiefungen freiwillig) und schließen mit der **Abschlussreflexion** und einer Selbsteinschätzung ab. Abgeschickt ist abgeschickt – bis dahin bleibt ein Entwurf auf dem Gerät; gibt die Lehrkraft einen Teil zurück, wird er neu geschrieben. Die Methoden kommen aus der Methodenbox (Liste „Methoden“), ergänzt um Grundformen. Logik in `src/lib/prozessnote.ts` (getestet), Graph in `src/lib/prozessnoteGraph.ts`, Oberfläche in `src/components/prozess/`. Einrichtung: [PROZESSNOTE-EINRICHTUNG.md](PROZESSNOTE-EINRICHTUNG.md).
