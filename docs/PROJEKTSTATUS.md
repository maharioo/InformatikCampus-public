# Projektstatus · Übergabe

> **8. Dezember 2026 · Open-Source-Fassung.** Dieses Repository ist die öffentliche Fassung von InformatikCampus. Sie beruht auf dem Stand des früheren Arbeitsbranches feat/klassenausflug-v2 und beginnt mit einem neuen ersten Commit auf main. Die unten genannten Branchnamen beziehen sich auf die frühere, nicht veröffentlichte Arbeitshistorie. Code steht unter MIT, Inhalte und Dokumentation unter CC BY-SA 4.0. Typprüfung, Produktionsbuild und 67 Tests unter Node 24 sind bestanden. Der PostgreSQL-Integrationstest lief lokal mangels Datenbank nicht und wird in der CI ausgeführt. Nächster Schritt ist die Prüfung der Fassung und die Umstellung der Sichtbarkeit auf öffentlich.

Stand 1. Dezember 2026. **Phase 0 abgeschlossen. Grundsystem aus Phase 1 siehe unten.** Repository-Start war ein leerer privater Checkout. Konzept und Übergabe liegen auf dem Branch docs/phase-0. Die Anwendung, produktive Infrastruktur und Abhängigkeiten wurden noch nicht angelegt.

## Arbeitspaket und Dateien

- Wurzeldateien AGENTS.md, CLAUDE.md, README.md, CHANGELOG.md und .gitignore schaffen gemeinsame Anweisungen, Einstieg und Git-Ausschlüsse.
- content/README.md reserviert den getrennten Inhaltsbereich.
- docs/PROJEKTKONZEPT.md, ANFORDERUNGEN.md und LEHRPLANMATRIX.md dokumentieren Didaktik, Nachweise und geplante Abdeckung.
- docs/ARCHITEKTUR.md, DATENMODELL.md und ENTSCHEIDUNGEN.md beschreiben den modularen Monolithen, Grenzen und Technologiekandidaten.
- docs/DATENSCHUTZ.md, BEDROHUNGSMODELL.md und PRUEFUNGSMODUS.md beschreiben Datenminimierung, Risiken und iPad-Betriebsoptionen.
- docs/DESIGN_SYSTEM.md, TESTPLAN.md, DEPLOYMENT.md, SKILLS_UND_MCP.md, ROADMAP.md und diese Datei vervollständigen Gestaltung, Betrieb und Phasenabnahme.

## Nachweise und offene Entscheidungen

Die offizielle ISB-Seite wurde gelesen und mit sieben Kompetenzerwartungen und sechs Inhaltsgruppen erfasst. Interne Dateiverweise und Matrixreferenzen wurden maschinell geprüft. Node, Docker Compose und Docker-Engine wurden im Cloud-Checkout abgefragt. Laufzeit-, Geräte-, Datenschutzabnahme, Kompatibilitäts- und Lasttests stehen aus.

Vor Pilotbetrieb sind schulische Zuständigkeit, Rechtsgrundlage und Löschfristen, Auftragsverarbeitung, Bedarf einer Datenschutz-Folgenabschätzung, tatsächliche iPadOS-Flotte, MDM-Produkt und Prüfungsprofil festzulegen. Vor bindender Bibliothekswahl fehlen integrierte Toolchain- und Advisory-Prüfung mit Lockfile, RLS-/Pooling-Probe sowie XLSX-Auswahl. Offline-Kontotrennung auf gemeinsam genutzten Geräten und sichere Laborisolation sind die größten technischen Prüfaufgaben.

Nach Freigabe als erstes Phase-1-Paket reproduzierbare Workspace- und CI-Grundlage mit Node, TypeScript, PostgreSQL, synthetischem Seed und kleinem Rollen- und Mandantentrennungstest umsetzen. Parallel verfügbare iPads und MDM-Profile für einen späteren Geräteversuch erfassen.

## Phase 1 · Grundsystem

Freigabe erteilt. Branch feat/phase-1-foundation enthält die erste lauffähige Grundfunktion. Neu sind apps/api, apps/web, db, package.json und Lockfile, TypeScript/Vite-Konfiguration, Compose, Devcontainer und die CI-Workflowdatei. Die Oberfläche unterstützt Schüleranmeldung und persönliche Klassenansicht sowie für Personal TOTP, Klassenliste und -anlage, Kontenstapel, CSV-Anmeldekarten und PIN-Ersatz mit Sitzungswiderruf. Die Redaktion hat einen eigenen Einstieg ohne Klassen- oder Leistungszugriff. Alle Demodaten sind synthetisch.

