import {redact, LIMITS, CATEGORIES, RedactionError} from "./core.mjs";

const UI = {
  es: {
    skip:"Saltar a la herramienta",source:"Código fuente ↗",local:"Procesamiento local · Sin cuentas",
    hero:"Comparte el texto.\nNo tus secretos.",intro:"Oculta posibles credenciales y datos personales antes de pegarlos en un chat, foro o informe de errores.",
    workspace:"Limpiar texto",workspaceHint:"Las reglas se ejecutan únicamente en este dispositivo.",sample:"Probar ejemplo",clear:"Vaciar todo",
    original:"Texto original",redacted:"Texto redactado",inputHint:"Pega aquí un registro, correo o fragmento de código...",outputHint:"El resultado aparecerá aquí. Revisa antes de compartirlo.",
    file:"Abrir archivo de texto",limit:"Máx. 250 000 caracteres",waiting:"Sin analizar",done:"Analizado",irreversible:"Sin mapa de recuperación",
    rules:"Qué ocultar",secret:"Claves y tokens conocidos",auth:"Autenticación y sesiones",privateKey:"Llaves privadas PEM",credential:"Credenciales y configuración",email:"Correos electrónicos",ip:"Direcciones IPv4",custom:"Términos propios",
    customTitle:"Términos propios (opcional)",customHint:"Un término exacto por línea (máx. 20)",customNote:"Coincidencia literal y sensible a mayúsculas. Útil para nombres, dominios internos o identificadores.",
    analyze:"Analizar y ocultar →",ready:"Añade texto para empezar.",changed:"Texto o reglas modificados. Vuelve a analizar.",empty:"Añade texto antes de analizar.",size:"El texto excede el límite de 250 000 caracteres.",terms:"Usa hasta 20 términos propios de hasta 200 caracteres cada uno.",matches:"Demasiadas coincidencias. Divide el texto en fragmentos más pequeños.",unexpected:"No se pudo analizar. No se generó ningún resultado.",fileError:"No se pudo abrir el archivo de texto.",fileLarge:"El archivo supera 1 MB o el límite de caracteres.",fileLoaded:"Archivo leído en memoria. Puedes analizarlo.",clearDone:"Los campos y resultados se han vaciado.",sampleLoaded:"Ejemplo ficticio cargado. Analízalo para ver cómo funciona.",
    summary:"Resumen de detección",countsNote:"Coincidencias fusionadas; no se muestran los valores originales.",masked:"elementos ocultados",warn:"La detección es heurística: un resultado sin coincidencias no garantiza que el texto sea seguro. Revisa el resultado, incluidos datos que no reconoce esta herramienta.",
    reviewed:"He revisado el resultado y entiendo que podrían quedar datos sensibles.",copy:"Copiar resultado",download:"Descargar .txt",copied:"Resultado copiado al portapapeles.",copyFallback:"Resultado seleccionado. Usa Ctrl+C o ⌘C para copiarlo.",downloaded:"Descarga del resultado iniciada.",found:"Análisis completado. Revisa el resultado.",none:"No se detectaron coincidencias. Revisa cuidadosamente el texto.",
    privacyTitle:"Privacidad por diseño",privacyText:"Sin envíos, almacenamiento persistente, telemetría ni dependencias externas. El texto permanece en la página hasta que lo borres o cierres.",
    offlineTitle:"Funciona sin internet",offlineText:"Descarga esta aplicación HTML y ábrela en un navegador moderno, incluso sin conexión.",offlineLink:"Descargar aplicación HTML ↓",
    limitsTitle:"Una ayuda, no una garantía",limitsText:"No valida tokens, no reconoce todos los formatos y no protege de extensiones o dispositivos comprometidos. Si una clave ya se filtró, revócala.",
    footer:"Proyecto independiente de código abierto.",feedback:"Enviar comentarios ↗",workspaceAria:"Redacción de texto",languageAria:"Idioma y código fuente",countsAria:"Recuento de coincidencias"
  },
  en: {
    skip:"Skip to tool",source:"Source code ↗",local:"Local processing · No accounts",
    hero:"Share the text.\nNot your secrets.",intro:"Mask potential credentials and personal information before pasting into a chat, forum or bug report.",
    workspace:"Clean text",workspaceHint:"Detection rules run only on this device.",sample:"Try example",clear:"Clear everything",
    original:"Original text",redacted:"Redacted text",inputHint:"Paste a log, email or code snippet here...",outputHint:"The result appears here. Review it before sharing.",
    file:"Open text file",limit:"Max. 250,000 characters",waiting:"Not analyzed",done:"Analyzed",irreversible:"No recovery map",
    rules:"What to redact",secret:"Known keys and tokens",auth:"Authentication and sessions",privateKey:"PEM private keys",credential:"Credentials and configuration",email:"Email addresses",ip:"IPv4 addresses",custom:"Custom terms",
    customTitle:"Custom terms (optional)",customHint:"One exact term per line (max. 20)",customNote:"Literal, case-sensitive matching. Useful for names, internal domains or identifiers.",
    analyze:"Analyze & redact →",ready:"Add text to get started.",changed:"Text or rules have changed. Analyze again.",empty:"Add text before analyzing.",size:"Text exceeds the 250,000-character limit.",terms:"Use up to 20 custom terms of no more than 200 characters each.",matches:"Too many matches. Split the text into smaller pieces.",unexpected:"Analysis failed. No result was generated.",fileError:"Could not open the text file.",fileLarge:"File exceeds 1 MB or the character limit.",fileLoaded:"File read into memory. Ready to analyze.",clearDone:"All fields and results have been cleared.",sampleLoaded:"Fictional example loaded. Analyze it to see how the tool works.",
    summary:"Detection summary",countsNote:"Overlapping matches are merged; original match values are not shown.",masked:"items masked",warn:"Detection is heuristic: no matches does not mean the text is safe. Review your result, including information this tool does not recognize.",
    reviewed:"I reviewed the result and understand that sensitive data may remain.",copy:"Copy result",download:"Download .txt",copied:"Result copied to your clipboard.",copyFallback:"Result selected. Use Ctrl+C or ⌘C to copy.",downloaded:"Result download started.",found:"Analysis complete. Review your result.",none:"No matches detected. Review the text carefully.",
    privacyTitle:"Privacy by design",privacyText:"No uploads, persistent storage, telemetry or external dependencies. Text stays in the page until you clear or close it.",
    offlineTitle:"Works offline",offlineText:"Download this HTML application and open it in a modern browser, even without internet access.",offlineLink:"Download HTML app ↓",
    limitsTitle:"An aid, not a guarantee",limitsText:"It does not validate tokens, recognize every format or protect against compromised extensions or devices. Revoke any credentials already exposed.",
    footer:"Independent open-source project.",feedback:"Send feedback ↗",workspaceAria:"Text redaction",languageAria:"Language and source code",countsAria:"Detection counts"
  }
};
const $ = id => document.getElementById(id);
const input = $("input"), output = $("output"), custom = $("custom");
const checkboxes = [...document.querySelectorAll("[data-rule]")];
let language = navigator.language?.toLowerCase().startsWith("es") ? "es" : "en";
let statusKey = "ready", statusError = false, result = null, epoch = 0;
const tr = key => UI[language][key] ?? key;

