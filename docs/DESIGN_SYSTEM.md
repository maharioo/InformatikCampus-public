# Designkonzept

Eigenständiges Campus-Dashboard mit ruhigen Flächen und klarer Gewichtung. Der Schülerbereich beginnt mit der nächsten Aufgabe, Frist und gespeichertem Stand. Danach folgen Lernpfad und persönlicher Fortschritt. Der Lehrerbereich beginnt mit Klassenwahl, offenen Aufgaben und Abdeckung. Prüfungen zeigen Startstatus, Restzeit, Synchronisierung und Abgabe; Gamification tritt dort zurück.

Alle Werte liegen als CSS-Variablen in [tokens.css](../apps/web/src/design/tokens.css), die Bausteine in [components.css](../apps/web/src/design/components.css). Komponenten verwenden nur Tokens, keine Rohfarben. Dunkelmodus und reduzierte Bewegung werden zentral über die Tokens umgeschaltet.

| Token | Hell | Dunkel |
| --- | --- | --- |
| --bg Hintergrund | #F5F7FB | #101827 |
| --surface Oberfläche | #FFFFFF | #182337 |
| --text Haupttext | #17233C | #F1F5FC |
| --accent Akzent und Aufgabe | #2448BE | #AEC0FF |
| --focus Fokus | #6C36BD | #D8BDFF |
| --error Fehlertext | #9E2639 | #FFADB3 |
| --success Erledigt | #1D7A36 | #8FE0A5 |
| --xp XP-Text | #9A6200 | #F6C453 |
| --xp-fill XP-Leiste und Abzeichen | #F2B233 | #F2B233 |

Abstände --space-1 bis --space-8 im 4-px-Raster, Radien --radius-s/m/l/xl mit 8, 12, 16 und 24 px, Schriftgrößen --text-s/m/l/xl, Mindestzielgröße --target 44 px und eine gemeinsame Bewegungsdauer --motion.

Textgrößen ab 16 px, Zeilenhöhe 1,5, Abstände auf einem 4-px-Raster. Bedienelemente streben 44 × 44 CSS-Pixel an. Systemschriften reichen für den Anfang. Optionale Schriftdateien lokal mit Lizenz ausliefern. Kontraste für tatsächliche Kombinationen und Zustände bei Implementierung messen. Unterstreichung für Textlinks, sichtbarer Tastaturfokus, Fehlermeldungen mit Text und Icon.

| Baustein | Verhalten |
| --- | --- |
| Lernkarte und Lernschritt | Thema, erwartete Aktion, Fortschritt, Hilfe sowie Wiederaufnahme |
| Tabellenraster | Touch-Auswahl, Formelfeld, Tastaturnavigation und zugängliche Zellbezeichnung |
| Blockly-Arbeitsbereich | Bedienelemente in Griffweite. Tastaturzugang und zugänglichen gleichwertigen Arbeitsweg erproben |
| Statusleiste und Dialog | Offlinezustand und Serverbestätigung verständlich anzeigen. Fokus nach Schließen zurücksetzen |
| Klassenübersicht | Eindrückbare Filter und lesbare Tabellen im Querformat, Kartenansicht auf schmalen Flächen |

Lesereihenfolge und sichtbare Reihenfolge stimmen überein. RTL nutzt logische CSS-Eigenschaften, Code und Formeln behalten LTR. Animationen respektieren reduzierte Bewegung. Ausrichtung, Zoom und Texteingabe dürfen keinen Verlust bereits eingetragener Antworten auslösen. WCAG 2.2 AA ist das Abnahmeziel. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Kursansicht

Die erste Lerneinheit zeigt Titel, Fach, Klasse und Dauer in einem gemeinsamen Kopfbereich. Die Lerneinstellungen bleiben vom Akkordeon getrennt und rücken auf schmalen Bildschirmen über die Abschnitte. Jeder Abschnitt lässt sich einzeln und alle lassen sich gemeinsam auf- oder zuklappen. Ausgeblendete Abschnitte verlassen die Tastaturreihenfolge, der Bearbeitungszustand bleibt in der geöffneten Ansicht erhalten. Das Tabellenraster scrollt bei Bedarf innerhalb seines eigenen Bereichs.

## Symbole