Überprüft sind Typprüfung, Webbuild, npm-Advisories und automatisierte Tests mit PostgreSQL für Hashing, MFA, Herkunftsprüfung, Schul-/Klassentrennung, Rollen, Kontenerstellung, PIN-Ersatz und Sitzungswiderruf. Die lokale Docker-Entwicklung wurde in Codex Cloud erprobt. Reale iPads, Safari mit Touch, Apple Silicon und Codespaces stehen aus.

Vor produktiver Nutzung fehlen Personal- und MFA-Enrollment samt Wiederherstellung, externer Geheimnisschutz, Verwaltung weiterer Lehrkraftzuordnungen, belastbare Limits für Mehrinstanzbetrieb, Datenfristen und Betriebsfreigabe. TOTP-Seeds liegen derzeit im lokalen synthetischen Testbetrieb in PostgreSQL. Die PWA-Installation und Offline-Lerninhalte sind Teil des nächsten fachlichen Schnitts. Empfohlen sind zuerst eine Verifikation auf Apple Silicon und Codespaces, eine Touch-/Safari-Probe und danach der Tabellenkalkulationsprototyp.

## Phase 2 · Erster redaktioneller und interaktiver Schnitt

Die Einheit Klassenausflug ist im Schülerbereich als freiwillige Übung erreichbar, derzeit für alle angemeldeten Schülerkonten. Sie verbindet T2 mit den absoluten Bezügen aus T3 und verwendet eine kurze Wiederholung als Einstieg für T1. Die Aufgabe arbeitet mit fiktiven Preisen und Mengen, Formelkopie, automatischer Rückmeldung über drei Datensätze und einem Kompetenzcheck. Basis, Standard und Profi haben ein gemeinsames Kompetenzziel. Deutsch und einfaches Deutsch sind unabhängig davon umschaltbar.

Neu sind content/r8/klassenausflug.json und apps/web/src/learning mit Unterrichtsdaten, Tabellenoberfläche, eingeschränktem Formelauswerter und Tests. Schülerbereich, Styles und TypeScript-Konfiguration wurden ergänzt. Die Typprüfung, der Produktionsbuild und fünf automatisierte Tests einschließlich PostgreSQL-Integration sind bestanden. Ein manueller Safari-/iPad-Durchlauf steht aus.

Der erste Schnitt speichert den Bearbeitungszustand nur während der geöffneten Ansicht. Die Lösung des unbenoteten Checks ist lokal verfügbar. Lehrkraft-Zuweisung, gespeicherter Fortschritt, XP und Offline-Synchronisierung gehören zum weiteren Phase-2-Arbeitspaket. Als Nächstes sollen die freigegebene Lernfassung, eine Klassenzuweisung und ein konto- und versionsgebundener Lernstand serverseitig verbunden werden.

Die Kursansicht des Klassenausflugs wurde auf sechs aufklappbare Lernabschnitte umgestellt. Geändert wurden TripLesson.tsx, main.tsx und style.css sowie das Designsystem. Chromium-Prüfung mit Schüleranmeldung bestätigte Tastaturbedienung, Sammelschalter, Formelerhalt, Sprachwechsel und horizontales Scrollen innerhalb des Tabellenlabors bei schmalem Viewport. Der nächste fachliche Schnitt bleibt die Zuordnung und serverseitige Speicherung des Lernstands.

## Phase 2 · D1 Digitaler Informationsaustausch

D1 ist neben dem Klassenausflug im Schülerbereich freiwillig auswählbar. Das Digitallabor filtert einen fiktiven Lernkatalog nach Fach und Höchstdauer. Vier Zuordnungen bilden Eingabe, Datenbestand, Suche und Ausgabe ab. Ein Büchereibeispiel bietet einen Transfer mit Selbstkontrolle. Der automatische Kompetenzcheck verwendet den leeren Trefferfall. Die Einheit deckt R8-1-K1 und R8-1-I1 in der Lehrplanmatrix ab.