function setStatus(key, error = false) {
  statusKey = key; statusError = error;
  $("status").textContent = tr(key);
  $("status").classList.toggle("error", error);
}
function counters() {
  $("char-count").textContent = input.value.length.toLocaleString(language) + " / " + LIMITS.input.toLocaleString(language);
  $("output-count").textContent = output.value.length.toLocaleString(language);
}
function exportState() {
  const enabled = Boolean(result && $("reviewed").checked);
  $("copy").disabled = !enabled; $("download").disabled = !enabled;
}
function renderCounts() {
  $("breakdown").replaceChildren();
  if (!result) return;
  $("total").textContent = result.total.toLocaleString(language);
  for (const cat of CATEGORIES) {
    if (!result.counts[cat]) continue;
    const li = document.createElement("li"), number = document.createElement("strong");
    number.textContent = String(result.counts[cat]); li.append(number, document.createTextNode(tr(cat)));
    $("breakdown").append(li);
  }
}
function translate() {
  document.documentElement.lang = language;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = tr(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-placeholder]")) el.placeholder = tr(el.dataset.placeholder);
  document.querySelector("nav").setAttribute("aria-label",tr("languageAria"));
  $("workspace").setAttribute("aria-label",tr("workspaceAria")); $("breakdown").setAttribute("aria-label",tr("countsAria"));
  $("es").setAttribute("aria-pressed", String(language === "es"));
  $("en").setAttribute("aria-pressed", String(language === "en"));
  document.title = "CautelaText — " + (language === "es" ? "Redacción local de texto" : "Local text redaction");
  $("result-state").textContent = tr(result ? "done" : "waiting");
  setStatus(statusKey,statusError); renderCounts(); counters(); exportState();
}
function invalidate(key = "changed") {
  epoch++;
  result = null; output.value = ""; $("results").hidden = true; $("reviewed").checked = false;
  $("result-state").textContent = tr("waiting"); $("total").textContent = "0"; $("breakdown").replaceChildren();
  counters(); exportState(); setStatus(key);
}
function clearAll() {
  input.value = ""; custom.value = ""; $("file").value = "";
  checkboxes.forEach(el => el.checked = el.dataset.rule !== "ip");
  invalidate("clearDone");
}
function analyze() {
  invalidate("ready");
  if (!input.value.trim()) return setStatus("empty",true);
  const opts = Object.fromEntries(checkboxes.map(el=>[el.dataset.rule,el.checked]));
  opts.customTerms = custom.value;
  try {
    result = redact(input.value,opts);
    output.value = result.text;
    $("result-state").textContent = tr("done"); $("results").hidden = false;
    renderCounts(); counters(); setStatus(result.total ? "found" : "none");
  } catch (error) {
    setStatus(error instanceof RedactionError ? error.code : "unexpected", true);
  }
  exportState();
}