Das Symbolset ist eigenständige Pixelgrafik ([Icon.tsx](../apps/web/src/design/Icon.tsx)): Jedes Symbol ist ein 12×12-Raster, wird in Vielfachen von 12 px scharf dargestellt und übernimmt die Farbe über currentColor. Es gibt keine externe Bibliothek. Jedes Symbol hat im Campus genau eine Bedeutung und steht immer mit Text, nie allein. Symbole sind für Screenreader ausgeblendet.

| Bereich | Symbol | Bedeutung | Farbe |
| --- | --- | --- | --- |
| Lernabschnitt | discover · Kompass | Entdecken | --kind-discover Bernstein |
| Lernabschnitt | understand · Glühbirne | Verstehen | --kind-understand Violett |
| Lernabschnitt | practice · Messkolben | Ausprobieren und üben | --kind-practice Petrol |
| Lernabschnitt | apply · Zielscheibe | Anwenden | --kind-apply Orange |
| Lernabschnitt | check · Schild mit Haken | Kompetenzcheck | --kind-check Grün |
| Lernabschnitt | summary · Lesezeichen | Zusammenfassung | --kind-summary Schiefer |
| Baustein | goal · Fahne | Ziel („Ich kann …“) und Missionen | wie Entdecken |
| Baustein | task · Stift | Aufgabe | Akzent |
| Baustein | level · Treppe | Niveauauftrag Basis, Standard, Profi | wie Verstehen |
| Baustein | example · Auge | Beispiel oder Erklärung zum Aufklappen | Text |
| Baustein | product · Dokument | Lernprodukt | wie Anwenden |
| Baustein | test · Kreis mit Haken | Test, Wissenscheck, automatische Prüfung | wie Kompetenzcheck |
| Baustein | info · Kreis mit i | Hinweis | wie Zusammenfassung |
| Baustein | hint · Sprechblase mit Fragezeichen | Tipp, gestufte Hilfe | --xp-fill, Beispielstufe wie Verstehen |
| Gamification | xp · Stern | XP | --xp |
| Gamification | badge · Medaille | Abzeichen erhalten | --xp-fill |
| Gamification | lock · Schloss | Abzeichen noch gesperrt | Text gedämpft |
| Status | done · Haken | Mission oder Abschnitt erledigt | --success |
| Einheit | sheet · Tabelle, search · Lupe | Tabellenkalkulation, Informationssysteme | Akzent |

Ein Lernabschnitt zeigt sein Symbol in einer farbigen Kachel und einen farbigen Randstreifen. Innerhalb eines Abschnitts kennzeichnen Callouts die Bausteine Ziel, Aufgabe, Niveau, Lernprodukt, Test und Hinweis mit Symbol, Großbuchstaben-Label und Randfarbe. Neue Einheiten verwenden diese Komponenten ([Callout.tsx](../apps/web/src/design/Callout.tsx)) statt eigener Auszeichnungen.

## Gamification

Gamification macht individuellen Fortschritt sichtbar und belohnt belegte Lernschritte. Sie folgt A08 und dem Projektkonzept.

- Jede Einheit definiert in ihrer Inhalts-JSON Missionen mit Abschnitt, XP und beiden Sprachfassungen sowie ein Abzeichen. Eine Einheit hat 100 XP. Ein automatischer Test prüft das.
- XP gibt es nur für beobachtbare Leistungen wie ein Budgetblatt, das alle Testfälle besteht, eine Entscheidung, ein geprüftes Lernprodukt oder einen gelösten Wissenscheck. Reines Öffnen oder Klicken bringt keine XP. Selbstkontrollkriterien zählen als Lernprodukt-Mission.
- Jede Mission zählt einmal. Fehlversuche kosten nichts, es gibt keine Zeitboni, keine Serien und keinen Vergleich mit anderen. Stufen umfassen je 100 XP und heißen Startklar, Spurensuche, Werkstatt, Durchblick und Meisterklasse.
- Sichtbar sind Stufe, XP-Leiste und Abzeichenregal im Schülerbereich, Einheitenkarten mit Missionen und XP, XP-Leiste und Abzeichen im Kopf der Einheit, Missionsliste in der Seitenleiste, offene XP oder „Erledigt“ an jedem Abschnitt, eine kurze XP-Meldung (aria-live, reduzierte Bewegung beachtet) und ein Abschlussbanner.
- Im Prüfungsmodus wird Gamification ausgeblendet. Bis zur serverseitigen Speicherung als deduplizierte XP-Ereignisse gilt der Fortschritt nur für die geöffnete Sitzung. Das wird in der Oberfläche benannt.