Neu sind content/r8/informationssystem.json sowie InformationLesson.tsx und der gemeinsame Kursrahmen Course.tsx. Schülernavigation, Klassenausflug und CSS wurden für beide Einheiten angepasst. Typprüfung, Build, fünf automatisierte Tests mit PostgreSQL und Chromium-Durchlauf bei 390 CSS-Pixeln sind bestanden. Geprüft wurden Filter mit null, einem und zwei Treffern, Zuordnung, Kompetenzcheck, Sprach- und Niveauwechsel sowie Formelerhalt beim Wechsel zurück zum Klassenausflug. Echter iPad-Test und dauerhafte Speicherung stehen aus. Als nächste inhaltliche Einheit kann D2 an D1 anknüpfen.

## Didaktische Überarbeitung · D1 Version 2

D1 beginnt jetzt mit der Angebotssuche für zwei Jugendliche mit zehn Minuten Zeit vor der Busfahrt. Die Lernenden sagen Treffer voraus, vergleichen Ergebnisse, übertragen das Systemmodell auf eine Fahrplanauskunft und schreiben eine eigene Suchanleitung mit Kriterien zur Selbstkontrolle. Der Planungsumfang beträgt 45–60 Minuten. Die Zeit und Verständlichkeit sind in einer R8 zu erproben. Textentwürfe verbleiben im Arbeitsspeicher der Ansicht. Der automatische Wissenscheck bewertet die eigene Anleitung nicht.

Geändert wurden D1-Inhalts-JSON, InformationLesson.tsx, CSS, Einstieg und Agentenanweisungen. Die Dokumente DIDAKTIK.md und ZUSAMMENARBEIT.md enthalten die Lehrplan-/Schulbuch-Einordnung und die GitHub-Übergabe an Claude Code. Typprüfung, Build und fünf Tests mit PostgreSQL sind bestanden. Nächstes redaktionelles Paket ist die gleichartige Überarbeitung von Klassenausflug anhand eines eigenen Budgetprodukts und danach D2.

## Didaktische Überarbeitung · Klassenausflug Version 2

Branch feat/klassenausflug-v2 auf Basis von feat/kompetenzorientierte-einheiten. Der Klassenausflug beginnt mit einer Entscheidung: Die 8b darf in den Kletterpark, wenn höchstens 15 € pro Person anfallen. Die Lernenden schätzen, bauen das Budgetblatt mit kopierbaren Formeln in D2:E4, Summe in E5 und Kosten pro Person in E6. Sie wählen Planänderungen und sehen sofort, ob die Grenze eingehalten wird. Danach übertragen sie das Vorgehen auf einen Waffelstand und schreiben eine Budgetempfehlung mit vier Selbstkontrollkriterien. Basis erhält Formelhilfen und Satzanfänge, Standard begründet selbst, Profi vergleicht zwei Pläne und prüft die Absage zweier Personen. Kosten pro Person ergänzen T2 gemäß Lehrplanmatrix. Der Planungsumfang beträgt 45–60 Minuten.

Geändert wurden content/r8/klassenausflug.json (Version 2), TripLesson.tsx, formula.ts mit Zeilen 2–6 und Erwartungswerten für E5 und E6, formula.test.ts, style.css, DIDAKTIK.md und CHANGELOG.md. Typprüfung, Build und fünf Formeltests sind bestanden. Ein Test sichert ab, dass keine einzelne Planänderung genügt und jede Zweierkombination die Grenze einhält. Ein Chromium-Durchlauf bei 390 CSS-Pixeln mit eigener Testseite bestätigte Formelkopie, 8 von 8 Formeln in allen Testfällen, Kosten pro Person von 16,17 € vor und 14,30 € nach zwei Änderungen, Absage-Szenario, Sprachwechsel, Abschlussmeldung, kein horizontales Seitenscrollen und keine Konsolenfehler. Der API-Integrationstest konnte im Cloud-Container nicht laufen, weil dort Node 22 statt der geforderten Node 24 installiert ist. Er ist von der Änderung nicht betroffen und läuft in der CI.

Offen sind Erprobung von Zeit und Verständlichkeit in einer R8, ein echter iPad-Test sowie die dauerhafte Speicherung von Schätzung, Plan und Entwurf. Die Lösung bleibt als unbenotete Übung lokal. Nächstes redaktionelles Paket ist D2 mit Anknüpfung an D1.

## Oberfläche · Designsystem und Gamification

