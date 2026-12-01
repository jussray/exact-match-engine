import { describe, expect, it } from "vitest";
import { parseSession, parseWorkspace, parseSaved } from "../reviewer-client";
const state = { claims: [], evidence: [], receipts: [], runs: [], continuity: [], cookies: [], attacks: [], rules: [] };
describe("Cloudflare reviewer client contract",()=>{
  it("accepts server-authorized identities only",()=>{
    expect(parseSession({user:{id:"fixture",email:"reviewer@example.invalid"},role:"reviewer"}).role).toBe("reviewer");
    for(const x of [null,{user:{id:"",email:"a"},role:"admin"},{user:{id:"a",email:"a"},role:"guest"},{user:{id:"a"},role:"reviewer"}]) expect(()=>parseSession(x)).toThrow();
  });
  it("rejects missing or invalid persisted state",()=>{
    expect(parseWorkspace({state,revision:0,updated_at:null}).revision).toBe(0);
    for(const x of [{state:{},revision:0,updated_at:null},{state,revision:-1,updated_at:null},{state,revision:1.5,updated_at:null},{state,revision:0}]) expect(()=>parseWorkspace(x)).toThrow();
  });
  it("requires an exact next revision after save",()=>{
    expect(parseSaved({revision:2,updated_at:"fixture"},1).revision).toBe(2);
    for(const n of [0,1,3]) expect(()=>parseSaved({revision:n,updated_at:"fixture"},1)).toThrow();
  });
});
