import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const root = new URL("../",import.meta.url);
const read = name => readFile(new URL(name,root),"utf8");
const css = await read("src/styles.css");
const core = (await read("src/core.mjs")).replace(/^export /gm,"");
const app = (await read("src/app.mjs")).replace(/^import .*?;\n/,"");
const js = '"use strict";\n(()=>{\n' + core + "\n" + app + "\n})();\n";
if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error("Unexpected closing tag in inline asset");
const hash = value => "'sha256-" + createHash("sha256").update(value,"utf8").digest("base64") + "'";
const csp = ["default-src 'none'","script-src "+hash(js),"style-src "+hash(css),"connect-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'","img-src data:"].join("; ");
const template = await read("src/template.html");
const html = template.replace("__CSP__",()=>csp).replace("__CSS__",()=>css).replace("__JS__",()=>js);
if (process.argv.includes("--check")) {
  if (html !== await read("index.html")) throw new Error("index.html is stale; run npm run build");
  console.log("Reproducible single-file build verified.");
} else {
  await writeFile(new URL("index.html",root),html);
  console.log("Built index.html (standalone offline app).");
}
