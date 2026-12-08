# Technisches Bedrohungsmodell

Entwurfsstand für den noch leeren Anwendungscode. Schutzgüter sind PIN-Hashes und Sessions, Klassen- und Leistungsdaten, Prüfungsaufgaben und Lösungen, Bewertungsintegrität, Geräteverfügbarkeit sowie Backups. Als Akteure gelten Schüler mit eigenem Konto, nächste Nutzer eines geteilten Geräts, falsch berechtigte Beschäftigte, externe Angreifer und kompromittierte Abhängigkeiten. Browser, Eingaben, Importe und Offlinezustand sind nicht vertrauenswürdig.

Grenzen verlaufen zwischen Browser und API, Schulen und Klassen, öffentlicher und privater Inhaltsprojektion, Laborausführung und Anwendung, Produktions- und Entwicklungsumgebung sowie zwischen Betrieb und Sicherungen.

| Szenario | Geplanter Schutz | Abnahmetest |
| --- | --- | --- |
| Fremde Schüler- oder Klassendaten über Objekt-ID oder Export | Sessionkontext erzwingen, zusammengesetzte Fremdschlüssel, Standardverweigerung, Export neu autorisieren | Zwei Schulen, zwei Klassen, alle betroffenen Routen verweigern fremde Objekte |
| PIN-Raten, Kontoaufzählung und Sessionmissbrauch | Zufällige Login-Daten, gestaffelte Limits, gleichförmige Fehler, Sessionrotation und -widerruf, Cookies HttpOnly, Secure und SameSite, CSRF-/Origin-Prüfung | Limits und Sitzungswechsel auch bei mehreren Browsern |
| Schadinhalt in JSON, Medien oder Schülerantworten | Strenge Schemata, Mengenlimits, keine frei eingebetteten HTML-Skripte, Ausgabe-Escaping und CSP | Parser- und Darstellungstests für ungültige, übergroße und aktive Inhalte |
| Zugriff eines Labors auf App-Kontext oder Ressourcenerschöpfung | Deklarative Sprache, eingeschränkte Interpreterfähigkeiten, Ressourcenlimits und keine Netz-/DOM-Fähigkeiten | Langläufer werden beendet, legitime Programme bleiben ausführbar |
| Prüfungslösungen landen im Client oder Cache | Eigene DTOs, Network-only, no-store, keine Lösungsschlüssel im Webbundle | Bundle, Netzantworten und Safari-Speicher kontrollieren |
| Doppelte Abgaben, manipulierte Uhr und geänderte Fassungen | Serverzeit und atomarer Zustandsautomat, unveränderliche Fassungen, Idempotenz und Audit | Parallelabgabe, Clientuhrabweichung und Fassungstausch prüfen |
| Alte Lernstände auf geteiltem iPad | Kontospeicher sperren und löschen, Offline-Modus für ungetrennte Profile deaktivieren | Abmeldung, Profilwechsel, Abbruch während Bereinigung, erneuter Start |
| Fälschung von Bewertungen oder XP | Server prüft Berechtigung und Belege, versionierte Korrektur, deduplizierte XP | Rollenwechsel, doppelte Operationen und Korrekturhistorie |
| Aktive Formel im Export | CSV-Text neutralisieren, XLSX-Textzellen, nur fest definierte Spaltenformate | Testdateien in Excel und LibreOffice öffnen und Zelltypen prüfen |
| Datenabfluss über Protokolle, Backups oder Entwicklungssysteme | Redigierte Logs, getrennte verschlüsselte Backups, restriktive Rechte, synthetische Testdaten | Protokollstichprobe, Restore und dokumentierte Löschprobe |
| Kompromittierte Abhängigkeit oder Buildkette | Lockfile, minimale CI-Rechte, geprüfte Updates und Artefakte | Advisory- und Lizenzkontrolle bei jeder Änderung des Lockfiles |

Bis zur Umsetzung bleiben insbesondere Kontotrennung, Geheimnisschutz, Offline-Speicher und Laborisolation unbestätigt. Aufsicht bleibt Teil des Prüfungsbetriebs, da die Plattform weder Anwesenheit noch weitere Geräte kontrollieren kann.
