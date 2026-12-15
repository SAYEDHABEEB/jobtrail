import {test} from "node:test"
import assert from "node:assert/strict"
import {loadTracker,signInForPage} from "../app/session"
import {initialData} from "../app/model"

const signal=new AbortController().signal
test("public visitors can start without making a private request",async()=>{
 const anon=await loadTracker(false,signal,async()=>{throw Error("unexpected request")})
 assert.equal(anon.guest,true)
 assert.deepEqual(anon.data.jobs,[])
 assert.equal(anon.data.learning,undefined)
})
test("an expired sign-in opens guest mode even if 401 has no JSON",async()=>{
 const anon=await loadTracker(true,signal,async()=>new Response("",{status:401}))
 assert.equal(anon.guest,true)
 assert.equal(anon.revision,0)
 assert.equal(anon.data.jobs.length,0)
})
test("existing account data, saved notes and revision survive loading",async()=>{
 const data=initialData()
 data.learning={completed:{"analyst/1":{due:"2026-12-15",stage:0}},notes:{"analyst/1":"Test"},checks:[]}
 const loaded=await loadTracker(true,signal,async(url,opts)=>{
  assert.equal(url,"/api/tracker")
  assert.equal(opts?.cache,"no-store")
  assert.equal(opts?.credentials,"same-origin")
  return Response.json({revision:6,data})
 })
 assert.deepEqual(loaded,{guest:false,revision:6,data})
})
test("a new signed-in account gets an empty tracker with samples hidden",async()=>{
 const session=await loadTracker(true,signal,async()=>Response.json({revision:0,data:null}))
 assert.equal(session.guest,false)
 assert.equal(session.data.showSamples,false)
 assert.equal(session.data.jobs.filter(j=>!j.sample).length,0)
})
test("access denial, outages and malformed tracker records do not start empty sessions",async()=>{
 for(const status of [403,429,500,503])await assert.rejects(loadTracker(true,signal,async()=>new Response(null,{status})))
 for(const json of [{revision:3,data:null},{data:{}},{revision:1,data:{jobs:[]}}])await assert.rejects(loadTracker(true,signal,async()=>Response.json(json)))
 await assert.rejects(loadTracker(true,signal,async()=>{throw new TypeError("offline")}),/offline/)
})
test("sign-in links retain internal pages and ignore untrusted return values",()=>{
 const path="/signin-with-chatgpt?return_to=%2F"
 assert.equal(signInForPage(path,"#courses/analyst/6"),path+"%23courses%2Fanalyst%2F6")
 assert.equal(signInForPage(path,"#applications"),path+"%23applications")
 for(const hash of ["//example.com","#foo?x=y","#//outside","javascript:test()"])assert.equal(signInForPage(path,hash),path)
})

