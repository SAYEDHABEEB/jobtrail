import test from "node:test"
import assert from "node:assert/strict"
import {DatabaseSync} from "node:sqlite"
import {readFileSync} from "node:fs"
import {initialData} from "../app/model"
import {allowDirect,candidates,calendar,defaults,prepare,withFollowups,indiaDay} from "../app/hub/rules"
const d={...initialData(),known:["Python"],profile:{name:"Candidate",project:"I built a chart.",preferredRole:"Data Analyst",preferredWork:"Remote"}}
const r={...defaults,enabled:true,auto:true,domain:"work.in"}
const o:import("../app/discovery").Opening={title:"Analyst",company:"Work",id:"jt-a",source:"JobTrail",domain:"work.in",link:"",role:"Data Analyst",type:"Job",work:"Remote",location:"India",skills:["Python"],description:"Build charts"}
test("direct requires explicit permission, exact skills and domain",()=>{
 assert.ok(allowDirect(o,d,r))
 for(const x of [{auto:false},{domain:"another.in"},{enabled:false}])assert.ok(!allowDirect(o,d,{...r,...x}))
 for(const x of [{skills:["Python","SQL"]},{source:"Lever"},{warning:"fee"}])assert.ok(!allowDirect({...o,...x},d,r))
 assert.ok(!allowDirect(o,{...d,known:["Python beginner"]},r))
})
test("saved and duplicate listings excluded, pay disclosure respected",()=>{
 assert.equal(candidates([o,o],d,r).length,1)
 assert.equal(candidates([o],{...d,jobs:[prepare(o,d)]},r).length,0)
 assert.equal(candidates([o],d,{...r,paid:true}).length,0)
})
test("follow-up alarm and IST rollover",()=>{
 const a={...prepare(o,d),status:"Applied" as const,applied:"2027-01-01"}
 const result=withFollowups({...d,rules:r,jobs:[a]},[],a.applied)
 assert.equal(result.jobs[0].follow,"2027-01-06")
 assert.match(calendar(result.jobs,new Date("2026-12-01")),/TRIGGER:-PT30M/)
 assert.equal(indiaDay(Date.parse("2026-12-01T18:30Z")),"2026-12-02")
})
test("only eligible live submissions, no duplicates, owner isolation and withdrawal",()=>{
 const q=new DatabaseSync(":memory:")
 for(const name of ["0000_flashy_sumo","0001_illegal_marvex"])q.exec(readFileSync("drizzle/"+name+".sql","utf8"))
 const sql=(file:string,starts:string)=>readFileSync("app/api/"+file+"/route.ts","utf8").split('q.prepare("').find(s=>s.startsWith(starts))!.split('"')[0]
 q.exec("insert into trackers(owner,revision,content) values('app',1,'{}');insert into job_posts values('p','owner','test','Live',0,99,'{}')")
 const send=q.prepare(sql("apply","INSERT INTO submissions"))
 const apply=(rev:number,t:number,id:string)=>send.run(id,"app",t,'{"name":"test"}',"app",rev,"p",t,"app")
 assert.equal(Number(apply(0,1,"a").changes)+Number(apply(1,100,"b").changes),0)
 assert.equal(apply(1,1,"a").changes,1)
 assert.throws(()=>apply(1,1,"b"),/UNIQUE/)
 const status=q.prepare(sql("market","UPDATE submissions SET state=?"))
 assert.equal(status.run("Offer","a","other").changes,0)
 assert.equal(status.run("Offer","a","owner").changes,1)
 const withdraw=q.prepare(sql("market","UPDATE submissions SET state='Withdrawn'"))
 assert.equal(withdraw.run("a","other").changes,0)
 assert.equal(withdraw.run("a","app").changes,1)
 assert.equal(q.prepare("select payload from submissions").get()!.payload,"{}")
 assert.equal(status.run("Offer","a","owner").changes,0)
})
