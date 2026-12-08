# Mitwirken

Danke für dein Interesse an InformatikCampus. Beiträge zu Code, Unterrichtsinhalten und Dokumentation sind willkommen.

## Grundregeln

- **Nur synthetische Daten.** Keine echten Namen, Klassen, Schulen, Zugangsdaten oder Schülerarbeiten in Code, Tests, Issues oder Pull Requests.
- **Inhalte getrennt vom Code.** Unterrichtsinhalte liegen in `content/`. Neue Einheiten verweisen auf die Kompetenz- und Inhalts-IDs der [Lehrplanmatrix](docs/LEHRPLANMATRIX.md) und folgen den Kriterien in [Didaktik](docs/DIDAKTIK.md).
- **Keine fremden Lehrwerke.** Texte, Aufgaben, Bilder oder Daten aus Schulbüchern oder anderen urheberrechtlich geschützten Quellen dürfen nicht übernommen werden. Inhalte für Lernende verweisen nicht auf Buch, Seiten oder Kapitel.
- **Medien mit Lizenz.** Eigene oder frei lizenzierte Medien mit Quelle und Lizenzangabe.

## Ablauf

1. Für größere Änderungen zuerst ein Issue eröffnen und den Vorschlag kurz beschreiben.
2. Einen eigenen Branch anlegen und die Änderung klein halten.
3. Vor dem Pull Request lokal prüfen (Node 24, siehe README):

   ```sh
   npm run typecheck
   npm run build
   npm test
   ```

4. Im Pull Request beschreiben, was sich ändert, welche Prüfungen gelaufen sind und was offen ist. Bei inhaltlichen Änderungen CHANGELOG.md und gegebenenfalls docs/PROJEKTSTATUS.md aktualisieren.

## Lizenz von Beiträgen

Mit einem Beitrag erklärst du dich einverstanden, dass Code unter der [MIT-Lizenz](LICENSE) und Inhalte in `content/` und `docs/` unter [CC BY-SA 4.0](LICENSE-CONTENT) veröffentlicht werden.

Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md).
