# Mit Codex und Claude Code arbeiten

Beide Werkzeuge verwenden das GitHub-Repository als gemeinsamen Stand. Chatinhalte bleiben jeweils im verwendeten Werkzeug. Die Übergabe erfolgt deshalb über Commits und den Projektstatus.

## Auf dem Mac mit Claude Code einsteigen

1. Claude Code installieren und bei Anthropic anmelden. Für Pushes den GitHub-Zugang in der lokalen GitHub CLI einrichten, falls noch nicht vorhanden. [Claude Code einrichten](https://code.claude.com/docs/en/setup) · [GitHub CLI anmelden](https://cli.github.com/manual/gh_auth_login)
2. Das Repository einmal klonen. Der Standardbranch main enthält den aktuellen Stand.

```sh
git clone <Repository-URL> InformatikCampus
cd InformatikCampus
claude
```

Bei bestehendem Checkout genügt git pull auf main.

3. Claude beispielsweise beauftragen: „Lies CLAUDE.md und docs/PROJEKTSTATUS.md. Prüfe D1 anhand von docs/DIDAKTIK.md. Gib zu Schülerperspektive, Kompetenzen und Aufgaben konkrete Rückmeldung. Ändere für diese Prüfung keine Dateien.“
4. Für Code- oder Inhaltsänderungen einen eigenen Branch vom aktuellen Ausgangsstand erstellen. Arbeitsstand testen, committen und auf GitHub pushen. Der Projektstatus enthält Branch, Umfang, Prüfungen und offene Punkte. Anschließend Codex den Branch oder die Pull-Request-URL nennen und mit dem aktuellen Stand weiterarbeiten lassen.

## Gleichzeitig arbeiten

Getrennte Branches oder Git-Worktrees verwenden. Eine Person oder ein Werkzeug kann beispielsweise D1 gegenlesen, während das andere D2 auf einem eigenen Branch vorbereitet. Beide lesen dieselbe Lehrplanmatrix und dieselben didaktischen Kriterien. Über einen Pull Request werden Änderungen geprüft und integriert. In beiden Entwicklungsdiensten ausschließlich synthetische Schülerdaten verwenden.