## Avatare

Schülerinnen und Schüler gestalten einen eigenen Avatar aus Bausteinen ([avatar.ts](../apps/web/src/avatar/avatar.ts), [Avatar.tsx](../apps/web/src/avatar/Avatar.tsx), [AvatarEditor.tsx](../apps/web/src/avatar/AvatarEditor.tsx)). Zur Verfügung stehen Hautton, Frisur, Haar- und Tuchfarbe, Augen, Augenfarbe, Augenbrauen, Mund und Gesichtsdetails sowie Oberteil, Hintergrund, Muster, Accessoire, Kopfbedeckung und Rahmen. Es gibt keine Fotos und keine Bild-Uploads. Gespeichert wird nur die Auswahl je Baustein als ID.

- **Gesicht** · Sechs Augenformen, sechs Augenfarben mit Lichtpunkt, sechs Augenbrauen in Haarfarbe, acht Münder und vier Gesichtsdetails (Sommersprossen, Wangenröte, Pflaster, Muttermal) machen den Avatar persönlich. Die Formen sind als kleine Pixelraster beschrieben und an der Gesichtsmitte gespiegelt. Im Editor zeigen die Vorschauen dieser Bausteine einen vergrößerten Gesichtsausschnitt.
- **Nie gesperrt** · Merkmale der Identität sind nie gesperrt: alle Hauttöne, Frisuren einschließlich Kopftuch, natürliche Haarfarben und alle Gesichtsbausteine. Ausnahme ist nur der Irokese als Effektfrisur.
- **Freischaltbare Extras** · Freischaltbar sind ausschließlich Extras. Fantasie-Haarfarben, Muster, Kopfhörer, Cap und Code-Krone kommen über Stufen, Rahmen über Abzeichen. Kletterhelm, Detektivmütze, Bauhelm, Tarnkappe, Funkantenne, Malermütze und Propellermütze kommen über freiwillige Zusatzaufgaben der Einheiten. Gesperrte Optionen zeigen ein Schloss und den Weg zur Freischaltung.
- **Kein Wettbewerb** · Es gibt keine Käufe, keine Währung und keine öffentliche Anzeige. Der Avatar erscheint in der eigenen Campusübersicht mit der Stufe als Abzeichen.
- **Rückfall und Übernahme** · Eine gesperrte oder unbekannte Auswahl fällt auf die Grundeinstellung zurück. Eine frühere Auswahl wird übernommen: Aus dem Ausdruck werden Mund und Augen, Cap und Krone wandern zur Kopfbedeckung. Tests sichern diese Regeln ab.
- **Bedienung** · Der Editor ist ein modaler Dialog mit Registerkarten und Optionen als Optionsfelder, bedienbar mit Tastatur, Finger und Stift. Die Vorschau trägt eine Textbeschreibung.

## Zusatzaufgaben

Jede Einheit hat eine freiwillige Knobelaufgabe (bonus in der Inhalts-JSON, Baustein [BonusTask](../apps/web/src/learning/BonusTask.tsx), Callout „Zusatzaufgabe“ mit gestricheltem Rahmen). Zusatzaufgaben werden automatisch geprüft, geben keine XP und beeinflussen weder Stufen noch Abzeichen. Sie schalten einen Hut für den Avatar frei. Die Missionsliste führt sie getrennt, beim Lösen erscheint die Meldung „Neu für deinen Avatar: …“.

| Einheit | Zusatzaufgabe | Belohnung |
| --- | --- | --- |
| Klassenausflug | Plan, der auch bei zwei Absagen höchstens 15 € pro Person kostet | Kletterhelm |
| D1 | Vier Einstellungen mit genau einem Treffer | Detektivmütze |
| D2 | Welcher Technikberuf kommt dazu, wenn Kim nur drinnen arbeitet? | Bauhelm |
| D3 | Empfänger von Noas Standort in einer zweiten Datenschutzerklärung finden | Tarnkappe |
| D4 | Eine Datenquelle abschalten, sodass weder Wohnort noch Schule erraten werden | Funkantenne |
| T1 | Anzahl der Zellen im Bereich B2:I7 | Malermütze |
| P1 | Bit läuft ein Quadrat und steht danach wie am Anfang | Propellermütze |

## Lerneinstellungen

