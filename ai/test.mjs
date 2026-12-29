import test from "node:test";
import assert from "node:assert/strict";
import { anonymize,restore } from "./core.mjs";
const id="abcdefabcdefabcd";
test("PII replaced consistently; known secrets irreversible",()=>{
 const original="Name: Example Name\nEmail: test@example.invalid\nDNI: 12345678\nPhone: +51 999 000 111\npassword=fake-secret\nExample Name";
 const r=anonymize(original,"Example Name",true,id);
 for(const s of ["Example Name","test@example.invalid","12345678","999 000 111","fake-secret"])assert.ok(!r.text.includes(s),s);
 assert.equal(r.lookup.size,4);
 const result=restore(r.text,r.lookup);
 assert.ok(result.text.includes("Example Name"));assert.ok(result.text.includes("test@example.invalid"));assert.ok(!result.text.includes("fake-secret"));
 assert.equal(result.count,5);
});
test("irreversible mode has no recovery map",()=>{const r=anonymize("a@example.invalid","",false,id);assert.equal(r.lookup.size,0);assert.notEqual(r.text,"a@example.invalid");});
test("tokens not in session unchanged",()=>{const r=anonymize("a@example.invalid","",true,id);assert.equal(restore("[CT_0000000000000000_EMAIL_1]",r.lookup).count,0);});
test("custom overlapping redaction; no raw credential restoration",()=>{const r=anonymize("Name ABC DEF\npassword=fake-secret","ABC\nABC DEF\nfake-secret",true,id);assert.equal(r.lookup.size,1);assert.equal([...r.lookup.values()][0],"ABC DEF");});
test("size limits",()=>assert.throws(()=>anonymize("x".repeat(250001),"",false,id)));
