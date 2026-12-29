# CautelaText

**Share the text. Not your secrets.**

CautelaText is a small, open-source, local-first text redaction tool for developers, support teams, journalists, students and anyone who needs to share a log or message. It flags and masks common credential and personal-data patterns before text is pasted into a forum, issue, AI chat or email.

[**Open the web app**](https://bryanpdro-bit.github.io/CautelaText/) · [Español](README.es.md) · [Security model](SECURITY.md) · [Report an issue](https://github.com/bryanpdro-bit/CautelaText/issues)

> **Early release, not an audited security product.** Pattern matching is imperfect: no matches does not mean safe. Review the entire result before sharing. Never use unknown hosted copies to handle high-value secrets.

## CautelaText AI (optional, v0.1.0)

[Open CautelaText AI](https://bryanpdro-bit.github.io/CautelaText/ai/) · [Source and extension installation](ai/README.md). The companion provides local tokenization of emails, labelled DNI/phones and custom terms, with optional in-memory restoration. The original irreversible tool is unchanged. No AI service integration or browser host permissions.

## What it does

- Masks likely API keys, selected provider-token formats, bearer/basic authentication values, JWT-like strings, PEM private keys, connection credentials, common configuration assignments, cookies and email addresses.
- Offers optional IPv4 masking and up to 20 user-provided exact, case-sensitive terms (e.g. internal hostnames or names).
- Combines overlapping detections without returning the original values or a recovery mapping.
- Lets you load a local text file or paste text, preview the output, then explicitly acknowledge review before using copy or download controls.
- Provides Spanish and English UI, responsive layout, a fictional example, and light/dark system themes.

Example using deliberately fictitious credentials:

```text
API_KEY=fictional-demo-not-a-real-key
Contact: demo@example.invalid
Status: HTTP 401
```

Result:

```text
API_KEY=[REDACTED:CREDENTIAL]
Contact: [REDACTED:EMAIL]
Status: HTTP 401
```

## Use offline

Download [index.html](https://github.com/bryanpdro-bit/CautelaText/blob/main/index.html) using the GitHub raw download control and open it in a modern browser. Or clone the repository and open the local `index.html`. The exact same self-contained artifact is served on GitHub Pages. No build, server, install, account or runtime dependency is needed. The offline file is the recommended option for sensitive work.

The application does not send text to a server, use analytics, read the clipboard automatically, persist text in web storage, or load external scripts, fonts or assets. The user controls opening local files, copying output, downloading output and leaving for GitHub. GitHub can receive normal page-request metadata when serving the hosted app, but application text is not sent to it. Clearing the application is not secure memory erasure; the browser, clipboard, downloads, extensions and OS are outside its control.

## Detection limits

The rules are heuristics, not full parsers or credential validators. Unquoted key assignments are intentionally masked to the end of their line to reduce partial leaks; unrelated context may be removed. Overlapping category matches merge into one redaction and receive a single label. Counts are counts of redacted spans, not verified secrets. Disabling one category does not prevent another overlapping rule from masking it. Email / IPv4 patterns are approximate; arbitrary passwords, names, IPv6, encoded/escaped credentials, payment information, nonstandard token formats and structured multi-line config are not reliably detected. Custom terms are literal, case-sensitive, and are not regular expressions. Do not treat redaction as anonymization, encryption, DLP or credential rotation.

Limits: 250,000 UTF-16 code units, files up to 1 MB, 20 distinct custom terms up to 200 code units each, and 20,000 candidate matches. Excessive input/matches fail closed without a generated result. A zero-match result still requires deliberate review before exporting via the built-in controls. Copying manually is always possible; use caution.

For known leaked credentials, revoke/rotate them rather than attempting to hide them retroactively. For background on why credentials and PII should be excluded from logs, see the [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html). This project is independent and not endorsed by OWASP or any provider.

## Development

Requires Node.js 22+ for the reproducible build and tests, not for using the app.

```bash
npm run build   # generate standalone index.html
npm run check   # verify exact reproducibility
npm test        # zero-dependency unit tests
```

Optional browser integration test (development only):

```bash
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
npm run test:browser
```

The browser test uses a loopback server and synthetic inputs; it also opens the same app via `file://`, exercises clipboard and download behavior, language toggling, malicious HTML as plain text, mobile layout and checks that no external network requests occur. On Linux you may need Playwright's OS dependencies.

Source structure:
- `src/core.mjs`: pure detection and union-based masking
- `src/app.mjs`: browser controls, translations and file operations
- `src/template.html`, `src/styles.css`: accessible interface
- `scripts/build.mjs`: deterministic single-file artifact with hash-based CSP
- `tests/`: synthetic unit and browser tests
- `index.html`: generated, deployable, self-contained app

## Contribute

Bug reports with **fictitious, non-sensitive** test cases, language improvements, rule coverage and accessibility feedback are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md) before posting. The project does not need access to your accounts, tokens or files to accept a contribution.

MIT licensed. See [LICENSE](LICENSE).
