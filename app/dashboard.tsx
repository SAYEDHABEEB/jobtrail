"use client"
import {useState, type ReactNode} from "react"
import {BriefcaseBusiness, CalendarDays, Bell, Trophy, Video, Mail, Phone, MapPin, Laptop, Check, Plus, Building2, House, Monitor, CalendarPlus} from "lucide-react"
import {type Stage,type Job,type Event,type Meeting,agenda, stages, color, dateKey, fmt, shift, timeLabel, openJob, newJob} from "./model"
import {useTrail, Empty, Mark, More, Status, Select} from "./ui"

function Spark({jobs,tag,end}:{jobs:Job[],tag:string,end:string}){
  // Smooth daily activity with an exponentially weighted average, then plot the last 25 days.
  const counts=new Map<string,number>()
  for(const j of jobs) if(j.applied)counts.set(j.applied,(counts.get(j.applied)??0)+1)
  let average=0
  const activity=Array.from({length:39},(_,i)=>{
    const date=shift(end,i-38)
    average=.79*average+.21*(counts.get(date)??0)
    return average
  })
  const series=activity.slice(-25).map((v,i)=>.2*activity[i+13]+.60*v+.20*(activity[i+15]??v))
  const max=Math.max(...series,.01)
  const coords=series.map((v,i)=>[1+i*4.5,35-29*v/max])
  let d="M"+coords[0].join(",")
  for(let i=1;i<coords.length;i++){
    const [x,y]=coords[i], [px,py]=coords[i-1]
    const next=coords[i+1]||[x,y],before=coords[i-2]||[px,py]
    d+=" C"+(px+1.65)+","+(py+(y-before[1])/6)+" "+(x-1.65)+","+(y-(next[1]-py)/6)+" "+x+","+y
  }
  return <svg viewBox="0 0 110 42" className="spark" aria-hidden="true" preserveAspectRatio="none">
    <defs><linearGradient id={tag} x1="0" x2="0" y1="0" y2="1"><stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
    <path d={d+" V42 H1Z"} fill={"url(#"+tag+")"}/><path d={d} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
  </svg>
}
function Stats(){
  const {jobs,go,now}=useTrail()
  const cards=[
    {label:"Total applications",group:jobs.filter(j=>j.status!=="Saved"),icon:BriefcaseBusiness,tone:"green",click:()=>go("Applications",{status:"Submitted"})},
    {label:"Interviews",group:jobs.filter(j=>j.status==="Interview"),icon:CalendarDays,tone:"purple",click:()=>go("Applications",{status:"Interview"})},
    {label:"Follow-ups",group:jobs.filter(j=>j.follow&&openJob(j)),icon:Bell,tone:"orange",click:()=>go("Schedule",{follow:true})},
    {label:"Offers",group:jobs.filter(j=>j.status==="Offer"),icon:Trophy,tone:"blue",click:()=>go("Applications",{status:"Offer"})}
  ]
  return <div className="stats">{cards.map(({label,group,icon:Icon,tone,click})=><button key={label} className={"panel stat "+tone} onClick={click} title="The line shows the trend in application dates for this group over the last 25 days.">
    <div className="stat-top"><span className="ico"><Icon size={20}/></span>{label}</div>
    <div className="stat-value"><strong>{group.length}</strong><Spark jobs={group} tag={"spark-"+tone} end={dateKey(now)}/></div>
  </button>)}</div>
}
function Breakdown(){
  const {jobs,go}=useTrail()
  const [hover,setHover]=useState<Stage|null>(null)
  const total=jobs.length
  const list=stages.map(stage=>({stage,count:jobs.filter(j=>j.status===stage).length})).filter(({count})=>count>0)
  const selected=list.find(i=>i.stage===hover)
  // Distribute rounding differences so the percentages always add to 100.
  const rounded=list.map(({count})=>Math.floor(100*count/total))
  const parts=list.map(({count},i)=>({i,rem:(100*count)%total})).sort((a,b)=>b.rem-a.rem)
  for(const p of parts.slice(0,100-rounded.reduce((a,b)=>a+b,0)))rounded[p.i]++
  let offset=0
  return <section className="panel breakdown">
    <div className="section-head"><h2>Application pipeline</h2><button className="text-btn" onClick={()=>go("Pipeline")}>View pipeline</button></div>
    {total?<div className="segments">
      <div className="donut" onMouseLeave={()=>setHover(null)}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {list.map(({stage,count})=>{
            const length=100*count/total
            const start=offset; offset+=length
            const gap=list.length===1?0:Math.min(length*.3,.64)
            return <circle key={stage} cx="100" cy="100" r="84" pathLength="100" fill="none" stroke={color[stage]} strokeWidth={hover===stage?30:26}
              strokeDasharray={[length-gap,100-length+gap].join(" ")} strokeDashoffset={-start-gap/2} transform="rotate(-90 100 100)" style={{opacity:hover && hover!==stage?.52:1}}
              onMouseEnter={()=>setHover(stage)} onClick={()=>go("Applications",{status:stage})}/>
          })}
        </svg>
        <div className="donut-value"><strong>{selected?.count??total}</strong><span>{selected?.stage??"Total"}</span></div>
      </div>
      <div className="legend">{list.map(({stage,count},index)=><button key={stage} onClick={()=>go("Applications",{status:stage})} onMouseEnter={()=>setHover(stage)} onMouseLeave={()=>setHover(null)}>
        <i style={{background:color[stage]}}/><span>{stage}</span><b>{count}</b><small>{rounded[index]}%</small>
      </button>)}</div>
    </div>:<Empty title="No applications yet" text="Your pipeline will show how many jobs are at each stage."/>}
  </section>
}
export function meetingIcon(kind?:Meeting["kind"]){
  return !kind?Mail:kind==="Phone call"?Phone:kind==="In person"?MapPin:kind==="Online test"?Monitor:Video
}
function AgendaRow({event,compact=false}:{event:Event,compact?:boolean}){
  const {info,edit,now,update,busy,jobs}=useTrail()
  const {job,meeting,date}=event, Icon=meetingIcon(meeting?.kind)
  const overdue=date<dateKey(now)&&!meeting
  return <div className={"event"+(overdue?" overdue":"")}>
    <button className="event-open" onClick={()=>info(job)}>
      <span className="date-tile"><span>{fmt(date,"month")}</span><b>{Number(date.slice(-2))}</b></span>
      <span className="event-center">
        <strong>{job.company}{job.sample&&jobs.some(j=>!j.sample)&&<span className="muted"> · Sample</span>}{!compact&&<span className="muted"> · {job.title}</span>}</strong>
        <span className="event-line"><Icon size={15} className={meeting?"purple":"orange"}/>{meeting?meeting.round:"Follow-up"}{!compact&&meeting?" · "+meeting.kind:""}</span>
      </span>
      <span className="event-time">{meeting?timeLabel(meeting.at):overdue?"Overdue":date===dateKey(now)?"Today":"All day"}{!compact&&<small>{fmt(date,"long")}</small>}</span>
    </button>
    {!compact&&<div className="event-tools">{!meeting&&<button className="btn slim" disabled={busy} onClick={()=>update({...job,follow:""},"Follow-up completed")}><Check/>Done</button>}
      <button className="btn slim" onClick={()=>edit(job,"schedule")}>Edit</button></div>}
  </div>
}
function UpNext(){
  const {jobs,go,now}=useTrail()
  const events=agenda(jobs,now).filter(e=>!e.past).slice(0,3)
  return <section className="panel upcoming">
    <div className="section-head"><h2>Up next</h2><button className="text-btn" onClick={()=>go("Schedule")}>View schedule</button></div>
    {events.length?<div className="agenda">{events.map(event=><AgendaRow key={event.id} event={event} compact/>)}</div>:<Empty title="Your schedule is clear" text="Add an interview or follow-up to an application."/>}
  </section>
}
export function Schedule({follow}:{follow?:boolean}){
  const {jobs,now,edit}=useTrail()
  const [mode,setMode]=useState(follow?"Follow-ups":"Upcoming")
  const [id,setId]=useState("")
  const selectedJob=jobs.find(j=>j.id===id&&openJob(j))
  const all=agenda(jobs,now)
  const events=mode==="Past"?all.filter(e=>e.past).reverse():all.filter(e=>!e.past && (mode==="Upcoming"|| (mode==="Interviews"?!!e.meeting:!e.meeting)))
  return <section className="panel">
    <div className="toolbar">
      <div className="tabs">{["Upcoming","Interviews","Follow-ups","Past"].map(n=><button key={n} aria-pressed={mode===n} onClick={()=>setMode(n)}>{n}</button>)}</div>
      <div className="inline-input">
        <Select value={selectedJob?.id||""} aria-label="Choose application" onChange={e=>setId(e.target.value)}><option value="">Choose application</option>{jobs.filter(openJob).map(j=><option key={j.id} value={j.id}>{j.company} · {j.title}</option>)}</Select>
        <button className="btn" onClick={()=>selectedJob&&edit(selectedJob,"schedule")} disabled={!selectedJob}><CalendarPlus/>Schedule</button>
      </div>
    </div>
    <div className="full-agenda">
      <p className="hint">Times are shown in {Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_"," ")}. Open an entry to see notes and documents.</p>
      {events.map(e=><AgendaRow key={e.id} event={e}/>)}
      {!events.length&&<Empty title={mode==="Past"?"No past interviews":"Nothing scheduled here"} text={mode==="Past"?undefined:"Choose an application to add an interview or a follow-up date."}/>}
    </div>
  </section>
}
export function JobTable({list,children}:{list:Job[],children?:ReactNode}){
  const {info,data}=useTrail()
  const mixed=data.showSamples&&data.jobs.some(j=>!j.sample)
  return <>
    <div className="table-header table-grid"><span>Company</span><span>Role</span><span>Status</span><span>Work type</span><span>Applied on</span><span/></div>
    {list.map(job=>{
      const Icon=job.work==="Remote"?Laptop:job.work==="Hybrid"?House:Building2
      return <div key={job.id} className="table-row table-grid" onClick={()=>info(job)}>
        <button className="company" onClick={e=>{e.stopPropagation();info(job)}}><Mark job={job}/><span>{job.company}{mixed&&job.sample&&<small>Sample</small>}</span></button>
        <span className="job-title">{job.title}</span>
        <Status job={job}/>
        <span className="type"><Icon size={16}/>{job.work}</span>
        <span className="applied-date">{fmt(job.applied,"long")}</span><More job={job}/>
      </div>
    })}
    {!list.length&&children}
  </>
}
export default function Dashboard(){
  const {jobs,go,edit}=useTrail()
  const latest=[...jobs].sort((a,b)=>b.applied.localeCompare(a.applied)).slice(0,5)
  return <div className="dashboard">
    <Stats/>
    <div className="overview"><Breakdown/><UpNext/></div>
    <section className="panel recent">
      <div className="section-head"><h2>Recent applications</h2><button className="text-btn" onClick={()=>go("Applications")}>View all</button></div>
      <JobTable list={latest}><Empty title="Start tracking your search" action={<button className="btn" onClick={()=>edit(newJob())}><Plus/>Add application</button>}/></JobTable>
    </section>
  </div>
}
