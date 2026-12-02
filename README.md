# SchulPilot

Hausaufgaben, Stundenplan, Noten, Lernassistent, Vokabeltrainer und Text zu Handschrift –
als Cloudflare Worker mit D1-Datenbank.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `src/server.js` | Server (API, Anmeldung, Datenbank, KI-Anbindung) |
| `src/page/index.html` | Seitengerüst; bindet Styles und Skripte per `/*@include …*/` ein |
| `src/page/styles/` | `base.css` (ursprüngliche Styles), `design.css` (Design-Schicht, neuere Komponenten) |
| `src/page/client/` | Browser-Skripte, z. B. `app.js` (Hauptteil), `handwriting.js`, `shell.js` (Navigation, Suche, Fokus-Timer) |
| `public/fonts/` | selbst gehostete Schriften mit Lizenzen |
| `worker.js` | **gebaut** – nicht direkt bearbeiten |
| `dist/worker-mit-schriften.js` | **gebaut** – eine Datei mit eingebetteten Schriften, zum Einfügen im Cloudflare-Editor |

## Arbeiten am Code

```bash
npm install
npm run build     # erzeugt worker.js und dist/worker-mit-schriften.js aus src/
npm test          # Browser-Tests mit lokaler Datenbank (wrangler dev + Chromium)
npm test -- noten # nur Tests, deren Name „noten“ enthält
npm run format    # Quelltexte einheitlich formatieren
```

Nach jeder Änderung in `src/` einmal `npm run build` ausführen und die gebauten Dateien mit committen.
Die GitHub-Prüfung „Tests“ schlägt fehl, wenn sie nicht aktuell sind.

## Veröffentlichen

- **Cloudflare-Editor / per Hand:** Inhalt von `dist/worker-mit-schriften.js` als `worker.js` des Workers
  `hausaufgaben` einfügen und veröffentlichen. Die Schriften sind darin enthalten.
- **wrangler:** `npx wrangler deploy` lädt `worker.js` und den Ordner `public/` hoch (braucht ein Cloudflare-API-Token).

Neue Datenbankspalten und -tabellen legt der Server beim ersten Zugriff selbst an.
