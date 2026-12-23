# Security and privacy model

## Reporting a problem
Please never post real secrets, sensitive logs, personal information or private files in a public issue. Use a minimal synthetic reproduction. If the repository has GitHub private vulnerability reporting enabled, use Security → Report a vulnerability. Otherwise open a public issue describing only the issue class and a safe reproduction, requesting a private channel if needed. Do not include exploitable live data.

## Threat model
CautelaText mitigates accidental disclosure from text sharing by heuristically redacting selected formats. It does not attempt to stop deliberate exfiltration, detect all secrets, validate credentials, or provide auditable anonymization. Current v0.1.x is an early release with no external security audit.

- The input, custom terms and result are held in JavaScript/DOM memory. There is no backend, storage API, tracking, telemetry, network request to analyze a file, or clipboard read in the application. The browser may have its own history, autofill, extensions, memory or OS services.
- All text is handled as text, not rendered HTML. User-selected file contents are read locally. Built-in exports are plain text, enabled only after user review; manual copying is outside that flow.
- The generated HTML ships with a hash-based Content Security Policy: default deny, no connections, no external code and no forms. CSP is defense in depth, not a guarantee against a compromised host, browser or OS; the meta policy cannot enforce every HTTP-header directive. Run the downloaded single-file app offline when handling sensitive input.
- The application retains no recovery map and clears visible fields when asked or on page navigation. This is not cryptographic deletion or memory sanitization. Clipboard contents and downloaded files are not erased by clearing the app.
- Regular expressions cannot recognize all credential variants, encoded values, arbitrary personal information, multiline configuration structures, or context-dependent secrets. A count of zero is not a security verdict. Built-in provider patterns are approximate and may become outdated; no provider validation takes place.
- Size/match constraints prevent unbounded processing; they are not a formal proof against all worst-case performance.
- Treat the public hosted copy like any web application: verify its source and provenance, and do not paste high-value secrets into an untrusted site.

If an actual credential has been exposed, revoke and rotate it through the relevant provider, assess access and logs, and follow your organization's incident response procedures.

## Release integrity
`npm run check` compares the committed single-file HTML with a fresh deterministic build, including CSP hashes. `npm test` runs synthetic, local detection tests. CI also performs browser integration checks. These tests are not a certification.
