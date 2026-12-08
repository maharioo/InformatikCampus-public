# Prüfungsmodus und iPad-Machbarkeit

Die Lehrkraft veröffentlicht eine unveränderliche Prüfungsfassung und startet den Durchgang zentral. Beim Start speichert der Server Serverzeit, Teilnehmerfrist, gewährte Zeitverlängerung, Aufgabenreihenfolge, Variantenparameter und Notenschlüssel. Der Client visualisiert die Restzeit anhand der Serverzeit. Autosave überträgt Revisionen und zeigt die letzte Bestätigung. Bei kurzer Unterbrechung kann der offene Tab aus dem Arbeitsspeicher weiter senden, sobald die Verbindung wieder verfügbar ist. Nach Neuladen ist die letzte bestätigte Serverfassung verfügbar. Nach Fristablauf gilt der letzte bestätigte Stand gemäß vorab kommunizierter Regel. Lehrkräfte können protokolliert verlängern oder einen Ersatzversuch einrichten. Abgabe und Fristprüfung sind atomar. Bewertung, Nachkorrektur und Sichtbarkeit sind getrennt. Aufgabenlösungen und private Prüffälle bleiben bis zur Freigabe auf dem Server.

## Geräteoptionen

| Mittel | Beleg und Einsatzgrenze |
| --- | --- |
| Apple Classroom | Lehrkräfte können unterstützte Apps öffnen und bei passenden verwalteten Klassen und Richtlinien sperren. Website-Navigation und App-Sperre sind unterschiedliche Aktionen. Geräte- und Klassenkonfiguration entscheiden über Verfügbarkeit. [Apple Classroom](https://support.apple.com/guide/classroom/manage-students-app-usage-cla9c29dc86b/web) |
| Betreute iPads und MDM App Lock | App Lock bindet ein Gerät an eine App. Eine Safari-Sperre beschränkt ohne weitere Maßnahmen nicht die erreichbaren Websites. [Apple App Lock](https://support.apple.com/guide/deployment/dep80a981/web) |
| Verwalteter Webclip | Startsymbol und optional Vollbild. Eignung als separates Ziel des gewählten MDM-Protokolls und Verhalten externer Links vor Ort prüfen. [Apple Einstellungen für Bildung](https://support.apple.com/guide/deployment-education/eduee8624eef/web) |
| URL-Allowlist und Webfilter | Apple unterstützt eingeschränkte Website-Listen und weitere Filterkonfigurationen. Im Pilot nur eigene Prüfungsdomain zulassen, Pfad-, Redirect-, Netzwerk- und App-Verhalten real prüfen. [Apple Web Content Filter](https://support.apple.com/guide/deployment/depc77c9609/web) |
| Jamf School und Jamf Pro | Beide dokumentieren Single App Mode für betreute Geräte. Jamf School dokumentiert Safari als mögliches Ziel und Webclips separat. Rücknahme von Profil und Freigabe testen. [Jamf School](https://learn.jamf.com/r/en-US/jamf-school-documentation/Enabling_Single_App_Mode) · [Jamf Pro](https://learn.jamf.com/r/en-US/jamf-pro-documentation-11.27.0/Configuring_Single_App_Mode_for_Mobile_Devices) |
| Relution | Unterstützt Single App Mode über iOS-Richtlinien. Separat vorhandene Möglichkeiten der Teacher App und schulisches Enrollment prüfen. [Relution Single App Mode](https://hub.relution.io/docs/apple-ios/policies/single-app-mode/) · [Relution Teacher](https://hub.relution.io/en/docs/general/relution-apps/teacher/) |
| Native Prüfungs-App | Automatic Assessment Configuration setzt eine native App und ein Apple-Entitlement voraus. Aufwand und Verfügbarkeit gesondert bewerten, falls der Webpilot die Anforderungen nicht erreicht. [Apple AAC](https://developer.apple.com/documentation/AutomaticAssessmentConfiguration) · [Apple Entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.automatic-assessment-configuration) |

Startkandidat für den Geräteversuch ist betreutes iPad mit Safari, schulischem MDM-App-Lock, eng begrenzter Web-Erreichbarkeit und Präsenzaufsicht. Webclip und Classroom werden als separate Varianten geprüft. Fokusverlust oder Tabwechsel allein ist kein belastbarer Betrugshinweis und fließt nicht in Bewertungen ein.

## Versuch mit realen Geräten

1. Zwei Testgeräte pro verfügbarem MDM mit ältester unterstützter und aktueller iPadOS-Version erfassen. Enrollment, Betreuung, Shared-iPad-Modus, MDM-Produkt und Version notieren. Nur synthetische Konten.
2. App Lock mit eigener HTTPS-Testdomain und Filter ausrollen. Erwartet sind erreichbare Login- und Prüfungsrouten, blockierte fremde Domains und reproduzierbar erreichbare Bedienhilfen. Redirects, systemseitige Ansichten, Mehrfenster, externe Tastatur und externe Links prüfen.
3. Hoch-/Querformat, VoiceOver und vergrößerte Anzeige prüfen. Eingaben dürfen dabei nicht verloren gehen. Varianten getrennt protokollieren.
4. WLAN-Unterbrechung, Browser-Neustart und Neustart des iPads simulieren. Letzter bestätigter Stand, Restzeit und Abgabe müssen korrekt bleiben. Abgelaufene Versuche dürfen nicht still verlängert werden.
5. Ohne Vertrauen in den Browser prüfen, ob Lösungen im Bundle, in Antworten oder in lokalen Speichern erscheinen. Gerät mit einem zweiten Synthesekonto verwenden und nach fremden Daten suchen.
6. Übungsprüfung beenden, MDM-Lock mit Lehrkraft und IT entfernen und Ausfall des MDM-Kanals simulieren. Eine dokumentierte Freigabemöglichkeit und ein Ersatzverfahren sind Abnahmebedingungen.

Dokumentationsrecherche abgeschlossen. Geräteversuche mit Jamf, Relution und Classroom, native Machbarkeit und Unterrichtsfreigabe stehen aus.
