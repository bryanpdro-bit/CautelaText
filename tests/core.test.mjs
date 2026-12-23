import assert from "node:assert/strict";
import {test} from "node:test";
import {redact,parseTerms,LIMITS,RedactionError,CATEGORIES} from "../src/core.mjs";
const input = (key,value) => key+"="+value;
const mask=(cat)=>"[REDACTED:"+cat+"]";
const cases = [
  ["dotenv password",input("DB_PASSWORD","fictional_value"),"DB_PASSWORD="+mask("CREDENTIAL")],
  ["unquoted comma, ampersand and spaces","PASSWORD=fictional, and & value","PASSWORD="+mask("CREDENTIAL")],
  ["preserve newline","password=fictional\nHTTP 401","password="+mask("CREDENTIAL")+"\nHTTP 401"],
  ["preserve whitespace","  API_KEY =  fictional  \n","  API_KEY =  "+mask("CREDENTIAL")+"  \n"],
  ["camelCase key","clientSecret: fictional","clientSecret: "+mask("CREDENTIAL")],
  ["Spanish credential","contraseña=ejemplo","contraseña="+mask("CREDENTIAL")],
  ["JSON double quote",'{ "api_key": "fictional", "status": 401 }','{ "api_key": "'+mask("CREDENTIAL")+'", "status": 401 }'],
  ["JSON escaped quote",String.raw`{"password":"some\"quote"}`,'{"password":"'+mask("CREDENTIAL")+'"}'],
  ["JSON two keys",'{"password":"fictional","token":"demo"}','{"password":"'+mask("CREDENTIAL")+'","token":"'+mask("CREDENTIAL")+'"}'],
  ["single quotes","password='with spaces and ; punctuation'","password='"+mask("CREDENTIAL")+"'"],
  ["unclosed quotes",'password="unfinished value','password="'+mask("CREDENTIAL")],
  ["authorization header","Authorization: Bearer fictional-token","Authorization: "+mask("CREDENTIAL")],
  ["raw bearer","Bearer fictional-token","Bearer "+mask("AUTH")],
  ["raw basic","Basic ZmFrZTpmYWtl","Basic "+mask("AUTH")],
  ["cookie header","Cookie: session=fictional; id=demo","Cookie: "+mask("CREDENTIAL")],
  ["set cookie","Set-Cookie: id=demo; HttpOnly","Set-Cookie: "+mask("CREDENTIAL")],
  ["query string","https://example.invalid/?api_key=notreal&mode=test","https://example.invalid/?api_key="+mask("CREDENTIAL")],
  ["URL credentials","postgres://dummy:fictional@db.local/path","postgres://"+mask("CREDENTIAL")+"@db.local/path", {email:false}],
  ["email","Mail: dev@example.invalid","Mail: "+mask("EMAIL")],
  ["IPv4 optional","192.0.2.1 999.0.2.1",mask("IP")+" 999.0.2.1",{ip:true}],
  ["IPv4 off","192.0.2.1","192.0.2.1"],
  ["IPv4 invalid","300.12.0.1","300.12.0.1",{ip:true}],
  ["private key block","-----BEGIN PRIVATE KEY-----\nFICTIONAL\n-----END PRIVATE KEY-----\nDone",mask("PRIVATE_KEY")+"\nDone"],
  ["private key variants","-----BEGIN OPENSSH PRIVATE KEY-----\nFAKE\n-----END OPENSSH PRIVATE KEY-----",mask("PRIVATE_KEY")],
  ["truncated private key","-----BEGIN RSA PRIVATE KEY-----\nFAKE",mask("PRIVATE_KEY")],
  ["GitHub token shape","ghp_"+"0".repeat(36),mask("SECRET")],
  ["GitHub fine-grained shape","github_pat_"+"0".repeat(28),mask("SECRET")],
  ["API key shape ending hyphen","sk-proj-"+"0".repeat(30)+"-",mask("SECRET")],
  ["Slack token shape","xoxb-"+"0".repeat(20)+"-",mask("SECRET")],
  ["AWS ID shape","AKIA"+"0".repeat(16),mask("SECRET")],
  ["Google key shape","AIza"+"0".repeat(35),mask("SECRET")],
  ["JWT shape","eyJ00000.00000.00000-",mask("AUTH")],
  ["custom literal regex chars","a.b, aXb",""+mask("CUSTOM")+", aXb",{customTerms:"a.b"}],
  ["custom case sensitive","Internal internal",mask("CUSTOM")+" internal",{customTerms:"Internal"}],
  ["custom overlapping","aaaa",mask("CUSTOM"),{customTerms:"aa"}],
  ["settings off","Email: dev@example.invalid","Email: dev@example.invalid",{email:false}],
  ["plain text","GET /health HTTP 200","GET /health HTTP 200"],
  ["CRLF","password=demo\r\nstatus=403","password="+mask("CREDENTIAL")+"\r\nstatus=403"],
  ["HTML safely remains plain","<img src=x onerror=alert(1)>","<img src=x onerror=alert(1)>"],
  ["Unicode custom","Hola María y mundo","Hola "+mask("CUSTOM")+" y mundo",{customTerms:"María"}],
  ["empty quoted value",'password=""','password=""'],
  ["placeholder idempotent","PASSWORD="+mask("CREDENTIAL"),"PASSWORD="+mask("CREDENTIAL")],
];
for(const [name,original,expected,opts] of cases)test(name,()=>assert.equal(redact(original,opts).text,expected));
test("overlap merges, output never contains raw match",()=>{
  const original="token=sk-"+"1".repeat(30)+" contact demo@example.invalid";
  const res=redact(original,{customTerms:"contact"});
  assert.equal(res.total,1);assert.equal(res.text,"token="+mask("CUSTOM"));assert.equal(res.counts.custom,1);
  assert.deepEqual(Object.keys(res).sort(),["counts","text","total"]);
  assert.equal(Object.values(res.counts).reduce((a,b)=>a+b,0),res.total);
});
test("all categories have count even when empty",()=>assert.deepEqual(Object.keys(redact("").counts),CATEGORIES));
test("duplicates ignored",()=>assert.deepEqual(parseTerms("foo\r\nfoo\n\nbar"),["foo","bar"]));
test("too many terms errors",()=>assert.throws(()=>parseTerms(Array.from({length:21},(_,i)=>"x"+i).join("\n")),e=>e instanceof RedactionError&&e.code==="terms"));
test("term too long errors",()=>assert.throws(()=>parseTerms("x".repeat(201)),{code:"terms"}));
test("input too long errors",()=>assert.throws(()=>redact("x".repeat(LIMITS.input+1)),{code:"size"}));
test("too many matches errors without partial result",()=>assert.throws(()=>redact("x".repeat(LIMITS.matches+1),{customTerms:"x"}),{code:"matches"}));
test("maximum-length ordinary text",()=>{const text="hello ".repeat(40000);assert.equal(redact(text).text,text);});
test("pathological text with punctuation",()=>{const text="a-".repeat(100000);assert.equal(redact(text).text,text);});