Sprachfassung und Niveau legt die Lehrkraft in der Kontenliste fest, je Konto oder für alle Konten einer Klasse. Die Lerneinheit zeigt sie als Hinweis „Eingestellt von deiner Lehrkraft“. Schülerkonten haben keine Bedienelemente dafür.

## Pixel-Stil

Die gesamte Oberfläche folgt einem Pixelgrafik-Stil. Die Regeln stehen in der zuletzt geladenen Ebene [pixel.css](../apps/web/src/design/pixel.css).

- Formen: keine Rundungen (alle Radius-Tokens sind 0), kräftige Umrisse mit --pixel (3 px) in --outline und harte versetzte Schatten --pixel-shadow in --drop.
- Bedienung: Schaltflächen sinken beim Drücken um den Schattenversatz ein. Gewählte Zustände bleiben eingedrückt. Deaktivierte Elemente haben gestrichelte Umrisse.
- Bewegung: --motion läuft in Stufen (steps). Bei reduzierter Bewegung entfällt sie.
- Kopfbereich: Ein 16-px-Pixelraster liegt über der Fläche, unten rechts steht eine Blockgrafik in den Abschnittsfarben.
- XP-Leiste aus Blöcken mit Umriss, Stufenabzeichen als quadratisches Pixelschild.
- Symbole als 12er-Raster, Avatare als 32er-Raster ([Avatar.tsx](../apps/web/src/avatar/Avatar.tsx)) mit Sprite-Umriss, Schattierung rechts und optionalem Pixelrahmen. Die Darstellung erfolgt mit crispEdges in ganzzahligen Vielfachen.
- Schrift: --font-display ist Pixelify Sans (OFL-1.1), lokal über @fontsource/pixelify-sans in den Stärken 400 und 700 ausgeliefert, ohne Ligaturen. Sie steht nur bei festen Wörtern ohne Ziffern: Markenname, Abschnittsnamen, Seitenleistentitel und Stufennamen, jeweils in gemischter Schreibung. In dieser Schrift sind B und 8, 5 und S, € und @ sowie das große Z schwer unterscheidbar, und Zelladressen wie B2 werden mehrdeutig. Ziffern, Zelladressen, Codes, XP-Angaben, Labels in Großbuchstaben und frei formulierte Titel nutzen deshalb --font-label (Monospace mit eindeutigen Ziffern). Fließtext bleibt in der Systemschrift, damit längere Texte und das einfache Deutsch gut lesbar bleiben.
- Barrierefreiheit: Zielgrößen ab 44 px, sichtbarer Fokus mit 3-px-Umriss, Kontraste über dieselben Farb-Tokens. Im Dunkelmodus werden die Umrisse hell, die Schatten bleiben schwarz.

## Tipps

Die Komponente [HintLadder](../apps/web/src/learning/HintLadder.tsx) zeigt gestufte Hilfen. Sie besteht aus einem Knopf mit Sprechblasensymbol („Tipp anzeigen“ oder, wenn angeboten, „Brauchst du einen Tipp?“ in Gelb mit kurzem Anstupsen) und einer wachsenden Liste mit „Tipp 1“, „Tipp 2“, … und „Beispiel“. Die nächste Stufe bleibt gesperrt, bis ein eigener Versuch erfolgt oder 15 Sekunden vergangen sind. Ein Hinweis erklärt das. Die Tabelle bindet Tipps über renderHelp zur gewählten Zelle ein. Die Didaktik der Stufen steht in [Didaktik](DIDAKTIK.md).

## Aufgaben-Schrittwähler

Hat ein Lernabschnitt mehrere Aufgaben, zeigt [TaskSteps](../apps/web/src/learning/TaskSteps.tsx) sie nacheinander. Die Leiste nennt alle Aufgaben mit Nummer, die Zusatzaufgabe mit Medaille und gestricheltem Rahmen, erledigte Aufgaben mit Haken. Sichtbar ist immer nur die gewählte Aufgabe. Unten führen „Nächste Aufgabe: …“ und eine Zurück-Taste weiter und scrollen zur Leiste. Ausgeblendete Aufgaben bleiben erhalten, Eingaben gehen beim Wechseln nicht verloren. Hinweise, die für alle Aufgaben gelten, etwa der Niveauauftrag, stehen über der Leiste. Aufgabentitel unterscheiden sich von den Tasten innerhalb der Aufgabe.