Auf demselben Branch feat/klassenausflug-v2. Neu sind apps/web/src/design mit tokens.css, components.css, Icon.tsx und Callout.tsx sowie learning/progress.ts mit Tests und learning/Campus.tsx. Course.tsx, beide Lerneinheiten, main.tsx und style.css wurden umgestellt. Die Inhalts-JSONs enthalten Missionen und Abzeichen. Jeder Lernabschnitt hat ein festes Symbol und eine Farbe. Ziel, Aufgabe, Niveau, Lernprodukt und Test erscheinen als einheitliche Callouts. Der Schülerbereich zeigt Stufe, XP und Abzeichen, die Einheiten als Karten mit Missionsfortschritt. In der Einheit sind XP-Leiste, Missionsliste, offene XP pro Abschnitt, XP-Meldungen und ein Abschlussbanner zu sehen. Regeln und Symboltabelle stehen in DESIGN_SYSTEM.md, die Entscheidung in ADR-09.

Typprüfung, Build und neun Web-Tests sind bestanden, darunter Prüfungen für die XP-Regeln und dafür, dass jede Einheit 100 XP hat. Chromium-Durchläufe mit eigener Testseite bei 390 px hell sowie bei 1280 px hell und dunkel bestätigten XP-Meldungen, Missionszähler, Stufenwechsel auf Stufe 2 nach 100 XP, das Abzeichen Budgetprofi, kein horizontales Seitenscrollen und keine Konsolenfehler. Auf schmalen Bildschirmen startet die Missionsliste eingeklappt. Offen sind die Kontrastmessung aller Kombinationen nach WCAG 2.2, ein Screenreader-Durchlauf, die serverseitige XP-Speicherung und die Ausblendung im Prüfungsmodus.

## Schulbuchauswertung und Vorschau

Der Auftraggeber hat drei Pakete mit Bildschirmfotos der Schulbuch-Doppelseiten geliefert, insgesamt 46 Bilder. Sie wurden nur im Cloud-Arbeitsbereich ausgewertet und nicht ins Repository übernommen. Kapitel 1 ist ausgewertet, Aufbau, Progression und Folgerungen für D1 bis D4 stehen in DIDAKTIK.md. Offen ist die Auswertung der Kapitel 2 (Tabellenkalkulation) und 3 (Programmieren). Die Design-Tokens unterstützen zusätzlich data-theme für eine ausdrückliche Wahl von Hell oder Dunkel. Für den Auftraggeber wurde eine interaktive Vorschau des Schülerbereichs aus dem aktuellen Code gebaut. Sie läuft ohne Anmeldung mit synthetischem Konto und ist nicht Teil des Repositorys. Nächster Schritt ist D2 nach den Folgerungen aus der Buchauswertung.

## Avatare und Lerneinstellungen durch die Lehrkraft

Auf demselben Branch feat/klassenausflug-v2. Sprachfassung und Niveau legt jetzt die Lehrkraft fest, nicht mehr das Schülerkonto. db/schema.sql ergänzt learning_level und learning_language. Die Spalten werden über ALTER TABLE … IF NOT EXISTS auch bestehenden Datenbanken hinzugefügt. Die API liefert die Werte in der Kontenliste, setzt sie per PUT /classes/:id/students/:code/settings oder für die ganze Klasse per PUT /classes/:id/settings und gibt sie Schülerkonten lesend über /me. Die Lehreroberfläche zeigt je Konto zwei Auswahlfelder und eine Klassenvorgabe, die Lerneinheit nur den Hinweis „Eingestellt von deiner Lehrkraft“. Der Avatarbaukasten (apps/web/src/avatar) ergänzt die Campusübersicht. Avatar und Fortschritt gelten weiter nur für die Sitzung.

Typprüfung, Build und 13 Web-Tests sind bestanden, darunter vier Avatar-Tests. Der API-Integrationstest wurde um Rollen-, Klassen- und Validierungsfälle für die Lerneinstellungen erweitert. Er konnte im Cloud-Container nicht laufen, weil dort Node 24 fehlt und PostgreSQL nicht lief. Er läuft in der CI und muss dort grün werden. Die interaktive Vorschau nutzt die echte App mit simulierter Schnittstelle. Ein Durchlauf in Chromium bestätigte den Ablauf von der Lehreransicht (S-0412 auf Basis und Einfaches Deutsch) zur Schüleransicht mit Basis-Hilfe in einfachem Deutsch, den Avatar-Editor mit Kopftuch, kein horizontales Scrollen bei 390 px und keine Konsolenfehler.

