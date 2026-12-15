"use client"
import {useState,useEffect,type FormEvent} from "react"
import {Play,SlidersHorizontal,Building2,RefreshCw} from "lucide-react"
import {Profile} from "../assistant"
import {roles,workTypes,stages} from "../model"
import {letter,type Opening} from "../discovery"
import {useTrail,Modal} from "../ui"
import {allLessons,downloadFile} from "../academy/catalog"
import {defaults,calendar,ruleSchema,type Market,type Rules} from "./rules"
const headers={"x-jobtrail":"1"}
const time=(n:number|string)=>new Date(n).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})
async function read<T=Market>(url:string,init?:RequestInit){
 const r=await fetch(url,{cache:"no-store",...init})
 const result=await r.json() as T&{error?:string}
 if(!r.ok)throw Error(result.error||"Please try again.")
 return result
}
export function Direct({o,close}:{o:Opening,close:()=>void}){
 const {data,busy,run,go}=useTrail(),[body,set]=useState(letter(o,data).body),[ok,check]=useState(false)
 return <Modal title={"Apply to "+o.company} onClose={close} footer={<button className="btn primary" disabled={busy||!ok||!body.trim()||!data.profile?.name.trim()} onClick={async()=>{if(await run({mode:"direct",post:o.id,body,consent:true}))close()}}>Send application</button>}>
 <div className="hub form-scroll"><h3>{o.title} · {o.domain}</h3>
 {!data.profile?.name.trim()&&<button className="btn" onClick={()=>{close();go("Automation")}}>Set up profile first</button>}
 <textarea aria-label="Application message" rows={11} maxLength={4000} value={body} onChange={e=>set(e.target.value)}/>
 <label><input type="checkbox" checked={ok} onChange={e=>check(e.target.checked)}/> Share my name ({data.profile?.name}), account email and this message with this employer through JobTrail. My PDF stays private.</label></div></Modal>
}
function Vault(){
 const [size,set]=useState<number>(),[msg,tell]=useState(""),[busy,wait]=useState(false)
 async function load(method="GET",file?:File){
  wait(true);tell("")
  try{set((await read<{size:number}>("/api/vault?info=1",{method,headers,body:file})).size)}
  catch(e){tell(String(e))}finally{wait(false)}
 }
 useEffect(()=>{void load()},[])
 return <section className="panel"><h2>Private résumé</h2><p>Optional PDF backup up to 5 MB. Only you can download it here. Applications never attach it automatically.</p>
 {size?<div className="jt-row"><a className="btn" href="/api/vault" download>Download · {Math.ceil(size/1024)} KB</a><button className="btn" disabled={busy} onClick={()=>confirm("Delete your stored PDF?")&&load("DELETE")}>Delete</button></div>:<label>Upload PDF<input disabled={busy} type="file" accept="application/pdf" onChange={e=>{const f=e.target.files?.[0];if(f)f.size>5242880?tell("Choose a smaller file."):load("PUT",f);e.target.value=""}}/></label>}
 <span role="status">{busy?"Checking storage…":msg}</span></section>
}
function RulesPanel({email}:{email:string}){
 const {data,busy,save,run,go}=useTrail(),[profile,show]=useState(false),[r,set]=useState<Rules>(data.rules||defaults)
 const change=(values:Partial<Rules>)=>set({...r,...values})
 const dirty=JSON.stringify(r)!==JSON.stringify(data.rules||defaults)
 const ready=!!data.profile?.name.trim()&&!!data.profile.project.trim()&&!!data.known.length
 const valid=ruleSchema.safeParse(r).success&&(!r.auto||ready)
 const items=calendar(data.jobs,new Date())
 return <><section className="panel"><div className="jt-row"><h2>1 · Your profile</h2><button className="btn" onClick={()=>show(true)}>{data.profile?.name||"Set up profile"}</button></div>
 <p>{data.known.join(" · ")||"Add skills you can demonstrate."}</p><p>Review starter skills and add a project before enabling submissions.</p></section>
 <section className="panel"><h2>2 · Match preferences</h2><div className="fields">
 <label>Role<select value={r.role} onChange={e=>change({role:e.target.value as Rules["role"]})}>{roles.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Work style<select value={r.work} onChange={e=>change({work:e.target.value as Rules["work"]})}>{["Any",...workTypes].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Opportunity<select value={r.kind} onChange={e=>change({kind:e.target.value as Rules["kind"]})}>{["Any","Job","Internship"].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Location contains<input maxLength={60} placeholder="Anywhere" value={r.city} onChange={e=>change({city:e.target.value})}/></label>
 <label>Minimum skills · {r.minimum}%<input type="range" min={1} max={100} value={r.minimum} onChange={e=>change({minimum:+e.target.value})}/></label>
 <label>Daily limit · {r.limit} matches<input type="range" min={1} max={10} value={r.limit} onChange={e=>change({limit:+e.target.value})}/></label>
 </div><label><input type="checkbox" checked={r.paid} onChange={e=>change({paid:e.target.checked})}/> Require a rupee amount or an explicit paid label</label></section>
 <section className="panel"><h2>3 · Choose what runs</h2>
 <label><input type="checkbox" checked={r.enabled} onChange={e=>change({enabled:e.target.checked,auto:false})}/> Prepare drafts every 15 minutes while JobTrail is visible</label>
 <p>Scans use JobTrail posts, server feeds and dated links. Confirm availability on the employer site. Browser-only results need manual review. New matches go to Find jobs → Saved. External applications always need your final submission. Limits reset at midnight in India.</p>
 <label>Follow up after {r.follow?r.follow+" days":"no delay (off)"}<input type="range" min={0} max={30} value={r.follow} onChange={e=>change({follow:+e.target.value})}/></label>
 <hr/><label>Trusted employer domain (optional)<input maxLength={180} placeholder="company.in" value={r.domain} onChange={e=>change({domain:e.target.value.toLowerCase().trim(),auto:false})}/></label>
 <p>Only approved JobTrail roles at that domain with every listed skill matched qualify. Up to one submission daily within your limit. Check your skills and the employer independently.</p>
 <label><input type="checkbox" disabled={!r.enabled||!ready||!r.domain} checked={r.auto} onChange={e=>change({auto:e.target.checked})}/> Automatically send my name, {email}, matched skills and project in a generated letter to {r.domain||"this employer"}.</label>
 {!ready&&<p>Add your name, skills and project to unlock direct submissions.</p>}
 {!valid&&<p role="alert">Check the work domain and profile.</p>}
 <div className="jt-row"><button className="btn primary" disabled={!valid||busy} onClick={()=>save({rules:r},"Preferences saved")}><SlidersHorizontal/>Save settings</button>
 <button className="btn" disabled={busy||dirty||!r.enabled} onClick={()=>run({mode:"scan"})}><Play/>Run now</button>{dirty&&<small>Unsaved changes</small>}</div></section>
 <section className="panel"><h2>Reminders & backup</h2><p>Import upcoming interviews and 10 am follow-ups in your local time with a 30-minute alert. Export again after changes.</p>
 <div className="jt-row"><button className="btn" onClick={()=>go("Schedule")}>Schedule</button><button className="btn" disabled={!items} onClick={()=>downloadFile("JobTrail.ics",items)}>Export events</button><button className="btn" onClick={()=>downloadFile("JobTrail.json",JSON.stringify(data,null,2))}>Export tracker & progress</button></div></section>
 <Vault/>{profile&&<Profile close={()=>show(false)}/>}</>
}
export default function Hub({employer}:{employer:boolean}){
 const {data,go,update}=useTrail(),[m,set]=useState<Market>(),[msg,tell]=useState(""),[busy,wait]=useState(false),[id,pick]=useState(allLessons[0].key)
 async function load(){
  try{set(await read("/api/market"))}catch{tell("Could not refresh. Check your sign-in and retry.")}
 }
 useEffect(()=>{void load()},[data.activity?.[0]?.at])
 async function act(action:string,fields:Record<string,unknown>){
  wait(true)
  try{await read("/api/market",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({action,...fields})});tell("Saved");await load();return true}
  catch(e){tell(String(e));return false}finally{wait(false)}
 }
 async function post(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const form=e.currentTarget,v=Object.fromEntries(new FormData(form))
  if(await act("post",{post:{...v,amount:Number(v.amount),skills:String(v.skills).split(",").map(x=>x.trim()).filter(Boolean)}}))form.reset()
 }
 const service=employer?"Featured listing":"Portfolio review",joined=m?.requested.includes(service)
 const drafts=data.jobs.filter(j=>!j.sample&&j.status==="Saved"&&j.draft)
 return <div className="hub"><header><div><small>JOBTRAIL / {employer?"HIRING":"PERSONAL WORKSPACE"}</small>
 <h1>{employer?"Employer desk":"Automation"}</h1>
 <p>{employer?"Post paid opportunities and review applicants.":(data.rules?.enabled?data.rules.auto?"Direct applications enabled · "+data.rules.domain:"Drafts enabled":"Paused")+" · "+drafts.length+" drafts waiting"}</p></div>
 <button className="btn" onClick={()=>{tell("");load()}}><RefreshCw/>Refresh</button></header>
 {msg&&<button className="notice" onClick={()=>tell("")} role="status">{msg} ×</button>}
 {!m?!msg&&"Loading…":<div className="columns"><div>{employer?<><form className="panel" onSubmit={post}><h2><Building2/> Submit a vacancy</h2><p>Use your company account. The site owner checks your email and listing before publication. Approved listings show your domain and expire 30 days after submission.</p>
 <div className="fields">{["company","title","location"].map(name=><label key={name}>{name[0].toUpperCase()+name.slice(1)}<input name={name} required minLength={name==="title"?4:2} maxLength={90}/></label>)}
 <label>Monthly pay (₹)<input type="number" required min={1} max={5000000} name="amount"/></label>
 <label>Track<select name="role">{roles.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Type<select name="type"><option>Internship</option><option>Job</option></select></label>
 <label>Work style<select name="work">{workTypes.slice(0,3).map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Required skills<input name="skills" required placeholder="Python, SQL"/></label></div>
 <label>Responsibilities & eligibility<textarea required name="description" rows={6} minLength={80} maxLength={2500} placeholder="80–2500 characters. No links, contact details or fees."/></label>
 <button className="btn primary" disabled={busy}>Submit for review</button></form>
 <section className="panel"><h2>Applicant inbox · {m.inbox.length}</h2>{!m.inbox.length&&<p>Applications to your approved roles will appear here.</p>}
 {m.inbox.map(a=><article key={a.id}><b>{m.own.find(p=>p.id===a.post)?.title} · {a.state}</b><p>{a.name} {a.email}</p><p style={{whiteSpace:"pre-wrap"}}>{a.body}</p>
 {a.state!=="Withdrawn"&&<label>Share status with applicant<select value={a.state} disabled={busy} onChange={e=>act("status",{id:a.id,state:e.target.value})}><option disabled>Applied</option>{stages.slice(2,-1).map(v=><option key={v}>{v}</option>)}</select></label>}</article>)}</section></>:<RulesPanel email={m.email}/>}</div>
 <div>{employer?<><section className="panel"><h2>My listings · {m.own.length}</h2><p>{m.email}</p>{m.own.map(p=><article key={p.id}><b>{p.title} · {p.state}</b><p>{p.company} · {time(p.created)}</p>{["Live","Pending"].includes(p.state)&&<button className="btn" disabled={busy} onClick={()=>confirm("Close this listing?")&&act("close",{id:p.id})}>Close listing</button>}</article>)}</section>
 {m.admin&&<><section className="panel"><h2>Owner review</h2><p>{m.stats?.users} trackers · {m.stats?.posts} posts · {m.stats?.sent} submissions</p><p>Verify the company, work address and vacancy independently before approval.</p>
 {m.review.map(p=><article key={p.id}><b>{p.company} · {p.title} · {p.state}</b><p>{p.email} · ₹{p.amount}/month · {p.location} · {p.work} · {p.type}</p><p>{p.description}</p><p>{p.skills.join(", ")}</p>
 <div className="jt-row">{p.state==="Pending"&&p.email!==m.email&&<button className="btn primary" disabled={busy} onClick={()=>confirm("Verified this employer and vacancy? Publish now?")&&act("moderate",{id:p.id,state:"Live"})}>Approve</button>}<button className="btn" disabled={busy} onClick={()=>act("moderate",{id:p.id,state:"Declined",previous:p.state})}>{p.state==="Live"?"Unpublish":"Decline"}</button></div></article>)}</section>
 <form className="panel" onSubmit={e=>{e.preventDefault();act("lesson",{id,note:new FormData(e.currentTarget).get("note")})}}><h2>Course updates</h2><label>Lesson<select value={id} onChange={e=>pick(e.target.value)}>{allLessons.map(l=><option key={l.key} value={l.key}>{l.key} · {l.title}</option>)}</select></label>
 <textarea key={id} rows={5} name="note" maxLength={2000} defaultValue={m.updates[id]} placeholder="Public note. Clear to remove."/><button className="btn" disabled={busy}>Publish update</button></form>
 <section className="panel"><h2>Service interest</h2>{m.interest.map(a=><p key={a.email+a.service}>{a.service} · {a.email}</p>)}</section></>}</>:<>
 <section className="panel"><h2>Direct applications · {m.outbox.length}</h2><p>Refresh for employer decisions. Withdrawal removes your message and contact details from their inbox. Copies already saved by an employer may remain.</p>
 {m.outbox.map(a=>{const job=data.jobs.find(j=>j.listingId===a.post),state=stages.find(s=>s===a.state)
 return <article key={a.id}><b>{a.company} · {a.role}</b><p>{a.state} · {a.automatic?"Automatic":"Manual"} · {time(a.created)}</p>
 {job&&state&&job.status!==state&&<button className="btn" onClick={()=>update({...job,status:state},"Tracker updated")}>Sync status</button>}
 {a.state!=="Withdrawn"&&<button className="btn" disabled={busy} onClick={()=>confirm("Withdraw permanently? You cannot reapply to this post.")&&act("withdraw",{id:a.id})}>Withdraw</button>}</article>})}</section>
 <section className="panel"><h2>Recent activity</h2><button className="btn" onClick={()=>go("Discover")}>Find jobs → Saved</button>
 {data.activity?.slice(0,8).map(a=><article key={a.at}><b>{a.event}</b><p>{time(a.at)}</p></article>)}</section></>}
 <section className="panel"><h2>{service}</h2><a href="#pricing">View launch prices →</a><p>Join the interest list to share {m.email} with the site owner for this service. No charge or commitment.</p><button className="btn" disabled={busy} onClick={()=>act("request",{service,add:!joined})}>{joined?"Leave list":"Join interest list"}</button></section></div></div>}</div>
}
