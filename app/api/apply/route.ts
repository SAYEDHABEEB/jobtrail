import {featured} from "../../featured"
import {member,local,db,fail,reply,openPosts,snapshot} from "../../hub/server"
import {allowDirect,candidates,prepare,indiaDay,withFollowups,ruleSchema} from "../../hub/rules"
import {findSaved} from "../../discovery"
import type {Data} from "../../model"
export const dynamic="force-dynamic"
export async function POST(req:Request){
 const user=await member()
 if(!user||!local(req))return fail("Sign in again.",403)
 const x=await req.json().catch(()=>null) as {revision:number,mode:string,body:string,consent:boolean,post:string}|null
 const q=db(),u=user.id,row=await q.prepare("SELECT revision,content FROM trackers WHERE owner=?").bind(u).first<{revision:number,content:string}>()
 if(!row)return fail("Save your profile first.")
 const conflict=()=>fail("Listing or tracker changed, or already submitted. Reload to check.",409)
 if(!x||row.revision!==x.revision)return conflict()
 const d:Data=JSON.parse(row.content),r=ruleSchema.safeParse(d.rules).data,scan=x.mode==="scan"
 if(scan?!r?.enabled:x.mode!=="direct"||x.consent!==true||typeof x.body!=="string"||!x.body.trim()||x.body.length>4000)return fail("Check your settings and message.")
 const posts=await openPosts(u),now=Date.now(),day=indiaDay(now),log=d.activity||[]
 let send=posts.find(o=>o.id===x.post),drafts:typeof posts=[],message=""
 if(scan&&r){
  const feed=await snapshot()
  const used=log.filter(a=>indiaDay(Date.parse(a.at))===day).reduce((n,a)=>n+a.count,0)
  const links=featured.filter(o=>o.checked&&now-Date.parse(o.checked)<45*86400000&&!feed.boards.some(b=>o.id.startsWith("greenhouse-"+b+"-")))
  const hits=candidates([...posts,...feed.openings,...links],d,r).slice(0,Math.max(0,r.limit-used))
  send=hits.find(o=>allowDirect(o,d,r))
  if(send&&await q.prepare("SELECT 1 FROM submissions WHERE applicant=? AND created>=? AND id LIKE 'auto-%'").bind(u,Date.parse(day+"T00:00:00+05:30")).first())send=undefined
  drafts=hits.filter(o=>o!==send)
  message=(used>=r.limit?"Daily limit reached":drafts.length+" new drafts")+(!feed.sources?" · Live feeds unavailable. Check dated links":"")
 }else if(!send)return conflict()
 const jobs=[...drafts.map(o=>prepare(o,d)),...d.jobs]
 const key=(scan?"auto-":"manual-")+crypto.randomUUID()
 let insert:D1PreparedStatement|undefined
 if(send){
  if(!d.profile?.name.trim())return fail("Add your name under Profile first.")
  const old=findSaved(d.jobs,send)
  if(old&&old.status!=="Saved")return conflict()
  const job={...prepare(send,d),...old,id:old?.id||crypto.randomUUID(),status:"Applied" as const,applied:day}
  if(!scan)job.draft=x.body.trim()
  if(old)jobs.splice(jobs.indexOf(old),1)
  jobs.unshift(job)
  message=(scan?message+" · ":"")+"Applied to "+send.company
  const payload=JSON.stringify({name:d.profile.name,email:user.email,body:job.draft,automatic:scan})
  insert=q.prepare("INSERT INTO submissions(id,post,applicant,created,state,payload) SELECT ?,p.id,?,?,'Applied',? FROM job_posts p JOIN trackers t ON t.owner=? WHERE t.revision=? AND p.id=? AND p.state='Live' AND p.expires>? AND p.owner<>?").bind(key,u,now,payload,u,row.revision,send.id,Date.now(),u)
 }
 const activity=[{at:new Date(now).toISOString(),event:message,count:scan?drafts.length+Number(!!send):0},...log].slice(0,60)
 const data=withFollowups({...d,jobs,activity},d.jobs,day),content=JSON.stringify(data)
 if(new TextEncoder().encode(content).length>1800000)return fail("Tracker full. Export and remove old entries.")
 const update=q.prepare("UPDATE trackers SET content=?,revision=revision+1 WHERE owner=? AND revision=?"+(insert?" AND EXISTS(SELECT 1 FROM submissions WHERE id=?)":"")).bind(content,u,row.revision,...(insert?[key]:[]))
 try{
  const result=insert?(await q.batch([insert,update]))[1]:await update.run()
  return result.meta.changes?reply({revision:row.revision+1,data,message}):conflict()
 }catch(e){if(String(e).includes("UNIQUE"))return conflict();throw e}
}
