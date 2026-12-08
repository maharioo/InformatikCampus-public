# Architektur

Geplant ist ein modularer Monolith. Die React-PWA und Fastify-API teilen in Produktion einen HTTPS-Origin. Der Reverse Proxy terminiert TLS. Fastify liefert die gebauten Assets aus oder bedient zusammen mit einer statischen Auslieferung dieselbe Domain. PostgreSQL bleibt intern. API-Verträge liegen unter /api/v1 und sollen OpenAPI-Schemas erzeugen. So kann später eine native App dieselbe fachliche API mit einem eigenen Authentifizierungsprofil nutzen.

```mermaid
flowchart LR
  UI[PWA] -->|HTTPS| API[Fastify Monolith]
  UI --> IDB[IndexedDB für Lernen]
  UI --> Worker[Isolierte Laborausführung]
  API --> PG[(PostgreSQL)]
  Redaktion[Versionierte JSON-Inhalte] -->|Prüfen und publizieren| API
  PG --> Backup[Verschlüsselte Backups]
```

| Modul | Zuständigkeit |
| --- | --- |
| Identität und Zugriff | Konten, Sessions, MFA, Schulmitgliedschaften und Klassenrollen |
| Katalog und Redaktion | Lehrpläne, Fassungen, Glossar, Validierung und Publikation |
| Lernplanung | Zuweisung, Fristen, Voraussetzungen, Niveau und Abdeckung |
| Lernen und Synchronisierung | Lernpakete, Versuchsdaten, Fortschritt, Konflikte und XP-Ereignisse |
| Aufgaben und Labore | Typregistrierung, Eingabeverträge, deterministische Bewertung und Testfälle |
| Prüfung und Bewertung | Fixierte Fassungen, Zeit, Autosave, Nachkorrektur, Freigabe und Audit |
| Export und Betrieb | Berechtigte Exporte, Retention, Backup und Wiederherstellung |

Geplante Workspace-Grenzen sind apps/web, apps/api, packages/contracts, packages/task-engine und content. API-Handler delegieren Domänenentscheidungen an das jeweilige Modul. Module greifen auf eigene Datenzugriffsoperationen zu. Mandant und Subjekt kommen aus der authentifizierten Session. SQL-Abfragen und relationale Constraints erzwingen Schulzuordnung. Für PostgreSQL Row Level Security ist ein Machbarkeitstest mit Transaktionen und Connection Pool vorgesehen.

Eine Aufgabe definiert Darstellung, Eingabe- und Resultatschema, Variantenparameter und einen deterministischen Bewerter. Unterrichts- und Prüfungsdaten besitzen getrennte Projektionen. Prüfungsschlüssel und Referenztests bleiben serverseitig. Zufallsvarianten speichern Seed, Generatorversion und effektive Parameter unter dem Versuch. Bewertungsregeln liefern Punktanteile und nachvollziehbare Gründe. Freitext und Projekte erlauben manuelle Rubriken.

Das Tabellenlabor braucht einen begrenzten Formelumfang mit Zellbezügen, Kopieren, Grundrechenarten und Zyklenerkennung. Es prüft Ergebnisse mit geänderten Eingaben und strukturelle Bedingungen wie einen absoluten Bezug. Blockly modelliert Objekte und Methoden ausdrücklich durch eigene Domänenblöcke. Eine begrenzte deklarative Zwischenrepräsentation wird interpretiert. Ein Worker hält die UI frei. Interpreter, Whitelist und Limits begrenzen Sprache, Speicher, Laufzeit und Schritte. Eingereichte Programme werden auch serverseitig mit begrenzten Ressourcen bewertet. Das Digitallabor nutzt fiktive Datensätze und lokale Szenarien.

## Offline-Protokoll

Der Service Worker lädt versionierte statische Assets. Nur explizit heruntergeladene Lernpakete gelangen in IndexedDB. Prüfungsrouten, Antworten und Session-Endpunkte sind Network-only und erhalten no-store. Kontospezifische lokale Daten werden nur für den registrierten Kontext freigegeben. Abmeldung sperrt sofort, löscht Kontospeicher und signalisiert andere Tabs. Scheitert Löschung, bleibt Offline-Zugriff gesperrt. Auf gemeinsam genutzten Safari-Profilen bleibt persistentes Offline-Lernen deaktiviert, bis sichere Trennung und Wiederanmeldung nachgewiesen sind. Ein dauerhaft offline gehaltenes Gerät kann einen Serverwiderruf erst beim nächsten Kontakt erkennen.

Die Outbox übermittelt unveränderliche Operationen mit UUID, Basisrevision und Inhaltsversion. Der Server bestätigt oder dedupliziert atomar. Bei veralteter Revision bleiben konkurrierende Entwürfe erhalten und werden im UI aufgelöst. Serverfortschritt ist autoritativ. Die Synchronisierung startet bei Rückkehr in die App und bei wiederhergestellter Verbindung. Hintergrundsync ist eine optionale Optimierung. Das UI unterscheidet lokal gespeichert, synchronisiert und Konflikt. Gelöschter Browserspeicher lässt ausschließlich bestätigte Stände wiederherstellen. [WebKit-Speicherrichtlinie](https://webkit.org/blog/14403/updates-to-storage-policy/)
