"use client"
import {useState} from "react"
import {Calendar, Search, SlidersHorizontal, Plus, X, GripVertical, Link2, Pencil, CalendarDays, FileText, Trash2, BookOpen, BriefcaseBusiness} from "lucide-react"
import {type Job,type Role,type Stage,type Meeting,roles,workTypes,stages, color,kinds,fmt,shift,dateKey,localTime,timeLabel,newJob,openJob,uid} from "./model"
import {useTrail,type Filter,Checklist,Empty,Select,Status,Modal,Mark} from "./ui"
import {JobTable, meetingIcon} from "./dashboard"

const sorts=["Newest first","Oldest first","Company A–Z","Role A–Z","Next follow-up","Next interview","Status"]
function boardDate(job:Job,now:Date){
  const next=job.meetings.filter(m=>+new Date(m.at)>+now).sort((a,b)=>a.at.localeCompare(b.at))[0]
  if(next&&openJob(job))return "Interview · "+fmt(dateKey(new Date(next.at)))
  if(job.follow&&openJob(job))return "Follow-up · "+fmt(job.follow)
  return job.applied?fmt(job.applied):"No date"
}
export function Applications({role,filters,pipeline=false}:{role?:Role,filters:Filter,pipeline?:boolean}){
  const {jobs,go,now,info,change,edit}=useTrail()
  const [query,setQuery]=useState(""),[sort,setSort]=useState(sorts[0])
  const [status,setStatus]=useState(filters.status||"")
  const [track,setTrack]=useState(filters.role||role||"")
  const [work,setWork]=useState(""),[source,setSource]=useState("")
  const [follow,setFollow]=useState(false),[expanded,setExpanded]=useState(!!filters.status||!!filters.role)
  const [over,setOver]=useState("")
  const sources=Array.from(new Set(jobs.map(j=>j.source).filter(Boolean))).sort()
  const list=jobs.filter(j=>(!track||j.role===track)&&(!work||j.work===work)&&(!status||j.status===status||(status==="Submitted"&&j.status!=="Saved"))&&(!source||j.source===source)&&(!follow||(j.follow&&openJob(j)))&&
    [j.company,j.title,j.role,j.description,j.status,j.location,j.source,j.known,j.learn,j.notes,j.salary,j.work,j.prep].join(" ").toLowerCase().includes(query.toLowerCase().trim()))
  function sortKey(j:Job){
    if(sort===sorts[2])return j.company
    if(sort===sorts[3])return j.title
    if(sort===sorts[4])return (openJob(j)&&j.follow)||"~"
    if(sort===sorts[5])return (openJob(j)&&j.meetings.map(m=>m.at).filter(at=>+new Date(at)>=+now).sort()[0])||"~"
    if(sort===sorts[6])return String(stages.indexOf(j.status))
    return j.applied||(sort===sorts[0]?"":"~")
  }
  list.sort((a,b)=>sortKey(a).localeCompare(sortKey(b),"en",{sensitivity:"base"})*(sort===sorts[0]?-1:1))
  function reset(){
    setQuery("");setTrack(role||"");setStatus("");setWork("");setSource("");setFollow(false)
  }
  const numFilters=[!role&&track,status,work,source,follow].filter(Boolean).length
  const lanes=stages.filter(stage=>status?stage===status:(stage!=="Saved"&&stage!=="Withdrawn")||list.some(j=>j.status===stage))
  const empty=<Empty title={numFilters||query?"No matching applications":"No applications here yet"} text={numFilters||query?"Try another search or clear your filters.":undefined} action={numFilters||query?<button className="btn" onClick={reset}>Clear search and filters</button>:<button className="btn" onClick={()=>edit(newJob(role))}><Plus/>Add application</button>}/>
  return <div className="jobs-page">
    <section className="panel">
      <div className="toolbar">
        <label className="search"><Search size={18}/><input aria-label="Search applications" placeholder="Search companies, roles or notes" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="icon-btn" aria-label="Clear search" onClick={()=>setQuery("")}><X/></button>}</label>
        <div className="toolbar-actions">
          <button className={"btn "+(expanded||numFilters?"chosen":"")} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><SlidersHorizontal/>Filters{numFilters>0?" ("+numFilters+")":""}</button>
          <Select aria-label="Sort applications" value={sort} onChange={e=>setSort(e.target.value)}>{sorts.map(o=><option key={o}>{o}</option>)}</Select>
        </div>
      </div>
      {expanded&&<div className="filters">
        {!role&&<Select aria-label="Filter by role" value={track} onChange={e=>setTrack(e.target.value)}><option value="">All roles</option>{roles.map(r=><option key={r}>{r}</option>)}</Select>}
        <Select aria-label="Filter by status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="Submitted">All submitted</option>{stages.map(s=><option key={s}>{s}</option>)}</Select>
        <Select aria-label="Filter by work type" value={work} onChange={e=>setWork(e.target.value)}><option value="">All work types</option>{workTypes.map(w=><option key={w}>{w}</option>)}</Select>
        <Select aria-label="Filter by source" value={source} onChange={e=>setSource(e.target.value)}><option value="">All sources</option>{sources.map(s=><option key={s}>{s}</option>)}</Select>
        <label className="toggle"><input type="checkbox" checked={follow} onChange={e=>setFollow(e.target.checked)}/>Has follow-up</label>
        <button className="text-btn" onClick={reset}>Reset</button>
      </div>}
      {!pipeline&&<JobTable list={list}>{empty}</JobTable>}
      {pipeline&&!list.length&&empty}
      {list.length>0&&<div className="result-count">{list.length} {list.length===1?"application":"applications"}{!pipeline&&<button className="text-btn" onClick={()=>go("Pipeline",{role:track,status})}>View pipeline</button>}</div>}
    </section>
    {pipeline&&list.length>0&&<div className="board">
      {lanes.map(s=>{
        const group=list.filter(j=>j.status===s)
        return <section key={s} className={"lane "+(over===s?"over":"")} onDragOver={e=>{e.preventDefault();setOver(s)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOver("")}} onDrop={e=>{
          e.preventDefault();setOver("");const job=list.find(j=>j.id===e.dataTransfer.getData("text/plain"));if(job&&s!==job.status)change(job,s)
        }}>
          <div className="lane-title"><i style={{background:color[s]}}/>{s}<span>{group.length}</span><button className="icon-btn" aria-label={"Add to "+s} onClick={()=>edit({...newJob(track as Role||undefined),status:s,applied:s==="Saved"?"":dateKey()})}><Plus/></button></div>
          {group.map(j=><article key={j.id} draggable onDragStart={e=>e.dataTransfer.setData("text/plain",j.id)} onDragEnd={()=>setOver("")} className="panel board-card">
            <div className="between"><Mark job={j}/><GripVertical size={17}/></div>
            <button className="board-link" onClick={()=>info(j)}><strong>{j.company}</strong><span>{j.title}</span></button>
            <span className="hint">{j.work} {j.sample&&jobs.some(j=>!j.sample)?" · Sample":""}</span>
            <div className="board-date"><Calendar size={14}/>{boardDate(j,now)}</div>
            <div className="between"><Status job={j}/><button className="icon-btn" aria-label={"Edit "+j.company} onClick={()=>edit(j)}><Pencil size={15}/></button></div>
          </article>)}
          {!group.length&&<div className="lane-empty">No jobs here</div>}
        </section>
      })}
    </div>}
  </div>
}

