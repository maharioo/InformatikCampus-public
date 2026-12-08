# Qualitätssicherung

| Ebene | Geplante Prüfungen |
| --- | --- |
| Unit | PIN-/Sessionregeln, Variantenreproduzierbarkeit, alternative Lösungswege, Teilpunkte, Formeln und absolute Bezüge, Notenschlüssel und Formelneutralisierung |
| Integration mit PostgreSQL | Rollen und Schul-/Klassentrennung, Transaktionen, konkurrierende Prüfungsabgaben und Revisionen, Löschung und Export, Versionsfixierung |
| API-Verträge | Öffentliche DTOs enthalten keine Lösungen, Web- und später native Clients erfüllen gleiche fachliche Verträge, Fehlercodes und Idempotenz |
| Browser | Chromium und WebKit, Touch, Hoch-/Querformat, Dark Mode, Arabisch, Tastatur, Vergrößerung und Screenreader-Kernwege |
| Offline | Login, Download, Netzwerkwechsel, Outbox-Duplikate, Konflikt, Speicherdruck, verworfene Browserdaten, Konto- und Tabwechsel |
| Reale Geräte | Safari und Homescreen-PWA auf den tatsächlichen iPads, verwaltete Profile nach [Prüfungsmodus](PRUEFUNGSMODUS.md) |
| Betrieb | Neuinstallation, Migration, Berechtigungen, Last für parallelen Prüfungsstart, Backup, Restore und Nachziehen von Löschungen |
| Redaktion | Alle IDs und Referenzen auflösbar, drei Niveaus mit gemeinsamem Nachweis, Sprachvarianten und RTL, Quellen und Medienlizenzen |

Alle Datensätze sind synthetisch. Für Prüfungen mit Zeitlimit serverseitige Zeitquelle kontrollieren und reale Unterbrechungen zusätzlich testen. Automatisierte Barrierefreiheitsprüfungen durch Tastatur- und VoiceOver-Durchläufe ergänzen.

Phase 0 prüft lediglich Dokumente, Zuordnungen und vorhandene Entwicklungswerkzeuge. Anwendungstests, echte iPad-Prüfungen, macOS/Codespaces-Läufe, Lasttests und Restore sind noch nicht durchgeführt.
