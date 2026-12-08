# Entwicklungsumgebung und Betrieb

Im Cloud-Arbeitsbereich stehen ein Git-Checkout auf x86-64, Node 24.22.3, npm 11.19.1 und eine erreichbare Docker-Engine mit Compose v2.40.3 bereit. Die Momentaufnahme zeigte rund 7,5 GiB freien Workspace-Speicher und 9,7 GiB RAM im System. Daraus folgt keine garantierte Containerquote. Apple Silicon und Codespaces wurden in Phase 0 nicht praktisch geprüft.

## Entwicklung ab Phase 1

Node-Version im Repository pinnen, npm-Workspaces mit Lockfile verwenden und npm ci im Setup vorsehen. Web und API bei rascher Entwicklung auf dem Host starten, PostgreSQL über Compose. Containerimages müssen auf amd64 und arm64 verfügbar sein. Keine Betriebsdaten im Checkout. Migrationen und synthetische Seeds sind wiederholbar. Einen schlanken Devcontainer mit Stable-Node und Zugriff auf die Datenbank zuerst in Codespaces erproben. Im Codex Cloud kann das native Setup dieselben npm-Einstiege verwenden. Compose im Codespace erst nach Prüfung der Docker-Unterstützung des Containers einführen. [GitHub Codespaces](https://docs.github.com/en/codespaces/setting-up-your-project-for-codespaces/introduction-to-dev-containers)

Planungsbudget für Entwicklung mit Datenbank und gezieltem Browsertest sind 2 vCPU, 4 GB RAM als Einstieg und 5–8 GB freier Speicher. Für parallele Browserjobs 4 vCPU und 8 GB prüfen. Browser nur in den benötigten CI-Jobs installieren, Caches nach Lockfile trennen und Testartefakte kurz aufbewahren. Einen nachgewiesenen, ungenutzten Buildcache gezielt reinigen. Persistente Volumes und Backups beim Bereinigen ausdrücklich auslassen.

## Geplanter Serverbetrieb

Ein EU- oder deutscher Server mit Docker, persistentem Datenträger, Domain und TLS-Reverse-Proxy ist der Startkandidat. App- und Proxy-Container verwenden unveränderliche Images. PostgreSQL lauscht im privaten Compose-Netz. Secrets kommen aus dem Betriebsumfeld. Migrationen laufen als separater kontrollierter Release-Schritt, nach Snapshot und mit kompatiblem Schema. Healthchecks und redigierte Logs ermöglichen Betrieb ohne externe Analyse. Dokumentierter Restore auf isoliertem System prüft Datenintegrität, Wiederanlauf und Löschvorgaben. Der Pilot startet als Schätzbudget bei 2–4 vCPU, 4–8 GB RAM und 30–60 GB SSD plus separater Backupkapazität. Lasttest für parallele Prüfungsstarts und Autosave legt reale Grenzen fest. RPO/RTO werden mit der Schule vereinbart.

All-inkl-Standardwebhosting ist für das geplante Node-/PostgreSQL-/Compose-Setup derzeit kein belegter Kandidat. Die FAQ nennt PostgreSQL als nicht nutzbar und das Managed-Server-Angebot bietet keinen Root-Zugang. Bestehenden Tarif und schriftlich zugesicherte Node-/Container-Möglichkeiten gegebenenfalls prüfen. Statische Dateien allein erfüllen die Backend-, Prüfungs- und Same-Origin-Anforderungen nicht. Kein Dienst wurde gebucht oder veröffentlicht. [All-inkl FAQ](https://all-inkl.com/index.php?open=faq&sek=wichtig) · [Managed Server](https://all-inkl.com/server/tarife)