Offen sind die serverseitige Speicherung von Avatar, XP und Lernstand, die Kontrastmessung nach WCAG 2.2, ein Screenreader-Durchlauf sowie die Auswertung der Buchkapitel 2 und 3. Nächster Schritt ist D2 oder die Speicherung des Lernstands.

## Pixel-Stil

Auf demselben Branch feat/klassenausflug-v2. Die App und die Avatare folgen jetzt einem Pixelgrafik-Stil. Neu ist apps/web/src/design/pixel.css als zuletzt geladene Ebene. Icon.tsx beschreibt alle Symbole als 12×12-Raster. Avatar.tsx rastert den Avatar auf 32×32 mit Sprite-Umriss und Schattierung, die Bausteine und Freischaltregeln bleiben unverändert. tokens.css ergänzt Umriss, harten Schatten, Displayschrift und gestufte Bewegung, alle Radien sind 0. Typprüfung, Build und 15 Web-Tests sind bestanden. Neue Tests prüfen das Symbolraster und die vollständige Rasterung jeder Avatar-Option. Chromium-Durchläufe bei 1280 px hell und dunkel sowie bei 390 px zeigten kein horizontales Scrollen und keine Konsolenfehler.

Die Pixelschrift Pixelify Sans (OFL-1.1) ist nach Freigabe durch den Auftraggeber als @fontsource/pixelify-sans@5.3.0 installiert und wird lokal ausgeliefert, npm audit meldet 0 Schwachstellen.
Ein Glyphentest ergab, dass in Pixelify Sans B und 8, 5 und S, € und @ sowie das große Z schwer unterscheidbar sind. Zelladressen wie B2 werden dadurch mehrdeutig. Die Schrift steht deshalb nur bei festen Wörtern ohne Ziffern. Ziffern, Codes, Labels und Titel nutzen eine Monospace-Schrift, Regel und Begründung stehen in DESIGN_SYSTEM.md.

## Tabellenkalkulation für Finger und Stift

Auf demselben Branch feat/klassenausflug-v2. Kapitel 2 des Schulbuchs ist strukturell ausgewertet (DIDAKTIK.md). Neu sind die Spezifikation docs/TABELLENKALKULATION.md und die Tabellenkomponente in apps/web/src/sheet. Der Rechenkern engine.ts bietet Bezüge, Bereiche, Funktionen, Fehlerwerte, Ausfüllen, Kopieren, Einfügen und Formate. Die Oberfläche Sheet.tsx ist über Pointer Events für Finger, Stift, Maus und Tastatur gebaut. Der Klassenausflug nutzt die Komponente: Vorgaben sind gesperrt, D2:E6 ist frei, die Prüfungen stehen in learning/budget.ts. formula.ts entfällt. Die Aufgabentexte beschreiben jetzt das Antippen von Zellen und das Ausfüllkästchen (Inhaltsversion 3). Bis 1000 px Breite rückt die Seitenleiste über die Abschnitte.

Typprüfung, Build und 24 Web-Tests sind bestanden, darunter 10 Engine-Tests und ein Test, der die Lösung über das Ausfüllkästchen aufbaut. Ein automatisierter Durchlauf in einer iPad-Emulation in Chromium mit Finger- und Stiftereignissen erreichte 8 von 8 Zellen, ohne Konsolenfehler. Offen sind der Test auf echten iPads mit Apple Pencil, Scribble und Bildschirmtastatur (Details in TABELLENKALKULATION.md) sowie Stufe 2 (Zellfarbe für T1, Sortieren und Filtern, Spaltenbreite, Tabellenblätter).

## Gestufte Hilfen und Einheiten ohne Buch

Auf demselben Branch feat/klassenausflug-v2. Der Auftraggeber hat entschieden, dass Inhalte nicht auf das Schulbuch verweisen, weil die Schüler es nicht haben. Die Einheiten sind selbsttragend, ein Test sichert das ab. Neu sind gestufte Tipps (learning/HintLadder.tsx) mit Hilfeketten in den Inhalts-JSONs (hints, Deutsch und einfaches Deutsch). Für die Budgetzellen gibt es eine Ursachendiagnose (diagnoseBudgetCell). Tipps erscheinen in der Tabelle zur gewählten Zelle sowie bei Suchversuchen, Zuordnung, Entscheidung, Transfer und Lernprodukt. Die Beispielantworten und die Basis-Formeln, die die Aufgabe lösten, sind entfernt.

