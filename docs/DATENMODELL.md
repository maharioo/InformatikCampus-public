# Logisches Datenmodell

PostgreSQL mit generierten internen UUIDs. Zeitangaben als UTC-Zeitpunkte, Schuljahr explizit pro Klasse. Exportkennung und technischer Primärschlüssel sind getrennt. Es gibt keine Namenszuordnung für Schüler.

| Entität | Schlüssel, Beziehungen und Daten |
| --- | --- |
| School, SchoolYear | Mandant, Anzeigeeinstellungen, Datenfristen und Schuljahresgrenzen |
| StaffAccount, StaffMembership, StaffMfa | Anmeldekonto, Schulrolle, Authentifikator-Referenz und gehashte Wiederherstellungscodes |
| Class, ClassTeacher | Schuljahr und Klasse, Lehrkraft-Zuordnung, zufälliger rotierbarer Klassencode |
| Student, Enrollment | Stabile, zufällige Kennung je Schule, PIN-Hash, Kontostatus und zeitgebundene Klassenzugehörigkeit |
| Session | Hash des Tokens, Subjekt, Schule, Ablauf und Widerruf, optional MFA-Zeitpunkt |
| Curriculum, Competency, CurriculumTopic | Offizieller Katalog, Quellenstand, stabile Kompetenz- und Inhalts-IDs |
| Unit, UnitVersion, TaskVersion, LocaleVariant | Entwurfs- und unveränderliche Veröffentlichungsfassungen, Niveau, Sprache, Phasen und Inhaltsreferenzen |
| Assignment, AssignmentOverride, Prerequisite | Klassen- oder Einzelzuweisung, Fassungs-ID, Pflicht, Reihenfolge, Frist und Niveaupolitik |
| LearningAttempt, AnswerRevision, SyncOperation | Lernversuche, versionierte Antworten und eindeutige Synchronisierungsoperationen |
| CompetencyEvidence, Progress, XpEvent | Belegte Kompetenzen, abgeleiteter Fortschritt und deduplizierte XP |
| Exam, ExamVersion, ExamParticipant, ExamAttempt, ExamItemSnapshot | Freigabestand, Teilnehmer, Zeitlimit, Verlängerung, Seed, Aufgabenreihenfolge und fixierte Referenzen |
| ScoreRevision, GradeScaleVersion, Release | Auto- und manuelle Bewertung, Notenschlüssel, getrennte Freigabe und Korrekturhistorie |
| AuditEvent, RetentionPolicy, DeletionJob | Begrenztes Audit, datenartspezifische Fristen und nachvollziehbarer Löschlauf |

Mandantengebundene Fremdschlüssel referenzieren (school_id, id). Klassenbezogene Operationen prüfen aktive Zugehörigkeit. Schülerkennung ist pro Schule eindeutig, Klassencode im aktiven Login-Kontext eindeutig. PIN und Passwort werden als parametrisierte Argon2id-Hashes mit individuellem Salt gespeichert. Kennung, Klassen-ID und Rollen werden serverseitig aufgelöst. Gleichzeitige Mitgliedschaften erfordern explizite Klassenwahl im serverseitig erlaubten Kontext.

Public und private Felder besitzen getrennte DTOs und Serialisierungen. Veröffentlichte Versionen sind fachlich unveränderlich. Der Prüfungsstart fixiert Versionen, Parameter, Reihenfolge und Notenschlüssel. Ergebnisse und Geschäftsvorgänge nutzen Transaktionen und eindeutige Constraints. Nur eine finale Abgabe je Versuch ist zulässig. Bewertungen und Freigaben werden versioniert. Datenschutzlöschung hat einen eigenen autorisierten Prozess; Unveränderlichkeit von Fassungen verhindert keine zulässige Löschung personenbezogener Versuche.

## Autorisierung

| Handlung | Schuladministration | Lehrkraft | Redaktion | Schüler |
| --- | --- | --- | --- | --- |
| Schulkonfiguration und Personalrollen | Eigene Schule | — | — | — |
| Klassen und Konten verwalten | Eigene Schule, administrative Stammdaten | Zugewiesene Klassen | — | — |
| Lerninhalte erstellen | Nur mit gesonderter Inhaltsrolle | Eigene Entwürfe und freigegebener Schulbereich | Zugewiesener Redaktionsbereich | — |
| Lerninhalte und Fortschritt ansehen | Betriebsübersicht mit aggregierten Angaben | Zugewiesene Klassen | Veröffentlichte Inhalte ohne Leistungsdaten | Eigene Zuweisungen und Fortschritte |
| Prüfungen planen, bewerten und exportieren | Nur mit zugewiesener Lehrkraftrolle | Zugewiesene Klassen | — | Eigene Antworten und freigegebene Ergebnisse |
| Datenschutzvorgang ausführen | Zweckgebundene Berechtigung und Audit | Autorisierte Auskunft über zugewiesene Klasse | — | Anfrage über schulischen Prozess |

Mehrere Rollen werden getrennt je Schule vergeben. Freigabe zur Redaktion verleiht keinen Zugriff auf Versuche. Systembetrieb erhält einen getrennten dokumentierten Notfallzugriff.
