# Anforderungen und Nachweise

| ID | Anforderung | Geplanter Nachweis |
| --- | --- | --- |
| A01 | Schuladministration, Lehrkraft, Redaktion und Schüler mit serverseitigen schul- und klassenbezogenen Berechtigungen | Rollenmatrix und Tests mit zwei Schulen und zwei Klassen |
| A02 | Schülerlogin über Klassencode, stabile zufällige Kennung und PIN. Konten stapelweise anlegen, Karten einmalig mit Initial-PIN exportieren, Reset und Widerruf unterstützen | Anmelde-, Limit-, Reset- und Mehrfachdrucktests |
| A03 | Lehrkräfte legen Pflicht, Reihenfolge, Frist, Niveau, Voraussetzungen und individuelle Abweichungen fest | End-to-End-Zuweisung und Abdeckungsbericht gemäß Lehrplanmatrix |
| A04 | Inhalte von Code trennen. Entwurf, Duplikat, Versionierung, Veröffentlichung und validierter JSON-Import/-Export | Versionierungstest, Importgrenzen und vollständig reproduzierbare veröffentlichte Version |
| A05 | Sieben flexibel kombinierbare Lernphasen, drei Niveaus und getrennte Sprachvarianten samt Glossar, RTL und optionaler lokaler Vorlesefunktion | Redaktioneller Check pro Einheit, RTL-/Touchtests, Prüfung der Sprachausgabe ohne Netz |
| A06 | Erweiterbare Aufgaben-Engine mit Hilfen, Teilpunkten, Rubriken, Alternativen und reproduzierbaren Varianten | Vertragstests für Single/Multiple Choice, Richtig/Falsch, Lücken, Zuordnung, Reihenfolge, Zahlen, Freitext, Fehlersuche und Laborabgaben |
| A07 | Tabellenlabor, Codelabor und Digitallabor vollständig im Browser nutzbar | Ausflugskalkulation mit Formelbezug, Objektprojekt mit eigenen Tests und Datenschutzsimulation |
| A08 | Lernen und Üben mit individuellem Fortschritt und Gamification | Idempotente XP, unabhängige Noten, individuelle Lernziele, keine öffentlichen Ranglisten |
| A09 | Online-Prüfung mit zentralem Start, Zeitlimit und Verlängerung, fixierter Aufgabenfassung, Varianten, Autosave, Protokoll und Freigabe | Grenzfalltests und verwaltete iPad-Probe gemäß Prüfungsplan |
| A10 | Automatische Teilbewertung, nachvollziehbare Regeln, manuelle Nachkorrektur und Notenschlüssel. Endnote durch Lehrkraft | Nachkorrektur mit Historie, versionierter Punktestand und gesonderte Freigabe |
| A11 | Offline-Lernpakete, Kontotrennung, Konfliktbehandlung und sichtbarer Sync-Status | Unterbrechung, Browserdatenverlust, Abmeldung und Kontowechsel auf realem iPad |
| A12 | CSV/XLSX für Klassen und Einzelne. Spalten für Schuljahr, Klasse, Kennung, leere Namensfelder, Zuweisung, Abschluss, Kompetenzstatus, Leistungsnachweis, Punkte, Maximalpunkte, Notenvorschlag, Note, Bewertungsdatum | Schema-, Berechtigungs- und Formel-Injection-Tests. XVERWEIS mit synthetischer externer Zuordnung |
| A13 | Selbst gehostete Assets, keine Tracker, Export/Löschung, Zweckbindung, Backup und Wiederherstellung | Netzwerkanalyse, Löschtest, Wiederherstellungsübung, Datenschutzprüfung |
| A14 | iPads in beiden Ausrichtungen, macOS und Windows, WCAG 2.2 AA als Ziel, Dark Mode | Browser- und Gerätetests, Tastatur, Screenreader, Zoom und Kontrast |
| A15 | Reproduzierbare lokale und Cloud-Entwicklung, GitHub, Docker-Betrieb ohne Anbieterbindung und API für spätere native Clients | Frischer Checkout auf ARM64 und x86-64, CI und dokumentierter Restore |