Typprüfung, Build und 28 Web-Tests sind bestanden, darunter Tests zu Diagnose, Vollständigkeit der Ketten, fehlenden Zielformeln und fehlenden Buchverweisen. Ein Durchlauf in der iPad-Emulation bestätigte den Tipp zur gewählten Zelle, die gesperrte nächste Stufe, das Angebot nach fehlgeschlagener Prüfung, die zur Ursache passende Kette, das Angebot bei falscher Zuordnung in D1 und den unveränderten Tabellenablauf mit 8 von 8 Zellen. Offen ist die Erprobung mit Schülern, ob Stufen und Wartezeit passen.

## D2 · Informationen finden und entscheiden

Auf demselben Branch feat/klassenausflug-v2. Neu sind content/r8/berufe-entscheiden.json und learning/CareerLesson.tsx. Die Einheit ist im Schülerbereich als dritte Karte erreichbar und deckt R8-1-K1, R8-1-K2 und R8-1-I1 ab. Grundlage ist die Themenfolge von Kapitel 1 des Schulbuchs, die Inhalte sind eigenständig und verweisen nicht auf das Buch. Ausbildungsberufe sind echt, Vergütungen ausgedachte und gekennzeichnete Beispielwerte, Plattformen erfunden. Das Pixelsymbol „job“ und der Avatar-Rahmen „Berufsscout“ wurden ergänzt.

Typprüfung, Build und 31 Web-Tests sind bestanden. Neu sind Tests zu Filterlogik, eindeutiger Lösbarkeit von Quellen, Mediathek und Quiz, 100 XP und fehlenden Buchverweisen. Ein Durchlauf in der iPad-Emulation löste alle sechs Missionen bis zum Abzeichen, das Tipp-Angebot nach falschem Quellencheck erschien. Bei 390 px gab es kein horizontales Scrollen und keine Konsolenfehler. Offen sind Erprobung von Zeitbedarf und Verständlichkeit in einer R8 sowie der iPad-Test. Nächste Einheit ist D3 Datenschutz (Cookies, Datenschutzerklärung, verschlüsselte Übertragung) nach demselben Muster.

## D3 · Datenschutz

Auf demselben Branch feat/klassenausflug-v2. Neu sind content/r8/datenschutz.json und learning/PrivacyLesson.tsx. D3 ist als vierte Karte im Schülerbereich erreichbar und deckt R8-1-K3 und R8-1-I2 ab, gemäß Lehrplanmatrix mit Datenfluss und zwei Schutzmaßnahmen als Nachweis. Die Inhalte sind eigenständig, ohne Buchverweise. Die Übung verwendet nur ausgedachte Daten, alle Adressen enden auf .example. Ergänzt wurden das Pixelsymbol „key“ und der Avatar-Rahmen „Datenschild“. Eine globale Begrenzung verhindert, dass Auswahllisten mit langen Optionen die Seite verbreitern.

Typprüfung, Build und 34 Web-Tests sind bestanden, darunter Tests zu Datenfluss, Eindeutigkeit von Erklärung, Adressen und Quiz sowie zu ausgedachten Daten und fehlenden Buchverweisen. In der iPad-Emulation lief zuerst der „bequeme“ Weg (alle Daten, alle Cookies): Der Datenfluss zeigte drei Empfänger mit Alter sowie Werbung und Werbe-Mails als Folgen, und der Tipp wurde angeboten. Danach führte der sparsame Weg zu allen sieben Missionen und dem Abzeichen. Kein horizontales Scrollen bei 390 px in D2 und D3, keine Konsolenfehler, Tabellenablauf weiter 8 von 8. Offen sind Erprobung und iPad-Test. Nächste Einheit ist D4 Big Data (personalisierte Werbung, Filterblasen, Schutz) mit synthetischen Nutzungsdaten.

## Avatar-Gesicht und Zusatzaufgaben

Auf demselben Branch feat/klassenausflug-v2. Der Baustein „Ausdruck“ ist ersetzt durch Augen, Augenfarbe, Augenbrauen, Mund und Gesichtsdetails, alle immer frei. Dazu kommt der Baustein Kopfbedeckung mit Mütze, Cap, Code-Krone und vier Hüten aus Zusatzaufgaben. Eine frühere Auswahl wird übernommen. Jede der vier Einheiten hat eine freiwillige, automatisch geprüfte Zusatzaufgabe (bonus in den Inhalts-JSONs, learning/BonusTask.tsx). Sie gibt keine XP und schaltet einen Hut frei. Die Campusübersicht leitet die Freischaltungen aus dem Fortschritt ab. Feldelemente in Labels dürfen jetzt schrumpfen, weil die lange Berufsauswahl in D2 bei 390 px die Seite verbreiterte.

