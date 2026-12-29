# CautelaText AI — v0.1.0

An optional local-first companion to CautelaText for preparing prompts before pasting into AI tools. The original irreversible tool is unchanged.

## Use

- Web: open [CautelaText AI](https://bryanpdro-bit.github.io/CautelaText/ai/) when Pages has deployed.
- Offline: clone/download this repository and use the included Chromium extension, or run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open `http://127.0.0.1:8000/ai/`.
- Extension (Chrome/Edge/Chromium development mode): visit the browser's extensions page, enable developer mode, load the unpacked **ai/** directory, click the extension, then click **Abrir herramienta local**. This is not a store-listed or signed extension; inspect source before local installation.

Paste text, add exact custom terms if needed, choose whether to preserve a temporary recovery map, and anonymize. Review before manually copying. For optional restoration, paste the AI response in the same open tab and restore matching identifiers. No connection to your AI account is requested. The extension makes no host permission requests and does not monitor other tabs, capture clipboard contents or inject into AI sites.

## Scope

Uses CautelaText's credential heuristics (permanent masking) and adds tokenization for emails, labelled eight-digit DNI, labelled phones and exact custom terms. Repeated values get the same placeholder. No recovery map is returned unless you explicitly enable the session mode; recognized credentials never enter that map. Reloading, leaving the page or clicking **Borrar sesión** clears it from application state, not necessarily browser/OS memory. Restored output is private and must not be shared blindly.

This is a heuristic tool, not a guarantee of anonymity or data-loss prevention. Unlabelled data, names not supplied manually, encoded secrets, context, and many credential formats may remain. Treat optional restoration as risky and avoid using high-value secrets. Anyone who can access the original text, browser memory, a compromised device, or an extension with broad access may still see it.

## Tests

```bash
node --test ai/test.mjs
```

Five unit tests cover consistent replacements, irreversible credential handling, session separation, no-map mode, overlapping custom terms, and limits. Original MIT-licensed CautelaText core is copied into redact.mjs to keep the extension self-contained; synchronize improvements carefully. MIT license.

## Español

Permite sustituir datos personales antes de usar una IA. La restauración es opcional y ocurre solamente en la misma pestaña. No se conecta automáticamente a ChatGPT, Claude o Gemini; copia y pega manualmente. Nunca publiques el resultado sin revisarlo.
