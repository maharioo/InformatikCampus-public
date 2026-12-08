# InformatikCampus

Geplante browserbasierte Lernplattform für Informatik an bayerischen Mittelschulen. Der erste Inhaltskatalog deckt Informatik R8 der Regelklasse ab.

Das Grundsystem aus Phase 1 bietet Anmeldung, Rollen und Klassenverwaltung. Entwicklung und Tests arbeiten ausschließlich mit synthetischen Daten.

> **Status: Prototyp.** InformatikCampus ist noch nicht für den Betrieb mit echten Schülerdaten freigegeben. Datenschutzfreigabe, MFA-Einrichtung für Personal, Löschfristen und Betriebsabnahme stehen aus, siehe [Projektstatus](docs/PROJEKTSTATUS.md). Alle Konten, Schulen und Zugangsdaten in diesem Repository sind synthetisch und nur für die lokale Entwicklung gedacht.

## Lokal starten

Voraussetzungen sind Node 24, npm und Docker Compose.

```sh
cp -n .env.example .env
npm ci
docker compose up -d --wait db
npm run db:setup
npm run build
npm start
```

Der Campus läuft unter http://localhost:3000. Das synthetische Schülerkonto verwendet Klassencode `TEST-AA`, Kennung `SCHUELER-A` und PIN `01234567`. Für Personal lautet das Testkonto beispielsweise `test-teacher-a`. Das synthetische Passwort ist `Nur-Synthetisch-2026!`. Den aktuellen MFA-Code liefert `npm run demo:code -- test-teacher-a`. Weitere Testrollen sind `test-admin-a` und `test-editor-a`. Die zweite Testschule verwendet das Suffix `-b`.

Für Vite-Hot-Reload `APP_ORIGIN=http://localhost:5173` in der lokalen .env setzen, `npm run dev` und `npm run dev:web` starten und Port 5173 verwenden. Für eine private HTTPS-Weiterleitung APP_ORIGIN auf deren exakten Origin setzen und BIND_HOST auf 0.0.0.0 stellen.

```sh
npm run typecheck
npm run build
TEST_DATABASE_URL=postgres://campus:synthetic-local-only@127.0.0.1:5432/campus npm test
npm audit
```

Der Integrationstest verwendet ein separates temporäres PostgreSQL-Schema. Ohne TEST_DATABASE_URL läuft nur der Hash-Test. `docker compose stop` pausiert die Datenbank und erhält lokale Testdaten.

| Einstieg | Zweck |
| --- | --- |
| [Projektstatus](docs/PROJEKTSTATUS.md) und [Roadmap](docs/ROADMAP.md) | Übergabe und Abnahme |
| [Zusammenarbeit](docs/ZUSAMMENARBEIT.md) und [Didaktik](docs/DIDAKTIK.md) | Wechsel zwischen Codex und Claude Code, Maßstab für neue Einheiten |
| [Projektkonzept](docs/PROJEKTKONZEPT.md) und [Anforderungen](docs/ANFORDERUNGEN.md) | Ziel, Umfang und Nachweise |
| [Lehrplanmatrix](docs/LEHRPLANMATRIX.md) und [Inhaltsverzeichnis](content/README.md) | Lehrplan und Inhaltsstruktur |
| [Architektur](docs/ARCHITEKTUR.md), [Datenmodell](docs/DATENMODELL.md) und [Entscheidungen](docs/ENTSCHEIDUNGEN.md) | Technische Grundlagen |
| [Datenschutz](docs/DATENSCHUTZ.md), [Bedrohungsmodell](docs/BEDROHUNGSMODELL.md) und [Prüfungsmodus](docs/PRUEFUNGSMODUS.md) | Schutzbedarf und iPad-Machbarkeit |
| [Designsystem](docs/DESIGN_SYSTEM.md) und [Testplan](docs/TESTPLAN.md) | Gestaltung und Qualität |
| [Tabellenkalkulation](docs/TABELLENKALKULATION.md) | Bedienung mit Finger und Stift, Rechenumfang und Ausbaustufen |
| [Programmieren](docs/PROGRAMMIEREN.md) | Block-Labor im Scratch-Stil, Laufzeit, Abweichungen von Scratch und Bedienung |
| [Deployment](docs/DEPLOYMENT.md) und [Skills und MCP](docs/SKILLS_UND_MCP.md) | Entwicklung, Betrieb und Werkzeuge |
| [Mitwirken](CONTRIBUTING.md) und [Sicherheit](SECURITY.md) | Beiträge und vertrauliche Meldung von Sicherheitslücken |

## Lizenz

- **Programmcode** steht unter der [MIT-Lizenz](LICENSE).
- **Unterrichtsinhalte** im Ordner `content/` sowie die didaktische und konzeptionelle Dokumentation in `docs/` stehen unter [Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-SA 4.0)](LICENSE-CONTENT).

Namensnennung für Inhalte: „InformatikCampus, Mario Schmiedel, CC BY-SA 4.0“. Abhängigkeiten behalten ihre eigenen Lizenzen, etwa Blockly (Apache-2.0) und Pixelify Sans (SIL OFL 1.1). Der Lehrplanbezug verweist auf den LehrplanPLUS des ISB Bayern, dessen Texte nicht Teil dieses Repositorys sind.
