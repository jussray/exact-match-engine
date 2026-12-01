import { test } from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { configured, validClaims, validSnapshot, verifyAccessToken, handleReviewerApi } from "../workers/reviewer-api.mjs";
if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto });
const origin = "https://exactmatch.jussco.company";
const issuer = "https://fixture.cloudflareaccess.com";
const audience = "test-audience";
const claims = { iss: issuer, aud: [audience], exp: 2000, iat: 1000, type: "app", sub: "fixture-subject", email: "reviewer@example.invalid" };
const snapshot = { claims: [], evidence: [], receipts: [], runs: [], continuity: [], cookies: [], attacks: [], rules: [] };
test("claims reject other issuer, audience, expired, future and service tokens", () => {
  assert.equal(validClaims(claims, issuer, audience, 1500), true);
  for (const patch of [{iss:"https://other.cloudflareaccess.com"},{aud:["other"]},{exp:1500},{iat:1600},{nbf:1600},{type:"service"},{sub:""},{email:undefined}]) assert.equal(validClaims({...claims,...patch},issuer,audience,1500),false);
});
test("valid signature passes; tampered signature and wrong audience fail", async () => {
  const keys = await crypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
  const jwk = {...await crypto.subtle.exportKey("jwk",keys.publicKey),kid:"fixture",alg:"RS256"};
  const b64 = x => Buffer.from(x).toString("base64url");
  const prefix = b64(JSON.stringify({alg:"RS256",kid:"fixture"}))+"."+b64(JSON.stringify(claims));
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5",keys.privateKey,Buffer.from(prefix));
  const token = prefix+"."+b64(signature);
  const opts = { now:1500, fetcher:async (url)=>{assert.equal(url,issuer+"/cdn-cgi/access/certs");return Response.json({keys:[jwk]});} };
  assert.deepEqual(await verifyAccessToken(token,issuer,audience,opts),{subject:claims.sub,email:claims.email});
  assert.equal(await verifyAccessToken(token,issuer,"wrong",opts),null);
  const forged = new Uint8Array(signature); forged[0] ^= 1;
  assert.equal(await verifyAccessToken(prefix+"."+b64(forged),issuer,audience,opts),null);
});
test("configuration and snapshot validation fail closed", () => {
  assert.equal(configured({}),false);
  assert.equal(configured({EXACT_MATCH_DB:{},ACCESS_ISSUER:issuer,ACCESS_AUD:audience,PUBLIC_ORIGIN:origin}),true);
  assert.equal(validSnapshot({revision:0,state:snapshot}),true);
  for(const b of [{revision:-1,state:snapshot},{revision:1.5,state:snapshot},{revision:0,state:{}},null]) assert.equal(validSnapshot(b),false);
});
test("public routes pass through; missing config and untrusted identity are denied",async()=>{
  const req = new Request(origin+"/");
  assert.equal(await handleReviewerApi(req,{}),null);
  const session = new Request(origin+"/api/reviewer/session");
  assert.equal((await handleReviewerApi(session,{})).status,503);
  const env={EXACT_MATCH_DB:{},ACCESS_ISSUER:issuer,ACCESS_AUD:audience,PUBLIC_ORIGIN:origin};
  assert.equal((await handleReviewerApi(session,env,async()=>null)).status,401);
  const fake={...env,EXACT_MATCH_DB:{prepare:()=>({bind:()=>({first:async()=>null})})}};
  assert.equal((await handleReviewerApi(session,fake,async()=>({subject:"x",email:"x@example.invalid"}))).status,403);
});
test("workspace writes reject cross-origin and stale revisions",async()=>{
  const db={prepare:(sql)=>({bind:(...args)=>({first:async()=>sql.startsWith("SELECT role")?{role:"reviewer"}:null})})};
  const env={EXACT_MATCH_DB:db,ACCESS_ISSUER:issuer,ACCESS_AUD:audience,PUBLIC_ORIGIN:origin};
  const verify=async()=>({subject:"x",email:"x@example.invalid"});
  const request=(from)=>new Request(origin+"/api/reviewer/workspace",{method:"PUT",headers:{origin:from,"content-type":"application/json"},body:JSON.stringify({revision:0,state:snapshot})});
  assert.equal((await handleReviewerApi(request("https://other.invalid"),env,verify)).status,403);
  assert.equal((await handleReviewerApi(request(origin),env,verify)).status,409);
});