type FormProps={initial:Job,section?:string,close:()=>void}
export function JobForm({initial,section="job",close}:FormProps){
  const {data,save,busy}=useTrail()
  const [j,setJ]=useState(initial), [tab,setTab]=useState(section)
  const [error,setError]=useState("")
  const [docInput,setDocInput]=useState("")
  const editing=data.jobs.some(job=>job.id===initial.id)
  const first=!editing&&!data.jobs.some(job=>!job.sample)&&data.showSamples&&data.jobs.some(job=>job.sample)
  function update(patch:Partial<Job>){setJ(v=>({...v,...patch}));setError("")}
  function field(label:string,key:"company"|"title"|"source"|"salary"|"location"|"link"|"applied"|"follow"|"description"|"notes"|"prep"|"known"|"learn",hint="",type="text",long=false){
    const shared={value:j[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>update({[key]:e.target.value}),placeholder:hint,maxLength:type==="area"||key==="link"?12000:300}
    return <label className={"field"+(long?" span":"")}>{label}{type==="area"?<textarea rows={3} {...shared}/>:<input type={type} {...shared}/>}</label>
  }
  function copySkills(){
    const split=(text:string)=>text.split(/[,\n]/).map(s=>s.trim()).filter(Boolean)
    const own=[...split(j.known),...split(j.learn)].map(s=>s.toLowerCase())
    const incoming=(names:string[])=>names.filter(n=>!own.includes(n.toLowerCase()))
    update({known:[...split(j.known),...incoming(data.known)].join(", "),learn:[...split(j.learn),...incoming(data.learn)].join(", ")})
  }
  function patchMeeting(id:string,patch:Partial<Meeting>){
    update({meetings:j.meetings.map(m=>m.id===id?{...m,...patch}:m)})
  }
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy)return
    const pending=docInput.trim()
    const job={...j,title:j.title.trim()||j.role,company:j.company.trim(),source:j.source.trim(),link:j.link.trim(),
      docs:pending?[...j.docs,{name:pending,id:uid(),done:false}]:j.docs}
    if(!job.company){e.currentTarget.querySelector(".form-scroll")?.scrollTo(0,0);setTab("job");setError("Enter a company name.");return}
    if(job.link&&!safeLink(job.link)){e.currentTarget.querySelector(".form-scroll")?.scrollTo(0,0);setTab("job");setError("Enter a job link that starts with https:// or http://.");return}
    if(job.meetings.some(m=>!m.at||!m.round.trim())){setTab("schedule");setError("Enter the date, time and name for each interview.");return}
    const jobs=editing?data.jobs.map(o=>o.id===job.id?job:o):[job,...data.jobs]
    if(await save({jobs,showSamples:first?false:data.showSamples},editing?"Application saved":first?"Application added. Samples hidden.":"Application added"))close()
  }
  const tabs=[["job","Job details",BriefcaseBusiness],["schedule","Schedule",CalendarDays],["prep","Preparation",BookOpen],["notes","Notes",FileText]] as const
  return <Modal wide title={(editing?"Edit application":"Add application")+(initial.sample?" · Sample":"")} onClose={close}>
    <form onSubmit={submit} noValidate>
      <div className="tabs form-tabs">{tabs.map(([key,label,Icon])=><button key={key} type="button" aria-pressed={tab===key} onClick={()=>{setTab(key);setError("")}}><Icon size={16}/>{label}</button>)}</div>
      <div className="form-scroll" key={tab+"-scroll"} data-active={tab}>
        {error&&<p role="alert" className="error">{error}</p>}
        {tab==="job"&&<div className="fields">
          {field("Company *","company","Company name")}
          <label className="field">Role view<Select value={j.role} onChange={e=>update({role:e.target.value as Role})}>{roles.map(r=><option key={r}>{r}</option>)}</Select></label>
          {field("Job title","title",j.role)}
          <label className="field">Status<Select value={j.status} onChange={e=>{
            const status=e.target.value as Stage
            update({status,applied:status==="Saved"?"":j.status==="Saved"&&!j.applied?dateKey():j.applied})
          }}>{stages.map(s=><option key={s}>{s}</option>)}</Select></label>
          {field("Application date","applied","","date")}
          {field("Follow-up date","follow","","date")}
          <label className="field">Work type<Select value={j.work} onChange={e=>update({work:e.target.value as Job["work"]})}>{workTypes.map(w=><option key={w}>{w}</option>)}</Select></label>
          {field("Salary or stipend","salary","e.g. ₹20,000 per month")}
          {field("Location","location","City or time zone")}
          {field("Source website","source","e.g. LinkedIn")}
          {field("Job link","link","https://…","url",true)}
          {field("Company and role details","description","What does the company do? What will you work on?","area",true)}
        </div>}
        {tab==="schedule"&&<div className="stack">
          {field("Follow-up date","follow","","date")}
          {!openJob(j)&&<p className="hint">This application is closed. Change its status to show it on your upcoming schedule.</p>}
          <div className="between"><h3>Interviews</h3><button type="button" className="btn slim" onClick={()=>{
            const meet={id:uid(),at:new Date(shift(dateKey(),1)+"T10:00").toISOString(),round:"Interview",kind:"Video call" as const,place:""}
            update({meetings:[...j.meetings,meet],status:["Applied","Saved","Screening"].includes(j.status)?"Interview":j.status})
          }}><Plus/>Add interview</button></div>
          <p className="hint">Times use {Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_"," ")}. Adding an interview moves a saved, applied or screening job to Interview.</p>
          {j.meetings.map((m,i)=><div key={m.id} className="meeting-form fields">
            <div className="between span"><strong>Interview {i+1}</strong><button type="button" className="text-btn danger-text" onClick={()=>update({meetings:j.meetings.filter(a=>a.id!==m.id)})}>Remove</button></div>
            <label className="field">Round name<input maxLength={300} value={m.round} placeholder="Technical interview" onChange={e=>patchMeeting(m.id,{round:e.target.value})}/></label>
            <label className="field">Date and time<input type="datetime-local" value={m.at?localTime(m.at):""} onChange={e=>patchMeeting(m.id,{at:e.target.value?new Date(e.target.value).toISOString():""})}/></label>
            <label className="field">Format<Select value={m.kind} onChange={e=>patchMeeting(m.id,{kind:e.target.value as Meeting["kind"]})}>{kinds.map(k=><option key={k}>{k}</option>)}</Select></label>
            <label className="field">Meeting link or location<input value={m.place} maxLength={12000} onChange={e=>patchMeeting(m.id,{place:e.target.value})}/></label>
          </div>)}
        </div>}
        {tab==="prep"&&<div className="stack">
          {field("Preparation notes","prep","What should you review or practice?","area",true)}
          <div className="fields">
            {field("Skills I know","known","Skills you can explain or show","area")}
            {field("Skills to learn","learn","e.g. React, TypeScript","area")}
          </div>
          {(data.known.length+data.learn.length>0)&&<button type="button" className="text-btn" onClick={copySkills}>Add skills from My skills</button>}
          <h3>Required documents</h3>
          <Checklist draft={{value:docInput,set:setDocInput}} items={j.docs} setItems={docs=>update({docs})}/>
          <button type="button" className="text-btn" onClick={()=>update({docs:[...j.docs,...data.docs.filter(d=>!j.docs.some(v=>v.name===d.name)).map(d=>({...d,id:uid(),done:false}))]})}>Use my document checklist</button>
        </div>}
        {tab==="notes"&&<div className="stack">{field("Next steps or reason for rejection","notes","What happened? What should you do next?","area",true)}<p className="hint">Use Schedule to set a follow-up date or add another interview.</p></div>}
      </div>
      <div className="modal-foot">{first&&<span className="hint">Adding your first job hides samples.</span>}<button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" disabled={busy}>{busy?"Saving…":editing?"Save changes":"Add application"}</button></div>
    </form>
  </Modal>
}
function safeLink(value:string){
  try{return ["https:","http:"].includes(new URL(value).protocol)}catch{return false}
}
function LinkText({text}:{text:string}){
  return safeLink(text)?<a href={text} target="_blank" rel="noreferrer">{text}</a>:<>{text}</>
}
export function Details({job:j,close}:{job:Job,close:()=>void}){
  const {edit,update,remove,busy}=useTrail()
  return <Modal wide onClose={close} title={"Application details"+(j.sample?" · Sample":"")} footer={<>
    <button disabled={busy} className="icon-btn danger-text left-button" aria-label="Delete application" onClick={()=>remove(j)}><Trash2 size={19}/></button>
    <button className="btn" onClick={close}>Close</button><button className="btn primary" disabled={busy} onClick={()=>edit(j)}><Pencil/>Edit application</button>
  </>}>
    <div className="form-scroll detail-content">
      <div className="detail-top"><Mark job={j}/><div><h2>{j.company}</h2><p>{j.title}</p></div><Status job={j}/></div>
      <dl className="detail-grid">{[["Role view",j.role],["Work type",[j.work,j.location].filter(Boolean).join(" · ")],["Applied on",fmt(j.applied,"long")],["Follow-up date",fmt(j.follow,"long")],["Source website",j.source],["Salary or stipend",j.salary]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"—"}</dd></div>)}</dl>
      {j.link&&<div className="job-link"><Link2 size={18}/>{j.sample&&j.link.startsWith("https://example.com/")?"Example link · "+j.link:<LinkText text={j.link}/>}</div>}
      {j.description&&<div><h3>Company and role details</h3><p>{j.description}</p></div>}
      <div>
        <div className="between"><h3>Interview schedule</h3><button className="text-btn" onClick={()=>edit(j,"schedule")}>Edit schedule</button></div>
        {!j.meetings.length&&<p className="muted">No interview scheduled.</p>}
        {[...j.meetings].sort((a,b)=>a.at.localeCompare(b.at)).map(m=>{
          const Icon=meetingIcon(m.kind)
          return <div className="meet-detail" key={m.id}><Icon size={19}/><div><strong>{m.round}</strong> · {m.kind}<p>{fmt(dateKey(new Date(m.at)),"long")} at {timeLabel(m.at)} (local time)</p>{m.place&&<LinkText text={m.place}/>}</div></div>
        })}
      </div>
      <div><div className="between"><h3>Preparation notes</h3><button className="text-btn" onClick={()=>edit(j,"prep")}>Edit preparation</button></div><p>{j.prep||"No notes yet."}</p></div>
      {(j.known||j.learn)&&<div className="fields"><div><h3>Skills I know</h3><p>{j.known||"—"}</p></div><div><h3>Skills to learn</h3><p>{j.learn||"—"}</p></div></div>}
      <div><h3>Required documents</h3><Checklist items={j.docs} setItems={docs=>update({...j,docs})} editable={false}/></div>
      <div><div className="between"><h3>Next steps or reason for rejection</h3><button className="text-btn" onClick={()=>edit(j,"notes")}>Edit notes</button></div><p>{j.notes||"No notes yet."}</p></div>
    </div>
  </Modal>
}
