# Changelog

## 2026-12-08 · Veröffentlichung als Open Source

- Erste öffentliche Fassung auf Basis des Arbeitsstands feat/klassenausflug-v2, ohne frühere Arbeitshistorie.
- Code unter MIT (LICENSE), Unterrichtsinhalte und Dokumentation unter CC BY-SA 4.0 (LICENSE-CONTENT). SECURITY.md und CONTRIBUTING.md ergänzt, README um Status und Lizenz erweitert.
- Hinweise auf ein privates Repository und projektfremde Bezüge entfernt.

## 2026-12-01 · Phase 2, erster Lerninhalt

- Programmieren in der App: Block-Labor mit Scratch-Blöcken (Blockly 12.5.1, deutsche Scratch-Texte und -Farben), eigener Laufzeit, Pixelbühne mit Koordinaten, Objektkarten, Einzelschritt, Zeitlupe und Ablaufspur. Bedienung mit Finger und Stift, keine Abrufe fremder Server. Schulbuch Kapitel 3 strukturell ausgewertet.
- P1 „Bit und Kiki auf der Bühne“: Reihenfolge vorhersagen, Objektkarten ergänzen, Zustand vorhersagen, Bit ins Tor programmieren, Kiki beim Antippen verändern, Fehler finden und eigene Mini-Show mit Zustandsprotokoll. Abzeichen „Objektprofi“, Rahmen und Zusatzaufgabe mit Propellermütze.
- T1 „Das Pixel-Rätsel vom Jugendtreff“: Zellen und Bereiche antippen, Pixelbild nach Zelladressen färben, Spielplan korrigieren und eigenes Rätsel mit automatisch geprüfter Adressliste erstellen. Die Tabelle hat dafür eine Farbpalette, meldet die Markierung und erlaubt quadratische Zellen. Abzeichen „Zellprofi“, Rahmen und Zusatzaufgabe mit Malermütze. Die Einheitenkarten stehen in der Reihenfolge D1–D4, T1, Klassenausflug.
- Aufgaben-Schrittwähler: In „Ausprobieren und üben“ und „Anwenden“ ist immer nur eine Aufgabe sichtbar, mit nummerierter Leiste, Haken für erledigte Aufgaben und „Nächste Aufgabe“.
- D4 „Was verraten Noas Datenspuren?“ mit Datenspuren, Profil-Labor (Rückschlüsse erst aus verknüpften Quellen, passende Werbung), Feed-Labor zur Filterblase, Schutzmaßnahmen, Erklärkarte, Tipps, Missionen, Abzeichen „Spurenleser“, Rahmen und Zusatzaufgabe mit Funkantenne. Damit ist der Lernbereich Digitaler Informationsaustausch (D1–D4) als Übung vollständig. Labor-Fenster schrumpfen auf schmalen Bildschirmen.
- Avatar-Gesicht persönlicher: Augenform, Augenfarbe, Augenbrauen, Mund und Gesichtsdetails als eigene, immer freie Bausteine mit vergrößerter Vorschau. Neuer Baustein Kopfbedeckung. Freiwillige Zusatzaufgaben in allen vier Einheiten schalten Kletterhelm, Detektivmütze, Bauhelm und Tarnkappe frei, ohne XP.
- D3 „Was verrät Noa beim Anmelden?“ mit sparsamem Anmeldeformular, Cookie-Hinweis und Live-Datenfluss, Datenschutzerklärung zum Markieren, Adresszeilen-Prüfung, Infoblatt, Tipps, Missionen, Abzeichen „Datenschild“ und Avatar-Rahmen. Auswahllisten mit langen Optionen bleiben auf schmalen Bildschirmen in ihrer Breite.
- D2 „Welcher Beruf passt zu Kim?“ mit Berufsportal, Steckbrief-Vergleich, Quellencheck, Lernplattform mit geschütztem Bereich und Mediathek, Entscheidungskarte, Tipps, Missionen, Abzeichen „Berufsscout“ und passendem Avatar-Rahmen.
- Gestufte Tipps an der Arbeitsstelle (Ziel, Prinzip, Schritt, ähnliches Beispiel) mit Ursachendiagnose in der Tabelle, Niveau-abhängigem Angebot und Wartezeit zwischen den Stufen. Musterlösungen, Beispielantworten und Formel-Hilfen, die die Aufgabe lösen, entfernt. Regel: keine Buchverweise, Einheiten selbsttragend, per Test abgesichert.
- Eigene Tabellenkalkulation für Finger, Stift, Maus und Tastatur: Namenfeld, Bearbeitungsleiste, Formel-Tasten mit $-Umschalter, Bezüge per Antippen mit farbiger Hervorhebung, Ausfüllkästchen, Markierungsgriff, Menü bei langem Drücken, Kopieren, Einfügen, Rückgängig, Funktionen SUMME, MITTELWERT, MIN, MAX, ANZAHL und RUNDEN sowie Fehlerwerte mit Erklärung. Der Klassenausflug nutzt sie statt der Formelfelder. Schulbuch Kapitel 2 strukturell ausgewertet.
- Gesamte Oberfläche im Pixel-Stil: Pixelsymbole im 12er-Raster, Pixel-Avatare im 32er-Raster mit Umriss und Schattierung, eckige Flächen mit harten Schatten, eindrückbare Schaltflächen, XP-Leiste aus Blöcken und Pixelraster im Kopfbereich. Pixelschrift Pixelify Sans lokal eingebunden.
- Lerneinstellungen (Sprachfassung und Niveau) legt die Lehrkraft je Schülerkonto oder für die ganze Klasse fest. Schülerkonten sehen sie nur. Neue Spalten im Schülerkonto, API mit Rollen- und Klassenprüfung, Tests erweitert.
- Avatarbaukasten mit eigenem SVG-Avatar, Editor und Freischaltung von Extras über Stufen und Abzeichen. Identitätsmerkmale wie Hautton, Frisur und Kopftuch sind nie gesperrt.
- Designsystem mit Tokens, eigenem Symbolset, Callouts für Ziel, Aufgabe, Niveau, Lernprodukt und Test sowie Farbcodierung der Lernabschnitte eingeführt.
- Schulbuch Kapitel 1 strukturell ausgewertet und Folgerungen für D1 bis D4 dokumentiert. Tokens unterstützen ausdrücklich gewähltes Hell oder Dunkel per data-theme.
- Gamification mit Missionen, XP, Stufen, Abzeichen, Campusübersicht, Einheitenkarten und XP-Meldungen ergänzt. Fehler kosten keine XP, es gibt keine Ranglisten.
- Klassenausflug Version 2: Entscheidung über 15 € Elternbeitrag pro Person mit Schätzung, Summe und Kosten pro Person, wählbaren Planänderungen mit sofortiger Folge, Transfer auf einen Waffelstand und Budgetempfehlung mit Kriterien.
- Klassenausflug als interaktive Übung mit drei Niveaus, zwei deutschen Sprachfassungen, kopierbaren Formeln und Kompetenzcheck ergänzt.
- Kursansicht mit sechs aufklappbaren Lernabschnitten, separaten Lerneinstellungen und responsivem Tabellenlabor gestaltet.
- D1 mit interaktiver Lernsuche, Zuordnung der Systembausteine, Transfer und Kompetenzcheck ergänzt.
- D1 überarbeitet mit lebensnaher Angebotstafel, eigenen Suchversuchen, Transfer und Lernprodukt. Didaktik und Claude-Code-Übergabe dokumentiert.
- Formelauswertung, absolute und relative Zellbezüge, alternative Lösungswege und Fehlerrückmeldungen automatisiert geprüft.

## 2026-12-01 · Phase 1, Grundsystem

- Entwicklungsgrundlage mit React, Fastify, PostgreSQL, npm-Lockfile, Compose, Devcontainer und CI-Ablauf eingerichtet.
- Personal- und Schüleranmeldung, Rollen, Klassenanlage und pseudonyme Kontenstapel mit einmaliger PIN-Ausgabe und PIN-Reset umgesetzt.
- Grundoberflächen und automatisierte Prüfungen gegen PostgreSQL ergänzt.

## 2026-12-01 · Phase 0

- LehrplanPLUS Informatik R8 ausgewertet und Kompetenz- und Inhaltsmatrix mit zwölf geplanten Einheiten angelegt.
- Projektanforderungen, Architektur, Datenmodell, Datenschutz, Bedrohungsmodell, Design, iPad-Prüfbetrieb und Betriebsoptionen dokumentiert.
- Entwicklungsphasen mit Abnahmekriterien, Werkzeugauswahl und Übergabestruktur festgehalten.
