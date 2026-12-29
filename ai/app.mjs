import { anonymize, restore } from "./core.mjs";
const $=id=>document.getElementById(id);
let mapping=new Map();
function invalidate(){
  mapping.clear();mapping=new Map();$("output").value="";$("answer").value="";$("restored").value="";$("review").checked=false;$("review").disabled=true;$("copy").disabled=true;$("restoreSection").hidden=true;$("restoreStatus").textContent="";
}
function clear(){invalidate();$("input").value="";$("terms").value="";$("reversible").checked=false;$("status").textContent="Sesión vaciada.";}
for(const id of ["input","terms","reversible"])$(id).addEventListener("input",()=>{invalidate();$("status").textContent="Vuelve a anonimizar después de editar.";});
$("sample").addEventListener("click",()=>{clear();$("input").value="Nombre: Elena Ejemplo\nCorreo: elena@example.invalid\nDNI: 12345678\nTeléfono: +51 999 000 111\nAPI_KEY=fictional-demo-key\nSolicitud: resume este mensaje.";$("terms").value="Elena Ejemplo";$("status").textContent="Ejemplo ficticio cargado.";});
$("clear").addEventListener("click",clear);
$("review").addEventListener("change",()=>{$("copy").disabled=!$("review").checked;});
$("run").addEventListener("click",()=>{
  invalidate();
  try{
    const r=anonymize($("input").value,$("terms").value,$("reversible").checked);
    mapping=r.lookup;
    $("output").value=r.text;$("review").disabled=false;$("restoreSection").hidden=!$("reversible").checked;
    $("status").textContent=`${r.count} coincidencias heurísticas, ${r.irreversibleCount} sin recuperación. Revisa el texto completo.`;
  }catch(e){$("status").textContent=e.message;}
});
$("copy").addEventListener("click",async()=>{
  if(!$("review").checked)return;
  try{await navigator.clipboard.writeText($("output").value);$("status").textContent="Texto anonimizado copiado.";}
  catch{$("output").focus();$("output").select();$("status").textContent="Texto seleccionado; cópialo manualmente.";}
});
$("answer").addEventListener("input",()=>{$("restored").value="";$("restoreStatus").textContent="";});
$("restore").addEventListener("click",()=>{
  $("restored").value="";
  try{const r=restore($("answer").value,mapping);$("restored").value=r.text;$("restoreStatus").textContent=`${r.count} identificadores restaurados. Mantén este resultado privado.`;}
  catch(e){$("restoreStatus").textContent=e.message;}
});
window.addEventListener("pagehide",clear);