input.addEventListener("input",()=>invalidate());
custom.addEventListener("input",()=>invalidate());
checkboxes.forEach(el=>el.addEventListener("change",()=>invalidate()));
$("analyze").addEventListener("click",analyze);
$("reviewed").addEventListener("change",exportState);
$("clear").addEventListener("click",()=>{clearAll();input.focus();});
$("sample").addEventListener("click",()=>{
  clearAll();
  input.value = [
    "[demo] Request failed with HTTP 401",
    "API_KEY=fictional-demo-not-a-real-key",
    "DB_PASSWORD=\"sample password, only for a demo\"",
    "Authorization: Bearer fictional-demo-session",
    "Contact: demo@example.invalid",
    "Debug server: 192.0.2.10",
    "Internal project: DEMO-PROJECT",
    "Status: authentication unsuccessful; retry after checking configuration."
  ].join("\n");
  custom.value = "DEMO-PROJECT"; invalidate("sampleLoaded"); input.focus();
});
$("open-file").addEventListener("click",()=>$("file").click());
$("file").addEventListener("change", async()=>{
  const file = $("file").files?.[0]; $("file").value = "";
  if (!file) return;
  invalidate("ready");
  const ticket = epoch;
  if (file.size > 1_000_000) return setStatus("fileLarge",true);
  try {
    const text = await file.text();
    if (ticket !== epoch) return;
    if (text.length > LIMITS.input) return setStatus("fileLarge",true);
    // Fail closed for common binary input; do not display binary content.
    if (text.includes("\u0000")) return setStatus("fileError",true);
    input.value = text; invalidate("fileLoaded");
  } catch { if (ticket === epoch) setStatus("fileError",true); }
});
$("copy").addEventListener("click", async()=>{
  if (!result || !$("reviewed").checked) return;
  const ticket = epoch;
  try {
    await navigator.clipboard.writeText(result.text);
    if (ticket === epoch) setStatus("copied");
  } catch {
    if (ticket !== epoch) return;
    output.focus(); output.select(); setStatus("copyFallback");
  }
});
$("download").addEventListener("click",()=>{
  if (!result || !$("reviewed").checked) return;
  const url = URL.createObjectURL(new Blob([result.text],{type:"text/plain;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url; link.download = "cautelatext-redacted.txt";
  document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000); setStatus("downloaded");
});
for (const lang of ["es","en"]) $(lang).addEventListener("click",()=>{language=lang;translate();});
if (location.protocol === "file:") $("offline").hidden = true;
window.addEventListener("pagehide",clearAll);
window.addEventListener("pageshow",event=>{if(event.persisted)clearAll();});
translate();
