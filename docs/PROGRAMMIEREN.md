# Programmieren im Block-Labor

Die Lernenden programmieren im Lernbereich Programmieren in InformatikCampus selbst, ohne die App zu verlassen. Das Block-Labor sieht aus wie Scratch und verhält sich auch so. Es ist aber eine eigene Umsetzung und nicht der Scratch-Editor.

## Warum nicht der Scratch-Editor selbst

- **Lizenz** · Der Scratch-Editor (scratch-gui) steht in der aktuellen Fassung unter AGPL-3.0. Eingebettet müsste InformatikCampus insgesamt unter AGPL veröffentlicht werden.
- **Datenschutz** · Der Editor lädt Figuren, Klänge und Hintergründe von Servern des MIT. Schülergeräte würden dabei ihre Adresse an einen Dienst außerhalb der Schule senden.
- **Prüfung** · Missionen, Ablaufspur und Objektkarten brauchen Zugriff auf den Programmzustand. Dafür reicht ein eingebetteter Fremdeditor nicht aus.
- **Größe und Geräte** · Der Editor ist sehr groß und für Maus und Tastatur gebaut. Ereignisse wie Pfeiltasten oder Mauszeiger gibt es auf iPads ohne Maus nicht.

## Aufbau

| Teil | Datei | Aufgabe |
| --- | --- | --- |
| Laufzeit | [runtime.ts](../apps/web/src/code/runtime.ts) | Führt Skripte aus, mehrere Skripte laufen nebeneinander, Warten mit virtueller Zeit, Einzelschritt, Ablaufspur |
| Programmformat | [program.ts](../apps/web/src/code/program.ts) | Übersetzt das JSON-Format von Blockly in Skripte und zurück, ohne Blockly zu laden |
| Blöcke | [blocks.ts](../apps/web/src/code/blocks.ts) | Blockly-Blöcke mit Scratch-Namen (opcode), deutschen Scratch-Texten, Farben und Kategorien |
| Editor | [BlockEditor.tsx](../apps/web/src/code/BlockEditor.tsx) | Lädt Blockly erst, wenn die Arbeitsfläche sichtbar ist, und wechselt zwischen den Skripten der Figuren |
| Labor | [CodeLab.tsx](../apps/web/src/code/CodeLab.tsx) | Bühne 480 × 360 mit Koordinatengitter, Objektkarten, Figurenwahl, Start, Einzelschritt, Stopp, Zeitlupe |
| Figuren | [sprites.ts](../apps/web/src/code/sprites.ts) | Eigene Pixelfiguren Bit und Kiki mit je zwei Kostümen |

Blockly 12.5.1 (Apache-2.0) ist die einzige neue Abhängigkeit, exakt gepinnt und vom Auftraggeber freigegeben. Es wird nur geladen, wenn ein Block-Labor sichtbar wird.

## Verhalten wie in Scratch

- Koordinaten von -240 bis 240 und -180 bis 180, Richtung 90 nach rechts und 0 nach oben, Richtungen im Bereich -179 bis 180. Figuren bleiben auf der Bühne.
- Blöcke wirken nur unter einem gelben Startblock. Lose Blöcke laufen nicht, darauf weist ein Hinweis hin.
- Freigegebene Blöcke: Wenn ⚑ angeklickt wird, Wenn diese Figur angeklickt wird, gehe …er Schritt, drehe dich ↻/↺, gehe zu x: y:, ändere/setze x und y, setze Richtung, sage, sage … für … Sekunden, wechsle zu Kostüm, wechsle zum nächsten Kostüm, ändere/setze Größe, ändere Effekt Farbe, zeige dich, verstecke dich, warte, wiederhole … mal. Welche Blöcke eine Aufgabe anbietet, steht im Inhalt.
- Der Farbeffekt verschiebt den Farbton und läuft nach 200 wieder von vorn.

## Bewusste Abweichungen

- **Start immer vom Startplatz** · Mit der grünen Fahne stehen die Figuren wieder an ihrem Startplatz, damit Ergebnisse vergleichbar und prüfbar sind. In Scratch bleiben Figuren dort, wo das letzte Programm sie hingebracht hat.
- **Zeitlupe** · Standardmäßig dauert jeder Block knapp eine halbe Sekunde, damit man die Wirkung einer Sequenz sieht. Ohne Zeitlupe laufen die Blöcke wie in Scratch ohne Pause.
- **Einzelschritt, Objektkarten und Ablaufspur** · Gibt es in Scratch nicht. Sie zeigen nach jedem Block, welcher Attributwert sich geändert hat.
- **Antippen statt Maus und Tasten** · Ereignisse sind die grüne Fahne und das Antippen einer Figur. Tastenereignisse folgen erst, wenn eine Bildschirmtastatur für Spiele geplant ist.

## Bedienung mit Finger und Stift

- Blöcke werden aus der Blockliste gezogen und unter den Startblock gehängt. Zum Löschen zieht man einen Block zurück in die Blockliste.
- Zahlen und Texte werden direkt im Block bearbeitet. Blockly öffnet auf Tablets sonst einen Systemdialog, das ist abgeschaltet.
- Eigene Tasten zum Vergrößern, Verkleinern und Holen der Skripte nach oben links. Zoom-Grafiken, Papierkorb und Töne von Blockly sind abgeschaltet, damit nichts von fremden Servern geladen wird. Im Test gab es keine Anfrage außerhalb der App.
- Neue Skripte stehen oben links, wie in Scratch.

## Prüfungen

- Laufzeit und Programmformat haben eigene Tests (runtime.test.ts).
- P1 prüft Einstieg, Vorhersage, Zielaufgabe, Fehlersuche, Zusatzaufgabe und Lernprodukt automatisch mit derselben Laufzeit (objects.test.ts).
- Der Durchlauf in der iPad-Emulation zieht Blöcke mit Touch-Ereignissen, bearbeitet Zahlen und tippt Figuren an.

## Offen

- Test auf echten iPads: Ziehen aus der Blockliste mit Finger und Apple Pencil, Bildschirmtastatur beim Bearbeiten von Zahlen, Zwei-Finger-Zoom.
- Für P2 bis P5: Blöcke für Bedingungen (falls, sonst, wird berührt), Variablen, Operatoren, frage und Antwort sowie Nachrichten. Dazu Ablaufspur mit Zählerständen.
- Speichern der Programme mit dem Lernstand und gegebenenfalls Ausgabe als Scratch-Datei (.sb3), damit Lernende in Scratch weiterarbeiten können.
