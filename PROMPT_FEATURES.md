# Auftrag: Neue Funktionen für SchulPilot (hs.fcerny.dev)

Dieser Text wird in Claude Code im Ordner dieses Repos eingefügt. Arbeite mit den Subagenten in `.claude/agents/`.

## Grundregeln (gelten für alle)
1. Die ganze Seite ist die Datei `worker.js` (HTML als JSON-String + Backend). Es gibt nur EINE Datei, deshalb arbeiten die Agenten **nacheinander, nie gleichzeitig an `worker.js`**. Jede Phase endet mit einem Commit.
2. Zuerst **Bestandsaufnahme** (Agent `worker-bauer`): Lies die aktuelle `worker.js` und `README.md`. Liste auf, welche der Funktionen unten schon ganz oder teilweise existieren (zum Beispiel Notenverlauf, Vokabeln vorlesen, Lernplan-Erinnerung, Offline-Betrieb). **Baue nichts doppelt und nimm nichts weg, was schon da ist.** Zeige mir die Liste und baue danach nur das Fehlende.
3. Immer vom neuesten `worker.js` ausgehen. Änderungen minimal und mit Ersetzungen, die genau einmal passen.
4. Neue Daten gehören in die bestehende Speicherung (`learning-data`) oder in neue D1-Tabellen mit `CREATE TABLE IF NOT EXISTS`. Bestehende Daten nie ändern oder löschen. Passe die Prüfung in `learning-data` (erlaubte Felder, Größen) an, wenn ein neuer Datentyp dazukommt.
5. KI-Funktionen laufen über die bestehende Route `learning-ai` (Limits, Freigabe, Protokoll). Neue Modi eintragen statt neue Wege zu bauen. Kosten klein halten (kleine Modelle, kurze Antworten).
6. Alles auf Deutsch, für Schüler, iPad und Handy zuerst, Hell und Dunkel über die vorhandenen CSS-Variablen.
7. Nach jeder Phase: Agent `tester` (Syntax, Browsertest, Vergleich mit dem Vorgänger), danach bei Phase 3 bis 5 zusätzlich `sicherheits-pruefer`. Fehler zuerst beheben, dann weiter.
8. Veröffentlichen übernehme ich selbst. Am Ende nennst du mir, was getestet wurde und was nicht (echtes iPad, echte KI).

## Aufteilung der Agenten
- **backend-api:** neue Routen, Tabellen, KI-Modi, Limits, Admin-Endpunkte.
- **ui-designer:** Oberflächen, Menüeinträge, leere und ladende Zustände, Barrierefreiheit.
- **worker-bauer:** fügt die Teile zusammen (einziger Agent, der `worker.js` schreibt), prüft den Rundlauf der Datei.
- **tester:** nach jeder Phase.
- **sicherheits-pruefer:** nach Phase 3, 4 und 5 (Teilen, Chat, Uploads, Admin).

## Phase 0: Bestandsaufnahme (`worker-bauer`)
Liste der vorhandenen Funktionen, Vorschlag für die Reihenfolge, Warnung bei Überschneidungen.

## Phase 1: Lernen mit KI (`backend-api` dann `ui-designer`, dann `worker-bauer`)
- **Hausaufgaben-Hilfe mit Foto:** Foto einer Aufgabe, Texterkennung im Browser, KI gibt Schritt-für-Schritt-Hinweise und **nicht die fertige Lösung**. Auf Wunsch „nächster Hinweis“.
- **Mathe-Rechenweg prüfen:** Foto oder Text des Rechenwegs, KI zeigt die Stelle des ersten Fehlers und erklärt ihn.
- **Mündliche Abfrage per Sprache:** KI stellt Fragen aus einem Hefteintrag oder Thema, Antwort per Diktat (Spracheingabe des Geräts, falls verfügbar, sonst Text), KI bewertet. Nutze vorhandene Modi `notes_questions` und `notes_grade`.
- **Referat-Helfer:** aus Thema oder Hefteintrag: Gliederung, Stichpunkte, Quellenvorschläge als Hinweis (keine erfundenen Quellen, Unsicheres kennzeichnen). Ergebnis als Hefteintrag speicherbar.
- **Vokabeln mit Aussprache:** Karten vorlesen mit `speechSynthesis` des Geräts (nur ergänzen, falls es das nicht schon gibt).

## Phase 2: Organisation (`ui-designer` und `backend-api`, `worker-bauer` baut)
- **Notenrechner:** Noten pro Fach (Gewichtung Schulaufgabe, mündlich), Durchschnitt, „Was brauche ich für eine 2?“.
- **Fehlzeiten und Entschuldigungen** mit Datum, Grund, Status.
- **Prüfungs-Countdown** auf der Startseite mit Lernfortschritt.
- **Wochenübersicht:** Hausaufgaben, Arbeiten und Termine auf einer Seite.
- **Unteraufgaben:** Hausaufgaben in abhakbare Teilschritte zerlegen (auch per KI-Vorschlag).

## Phase 3: Motivation
- **Streaks und Abzeichen** für tägliches Lernen.
- **Lern-Timer (Pomodoro)** mit Pausen, zählt die Lernzeit pro Fach (nutzt die vorhandenen `studySessions`, falls möglich).
- **Wöchentliche Zusammenfassung:** Lernzeit, wiederholte Karten, Fächer.

## Phase 4: Klasse und Gruppe (Datenschutz beachten, Nutzer sind oft minderjährig)
- **Lernkarten-Sammlungen per Link teilen:** Link mit Zufallscode, nur lesen, jederzeit widerrufbar.
- **Gemeinsame Mitschrift** für ein Fach in einer Klasse (nur Mitglieder, Besitzprüfung bei jedem Zugriff).
- **Klassen-Pinnwand** für Hinweise (kein Chat mit Fremden, Länge begrenzen, Melden und Löschen durch Klassenadmin). Nutze die vorhandenen Klassen (`classes`).

## Phase 5: Admin (`backend-api`, `ui-designer`)
- **Nutzungs-Dashboard:** KI-Anfragen und geschätzte Kosten pro Tag und Nutzer aus `learning_ai_requests`, Warnung bei hoher Nutzung.
- **Konten sperren oder freigeben** über die vorhandene Tabelle `account_ai_access` und die bestehenden `admin/*`-Endpunkte. Nur für Konten in `schoolpilot_admins`.

## Abschluss
Gib mir: Liste der neuen Funktionen, Liste der bewusst nicht gebauten (weil schon vorhanden), Testbericht, offene Risiken. Eine einzige fertige `worker.js` im Repo-Hauptordner.