Typprüfung, Build und 39 Web-Tests sind bestanden, darunter Tests zu Gesichtsbausteinen, Übernahme alter Auswahl, Freischaltschlüsseln und eindeutiger Lösbarkeit aller Zusatzaufgaben. In der iPad-Emulation wurden geprüft: die gesperrte Anzeige mit Freischaltweg, die Lösung der D2-Zusatzaufgabe mit Meldung, die Freischaltung im Editor, das Gestalten des Gesichts, die D1-Zusatzaufgabe sowie Tabelle, D2, D3 und Tipps ohne Rückschritt, ohne horizontales Scrollen und ohne Konsolenfehler. Offen ist die Rückmeldung von Schülern zur Gestaltung.

## D4 · Big Data und Abschluss Lernbereich 1

Auf demselben Branch feat/klassenausflug-v2. Neu sind content/r8/big-data.json und learning/DataLesson.tsx. Damit ist der Lernbereich Digitaler Informationsaustausch mit D1 bis D4 vollständig als Übung umgesetzt, gemäß Lehrplanmatrix mit allen Kompetenz- und Inhalts-IDs R8-1-K1 bis K3 und R8-1-I1 bis I2. D4 ist die fünfte Karte im Schülerbereich. Ergänzt wurden das Pixelsymbol „data“, der Hut „Funkantenne“ als Belohnung der Zusatzaufgabe und der Rahmen „Spurenleser“. Labor-Fenster haben eine schrumpfende Spalte, weil der Feed bei 390 px die Seite verbreiterte.

Typprüfung, Build und 43 Web-Tests sind bestanden. Neu sind Tests zu Rückschlüssen nur aus zwei Quellen, zur eindeutigen Lösung der Zusatzaufgabe, zum Feed-Algorithmus (gemischt, Filterblase, ohne Personalisierung gemischt, keine doppelten Beiträge) und zu Schutzmaßnahmen. Der Test deckte zwei Fehler auf, die behoben sind: wiederholte Beiträge in der Filterblase und eine von Gleitkomma-Rundung abhängige Platzverteilung. In der iPad-Emulation führte der Durchlauf über alle sechs Missionen und die Zusatzaufgabe zum Abzeichen. Die Filterblase stieg von 3 auf 5 von 6 Plätzen und war ohne Personalisierung wieder gemischt. D2, D3, Tabelle und D1-Zusatzaufgabe laufen weiter ohne Rückschritt, bei 390 px ohne horizontales Scrollen und ohne Konsolenfehler.

Offen sind Erprobung und iPad-Test aller Einheiten sowie die serverseitige Speicherung. Nächste fachliche Schritte sind T1 (Oberfläche der Tabellenkalkulation mit dem Pixelbild nach Zelladressen) und die Auswertung von Buchkapitel 3 für den Lernbereich Programmieren.

## Übersichtlichkeit · Aufgaben-Schrittwähler

Der Auftraggeber hat bemängelt, dass in „Ausprobieren und üben“ zu viele Aufgaben untereinander stehen. Neu ist learning/TaskSteps.tsx, eingesetzt in D1, D2, D3 und D4 bei „Ausprobieren und üben“ sowie im Klassenausflug, D2, D3 und D4 bei „Anwenden“. Sichtbar ist jeweils eine Aufgabe, der Zustand der anderen bleibt erhalten. Typprüfung, Build und 43 Tests sind bestanden. Die Durchläufe aller Einheiten in der iPad-Emulation wurden um das Antippen der Aufgaben in der Leiste ergänzt und sind grün. Bei 390 px gibt es kein horizontales Scrollen.

## T1 · Das Pixel-Rätsel vom Jugendtreff

