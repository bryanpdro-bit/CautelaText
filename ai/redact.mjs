// CautelaText — local, heuristic text redaction. No network or storage.
export const LIMITS = Object.freeze({ input: 250_000, terms: 20, termLength: 200, matches: 20_000 });
export const CATEGORIES = Object.freeze(["secret", "auth", "privateKey", "credential", "email", "ip", "custom"]);
const PLACEHOLDER = /\[REDACTED:[A-Z_]+\]/g;
const LABELS = Object.freeze({secret:"SECRET", auth:"AUTH", privateKey:"PRIVATE_KEY", credential:"CREDENTIAL", email:"EMAIL", ip:"IP", custom:"CUSTOM"});
// All formats are heuristics, not token validators. No real credentials in tests.
const RULES = [
  {cat:"privateKey", re:/-----BEGIN (?:[A-Z0-9][A-Z0-9 ]{0,50} )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9][A-Z0-9 ]{0,50} )?PRIVATE KEY-----|$)/gd},
  {cat:"auth", re:/\b(?:Bearer|Basic)[ \t]+(?<value>[A-Za-z0-9._~+\/-]+=*)/gdi},
  {cat:"auth", re:/^[ \t]*(?:Cookie|Set-Cookie)\s*:[ \t]*(?<value>[^\r\n]+)/gdmi},
  {cat:"credential", re:/\b[a-z][a-z0-9+.-]{1,30}:\/\/(?<value>[^\s/@?#]+:[^\s/@?#]+)@/gdi},
  {cat:"secret", re:/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[A-Za-z0-9_-]{35})(?![A-Za-z0-9_-])/gd},
  {cat:"auth", re:/\beyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}(?![A-Za-z0-9_-])/gd},
  {cat:"email", re:/\b[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}\.){1,10}[A-Za-z]{2,63}\b/gd},
  {cat:"ip", re:/\b(?:\d{1,3}\.){3}\d{1,3}\b/gd, validate:s=>s.split(".").every(p=>Number(p)<=255)},
];

// Recognize common environment, JSON, YAML, query string and config assignments.
// Quoted values preserve quote delimiters and escaped characters; unquoted values
// extend conservatively to the end of the line. The rule does not parse languages.
const KEY = "(?:[a-z0-9]+[_-])*(?:api[_-]?key|access[_-]?key(?:[_-]?id)?|secret(?:[_-]?key)?|client[_-]?secret|password|passwd|pwd|(?:access|refresh|auth|session|id|csrf|private)[_-]?token|token|session[_-]?id|authorization|credential(?:s)?|contrase(?:ñ|n)a|clave[_-]?api|database[_-]?url|db[_-]?url|connection[_-]?string|cookie)";
const KEY_PREFIX = "(?:^|[^\\p{L}\\p{N}_-])(?:\"|')?" + KEY + "(?:\"|')?[ \\t]*[:=][ \\t]*";
const ASSIGN = [
  new RegExp(KEY_PREFIX + '"(?<value>(?:\\\\[^\\r\\n]|[^"\\\\\\r\\n])*)"', "gdiu"),
  new RegExp(KEY_PREFIX + "'(?<value>(?:\\\\[^\\r\\n]|[^'\\\\\\r\\n])*)'", "gdiu"),
  new RegExp(KEY_PREFIX + `(?<value>[^"'\\s][^\\r\\n]*)`, "gdiu"),
  new RegExp(KEY_PREFIX + '"(?<value>(?:\\\\[^\\r\\n]|[^"\\\\\\r\\n])*)(?=\\r?\\n|$)', "gdiu"),
  new RegExp(KEY_PREFIX + "'(?<value>(?:\\\\[^\\r\\n]|[^'\\\\\\r\\n])*)(?=\\r?\\n|$)", "gdiu"),
];

export class RedactionError extends Error {
  constructor(code) { super(code); this.name = "RedactionError"; this.code = code; }
}

export function parseTerms(text) {
  if (typeof text !== "string") throw new RedactionError("terms");
  const terms = [...new Set(text.split(/\r?\n/).filter(t => t.trim().length))];
  if (terms.length > LIMITS.terms || terms.some(t => t.length > LIMITS.termLength)) throw new RedactionError("terms");
  return terms;
}

export function redact(text, options = {}) {
  if (typeof text !== "string" || text.length > LIMITS.input) throw new RedactionError("size");
  const enabled = new Set(CATEGORIES.filter(cat => options[cat] !== false));
  // Optional IPv4 redaction defaults off; it can hide diagnostic context.
  if (options.ip !== true) enabled.delete("ip");
  const terms = parseTerms(options.customTerms ?? "");
  const matches = [];
  const add = (start, end, cat) => {
    if (end <= start) return;
    if (matches.length >= LIMITS.matches) throw new RedactionError("matches");
    matches.push({start, end, cat});
  };

  for (const {cat, re, validate} of RULES) {
    if (!enabled.has(cat)) continue;
    for (const m of text.matchAll(re)) {
      const [start, end] = m.indices.groups?.value ?? m.indices[0];
      if (!validate || validate(text.slice(start, end))) add(start, end, cat);
    }
  }
  if (enabled.has("credential")) {
    for (const re of ASSIGN) {
      for (const m of text.matchAll(re)) {
        const [start, rawEnd] = m.indices.groups.value;
        let end = rawEnd;
        // Do not remove layout whitespace outside the value.
        if (re === ASSIGN[2]) while (end > start && /[ \t]/.test(text[end - 1])) end--;
        add(start, end, "credential");
      }
    }
  }
  if (enabled.has("custom")) {
    for (const term of terms) {
      let at = 0;
      while ((at = text.indexOf(term, at)) !== -1) {
        add(at, at + term.length, "custom");
        at++; // Include overlaps.
      }
    }
  }

  // Ignore matches fully inside our already-redacted markers. Only exact marker
  // text is exempt; a larger match that contains a marker is still redacted.
  const existing = Array.from(text.matchAll(PLACEHOLDER), m => ({start:m.index, end:m.index + m[0].length}));
  matches.sort((a,b) => a.start-b.start || b.end-a.end || CATEGORIES.indexOf(a.cat)-CATEGORIES.indexOf(b.cat));
  const merged = [];
  let p = 0;
  for (const m of matches) {
    while (p < existing.length && existing[p].end <= m.start) p++;
    if (p < existing.length && existing[p].start <= m.start && existing[p].end >= m.end) continue;
    const last = merged.at(-1);
    if (last && m.start < last.end) {
      last.end = Math.max(last.end, m.end);
      // Prefer explicit custom/structured types, with deterministic priority.
      const priority = ["privateKey","custom","credential","auth","secret","email","ip"];
      if (priority.indexOf(m.cat) < priority.indexOf(last.cat)) last.cat = m.cat;
    } else merged.push({...m});
  }

  const counts = Object.fromEntries(CATEGORIES.map(cat => [cat,0]));
  const pieces = [];
  let cursor = 0;
  for (const range of merged) {
    counts[range.cat]++;
    pieces.push(text.slice(cursor, range.start), "[REDACTED:" + LABELS[range.cat] + "]");
    cursor = range.end;
  }
  pieces.push(text.slice(cursor));
  // Never return raw match strings, offsets, or a mapping to original values.
  return {text:pieces.join(""), total:merged.length, counts};
}

