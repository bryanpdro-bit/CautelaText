import { redact, LIMITS } from "./redact.mjs";
const MAX=LIMITS.input, MAX_TERMS=20;
const patterns=[
  ["EMAIL",/\b[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}\.){1,10}[A-Za-z]{2,63}\b/gd],
  ["DNI",/\b(?:DNI|documento(?: de identidad)?)[ \t]*[:=#-]?[ \t]*(?<value>\d{8})(?!\d)/gdi],
  ["PHONE",/\b(?:tel(?:éfono|efono)?|phone|cel(?:ular)?|móvil|movil|mobile|WhatsApp)[ \t]*[:=#-]?[ \t]*(?<value>\+?\d[\d ()-]{5,22}\d)(?!\d)/gdi],
];
export function anonymize(text, custom="", reversible=false, sessionId=null){
  if(typeof text!=="string"||text.length>MAX||!text.trim()) throw new Error("Texto vacío o demasiado largo (250 000 caracteres).");
  if(typeof custom!=="string"||custom.length>4200) throw new Error("Términos propios demasiado largos.");
  const terms=[...new Set(custom.split(/\r?\n/).filter(t=>t.trim()))];
  if(terms.length>MAX_TERMS||terms.some(t=>t.length>200)) throw new Error("Máximo 20 términos de 200 caracteres.");
  // Keep credential detection irreversible, even when restoration is enabled.
  const secrets=redact(text,{email:false,ip:false,custom:false});
  const clean=secrets.text;
  if(sessionId===null) sessionId=Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("");
  if(!/^[a-f0-9]{16}$/.test(sessionId)) throw new Error("Invalid session.");
  const prefix="CT_"+sessionId+"_";
  if(clean.includes(prefix)) throw new Error("Token collision; run again.");
  const matches=[];
  function add(start,end,kind){if(end<=start)return;if(matches.length>=20000)throw new Error("Demasiadas coincidencias.");matches.push({start,end,kind})}
  const reserved=[...clean.matchAll(/\[REDACTED:[A-Z_]+\]/g)].map(m=>[m.index,m.index+m[0].length]);
  for(const [kind,re] of patterns) {
    for(const m of clean.matchAll(re)){
      const [a,b]=m.indices.groups?.value??m.indices[0];
      if(kind==="PHONE"&&(clean.slice(a,b).replace(/\D/g,"").length<7||clean.slice(a,b).replace(/\D/g,"").length>15))continue;
      add(a,b,kind);
    }
  }
  for(const term of terms){for(let a=clean.indexOf(term);a!==-1;a=clean.indexOf(term,a+1))add(a,a+term.length,"CUSTOM");}
  matches.sort((a,b)=>a.start-b.start||b.end-a.end);
  const merged=[]; let reservedAt=0;
  for(const m of matches){
    while(reservedAt<reserved.length&&reserved[reservedAt][1]<=m.start)reservedAt++;
    const next=reserved[reservedAt];
    if(next&&m.start<next[1]&&m.end>next[0])continue; // never create a recovery map from irreversible markers
    const prev=merged.at(-1);
    if(prev&&m.start<prev.end){prev.end=Math.max(prev.end,m.end);if(m.kind==="CUSTOM")prev.kind="CUSTOM";}
    else merged.push({...m});
  }
  const byValue=new Map(), lookup=new Map(), pieces=[];let cursor=0,n=0;
  for(const m of merged){
    const value=clean.slice(m.start,m.end);
    let token=byValue.get(value);
    if(!token){token="["+prefix+m.kind+"_"+(++n)+"]";byValue.set(value,token);if(reversible)lookup.set(token,value);}
    pieces.push(clean.slice(cursor,m.start),token);cursor=m.end;
  }
  pieces.push(clean.slice(cursor));
  return {text:pieces.join(""),count:merged.length+secrets.total,irreversibleCount:secrets.total,lookup};
}
export function restore(text,lookup){
  if(typeof text!=="string"||text.length>MAX)throw new Error("Respuesta demasiado larga.");
  if(!(lookup instanceof Map))throw new Error("No hay sesión disponible.");
  let count=0;
  const restored=text.replace(/\[CT_[a-f0-9]{16}_(?:EMAIL|DNI|PHONE|CUSTOM)_\d+\]/g,token=>{
    if(!lookup.has(token))return token;
    count++;return lookup.get(token);
  });
  if(restored.length>MAX)throw new Error("Resultado demasiado largo.");
  return {text:restored,count};
}