Auf demselben Branch feat/klassenausflug-v2. Neu sind content/r8/tabellenblatt.json, learning/SheetBasicsLesson.tsx und learning/basics.test.ts. T1 deckt R8-2-K1 und R8-2-I1 ab und wird nur mit der Touch-Tabelle bedient. Die Lernenden tippen Zellen und Bereiche an, färben eine Pixel-Botschaft nach Zelladressen, korrigieren einen Spielplan und bauen als Nachweis ein eigenes Pixel-Rätsel, dessen Adressliste automatisch mit dem Bild verglichen wird. Die Tabelle (sheet/Sheet.tsx) hat dafür eine Farbpalette, meldet die aktuelle Markierung und erlaubt quadratische Zellen. Die Engine kann Adresslisten lesen (parseAddressList) und Zellen zu kürzesten Bereichen zusammenfassen (rangesFor). Ergänzt wurden das Pixelsymbol „brush“, der Rahmen „Zellprofi“ und die Malermütze als Belohnung der Zusatzaufgabe. Die Einheitenkarten stehen jetzt in der Reihenfolge D1–D4, T1, Klassenausflug.

Typprüfung, Build und 48 Web-Tests sind bestanden. Neu sind Tests zu Adresslisten, Bereichsbildung, Bildvergleich, Spielplan und Zusatzaufgabe. In der iPad-Emulation führte der Durchlauf über alle vier Zielzellen, die Pixel-Botschaft, die Zusatzaufgabe, den Spielplan und das eigene Rätsel zu sechs von sechs Missionen und dem Abzeichen. Tabelle, D2, D3, D4, Zusatzaufgaben und Tipps laufen weiter ohne Rückschritt, bei 390 px ohne horizontales Scrollen und ohne Konsolenfehler.

Offen ist der Test auf einem echten iPad. In der Emulation ignoriert Chrome Antippen etwa eine Sekunde lang nach einer Ziehbewegung. Auf dem Gerät ist zu prüfen, ob schnelles Färben nach dem Ziehen eines Bereichs zuverlässig reagiert. Nächste Schritte sind T2/T3 auf T1 aufbauen lassen (Einstieg ohne erneute Bedienungserklärung) und die Auswertung von Buchkapitel 3 für den Lernbereich Programmieren.

## Programmieren · Block-Labor und P1

Auf demselben Branch feat/klassenausflug-v2. Kapitel 3 des Schulbuchs ist strukturell ausgewertet (DIDAKTIK.md). Der Auftraggeber wünscht Scratch in der App, ohne sie zu verlassen. Der Scratch-Editor selbst scheidet aus (AGPL-3.0, Medien von MIT-Servern, kein Zugriff für Prüfungen). Mit Freigabe des Auftraggebers ist Blockly 12.5.1 (Apache-2.0) installiert (ADR-15). Neu sind apps/web/src/code mit Laufzeit, Programmformat, Scratch-Blöcken, Editor, Bühne und Pixelfiguren, die Spezifikation docs/PROGRAMMIEREN.md, content/r8/objekte-buehne.json und learning/ObjectsLesson.tsx. P1 ist die siebte Karte und deckt R8-3-K1 und R8-3-I1 ab. Ergänzt wurden das Pixelsymbol „code“, der Rahmen „Objektprofi“ und die Propellermütze.

Typprüfung, Build und 66 Web-Tests sind bestanden. Neu sind 10 Tests zu Laufzeit und Programmformat und 8 Tests zu P1, etwa eindeutiger Einstieg, Vorhersagewerte, Lösbarkeit ohne „gehe zu“, Fehlersuche, Erkennung des Quadrats und Kriterien des Lernprodukts. In der iPad-Emulation wurden Blöcke mit Touch-Ereignissen aus der Blockliste gezogen, Zahlen im Block bearbeitet und Kiki auf der Bühne angetippt. Der Durchlauf erreichte alle acht Missionen, die Zusatzaufgabe und das Abzeichen. Hut und Rahmen ließen sich wählen. Bei 390 px gab es kein horizontales Scrollen, keine Konsolenfehler und keine Anfrage an fremde Server. Der Durchlauf deckte drei Fehler auf, die behoben sind: Ohne Zeitlupe wurde nur der letzte Schritt in die Ablaufspur übernommen. Ein „warte“-Block hätte ohne Zeitlupe den Ablauf angehalten. Blockly öffnete Zahlen auf Tablets in einem Systemdialog und lud Grafiken von einem Google-Server. Alle anderen Einheiten laufen ohne Rückschritt.

Offen sind der Test auf echten iPads (Ziehen mit Finger und Stift, Bildschirmtastatur, Zwei-Finger-Zoom) und das Speichern der Programme mit dem Lernstand. Nächster Schritt ist P2 „Regeln für Figuren“ mit Flussdiagramm, falls/sonst und Berührungsabfrage, danach P3 mit Wiederholung, Zähler und Variablen.
