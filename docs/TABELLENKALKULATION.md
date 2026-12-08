# Tabellenkalkulation für Finger und Stift

InformatikCampus enthält eine eigene Tabellenkomponente. Sie verwendet die Begriffe und Abläufe gängiger Tabellenkalkulationen, ist aber für iPads ohne Maus gebaut. Begründung: Fertige Komponenten sind auf Maus und Tastatur ausgelegt, lassen sich schwer mit Unterrichtsprüfungen verbinden und bringen teils Lizenz- und Größenfragen mit. Die didaktische Grundlage steht in [Didaktik](DIDAKTIK.md).

## Bedienung

| Handlung | Finger | Stift | Maus und Tastatur |
| --- | --- | --- | --- |
| Zelle wählen | Antippen | Antippen | Klicken, Pfeiltasten |
| Bearbeiten | Doppeltippen oder Bearbeitungsleiste | Doppeltippen, Scribble in der Bearbeitungsleiste | Doppelklick, Eingabe, F2 |
| Bestätigen oder abbrechen | ✓ oder ✗ in der Leiste | ✓ oder ✗ | Eingabe oder Esc |
| Bezug in Formel einfügen | Zelle antippen | Zelle antippen | Zelle klicken |
| Bereich in Formel einfügen | Über Zellen ziehen | Über Zellen ziehen | Ziehen |
| Bereich markieren | Runden Markierungsgriff ziehen | Über Zellen ziehen | Ziehen, Umschalt + Pfeil |
| Ausfüllen und Kopieren | Quadratisches Ausfüllkästchen ziehen | Ausfüllkästchen ziehen | Ausfüllkästchen ziehen, Strg + D |
| `$` umschalten | Taste `$` in der Formel-Leiste | Taste `$` | F4 |
| Menü | Lange drücken oder Menütaste | Lange drücken | Rechtsklick |
| Rückgängig | Taste ↶ | Taste ↶ | Strg + Z |

- Pointer Events vereinheitlichen Finger, Stift und Maus. Fingerbewegungen außerhalb der Griffe scrollen die Tabelle. Beim Stift wird das Scrollen unterdrückt (Touch.touchType „stylus“), damit präzise Markierungen möglich sind. Während eine Formel bearbeitet wird, wählen Fingerbewegungen über Zellen einen Bereich.
- Griffe sind sichtbar 24 bis 32 px groß und haben eine Trefferfläche von mindestens 44 px.
- Die Formel-Leiste über der Bildschirmtastatur enthält `=` `+` `−` `*` `/` `(` `)` `:` `;` `$` sowie SUMME, MITTELWERT, MIN und MAX. Die Bearbeitungsleiste bleibt ein echtes Textfeld, damit Scribble mit dem Apple Pencil funktioniert.
- Bezüge werden in der Tabelle farbig umrandet und in der Formelvorschau in derselben Farbe gezeigt.
- Gesperrte Zellen (Vorgaben der Einheit) lassen sich wählen und als Bezug nutzen, aber nicht ändern.

## Rechnen

- Formeln beginnen mit `=`. Operatoren sind `+ - * / ^`, Klammern und Prozentzeichen. Dezimalkomma und Argumenttrenner `;` folgen der deutschen Schreibweise, ein Dezimalpunkt wird ebenfalls akzeptiert.
- Bezüge: relativ `B2`, absolut `$B$2`, gemischt `$B2` und `B$2`. Bereiche `A1:C3` sind in Funktionen erlaubt.
- Funktionen: SUMME, MITTELWERT, MIN, MAX, ANZAHL, RUNDEN.
- Fehlerwerte mit Erklärung beim Antippen: `#WERT!` (Text in einer Rechnung), `#DIV/0!` (Teilen durch null), `#BEZUG!` (Bezug außerhalb der Tabelle nach dem Kopieren), `#NAME?` (unbekannte Funktion), `#ZIRKEL!` (Formel bezieht sich auf sich selbst).
- Eine unvollständige Formel wird nicht übernommen. Die Leiste erklärt, was fehlt.
- Ausfüllen setzt Zahlenfolgen, Wochentage, Monate und Texte mit Endziffer fort und verschiebt Formeln relativ.
- Eingaben wie `7,50 €`, `10 %` oder `4 m` werden als Zahl mit Format gespeichert.

## Ausbaustufen

1. Jetzt: Raster, Auswahl, Bearbeitung, Formel-Leiste, Bezüge per Antippen, Ausfüllkästchen, Markierungsgriff, Menü, Kopieren und Einfügen, Rückgängig, Funktionen, Fehlerwerte, Formate, gesperrte Zellen. Erster Einsatz im Klassenausflug.
2. Danach: Zellfarbe für T1, Sortieren und Filtern, Spaltenbreite mit `###`, mehrere Tabellenblätter, gemischte Bezüge als Vertiefung.
3. Später: Diagramme für das Abschlussprojekt.

Nach jeder Stufe ist ein Test auf echten iPads mit Finger, Apple Pencil und Bildschirmtastatur nötig.

## Stand und Prüfungen

Stufe 1 ist umgesetzt ([engine.ts](../apps/web/src/sheet/engine.ts), [Sheet.tsx](../apps/web/src/sheet/Sheet.tsx)) und im Klassenausflug im Einsatz. Ein automatisierter Durchlauf in einer iPad-Emulation in Chromium hat bestätigt:

- Formeln per Antippen eingeben
- Ausfüllen mit dem Finger (Touch-Ereignisse) und mit dem Stift (Pointer-Typ „pen“)
- Bereich `E2:E4` per Fingerziehen
- `$`-Taste
- gesperrte Vorgaben
- `#WERT!` mit Erklärung
- Menü bei langem Drücken
- Ablehnung unvollständiger Formeln
- 8 von 8 Zellen über alle Testwerte

Gefundene und behobene Fehler: Die Bezugsleiste ließ die Tabelle während des Ziehens verrutschen, deshalb ist ihre Höhe jetzt fest. Die letzte Zugbewegung vor dem Loslassen ging verloren, jetzt zählt beim Loslassen die Endposition.

Offen für den iPad-Test:

- In der Emulation ging ein Tipp verloren, der innerhalb von etwa 150 ms nach einer Ziehbewegung kam. Mit menschlicher Pause trat das nicht auf. Auf echten Geräten mit Finger und Apple Pencil prüfen.
- Scribble in der Bearbeitungsleiste prüfen.
- Verhalten der Bildschirmtastatur prüfen.
- Unterdrückung des Scrollens beim Stift (Touch.touchType) prüfen.

