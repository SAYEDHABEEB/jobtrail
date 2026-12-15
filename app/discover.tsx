"use client"
import {Direct} from "./hub/panel"
import {useState,useMemo,useEffect,useRef} from "react"
import {Bookmark,BookmarkCheck,Search,MapPin,UserRound,ClipboardPaste,RefreshCw,BriefcaseBusiness,Mail,Globe,FileText,BookOpen,ShieldAlert,Check,X,LoaderCircle,CalendarDays,GraduationCap,ChevronDown,NotebookPen} from "lucide-react"
import {asJob,asOpening,findSaved,skillMatch,rank,type Opening,type BoardResult,urlKey} from "./discovery"
import {featured} from "./featured"
import {Empty,Select,useTrail} from "./ui"
import {roles,fmt,workTypes} from "./model"
import {lessonFor} from "./academy/catalog"
import {Practice} from "./practice"
import {ImportPost,Review,Profile,Batch} from "./assistant"

function CompanyIcon({o}:{o:Opening}){
  const colors=["#3d57b7","#006d60","#914166","#7649b1","#09558b","#bf5534"]
  const name=o.company.split(/[\s.]/).filter(Boolean)
  const key=[...o.company].reduce((t,l)=>t+l.charCodeAt(0),0)
  return <span className="jt-logo" aria-hidden="true" style={{background:colors[key%colors.length]}}>{name.length>1?(name[0][0]+name[1][0]).toUpperCase():o.company.slice(0,1).toUpperCase()}</span>
}
let latest:BoardResult|undefined
export default function Discover({initialRole=""}:{initialRole?:string}){
  const {data,busy,save,info,go,now,guest,requestSignIn}=useTrail()
  const [feed,setFeed]=useState<BoardResult|undefined>(guest?undefined:latest)
  const [loading,setLoading]=useState(!guest&&!latest),[error,fail]=useState(false)
  const [request,refresh]=useState(0)
  const [filter,f]=useState({tab:"All",role:initialRole,work:"",text:"",route:"",sort:"Recommended"})
  const [selection,select]=useState("")
  const [limit,more]=useState(24)
  const [panel,open]=useState("")
  const [mobile,show]=useState(false)
  const [sources,showSources]=useState(false)
  const [unread,setUnread]=useState<string[]>([])
  const detail=useRef<HTMLDivElement>(null)
  const listRef=useRef<HTMLDivElement>(null)
  const {tab,work,role,text,route,sort}=filter
  useEffect(()=>{
    if(guest)return
    let active=true
    const controller=new AbortController()
    async function read(){
      setLoading(true);fail(false)
      try{
        const result=await fetch("/api/openings",{cache:"no-store",signal:controller.signal})
        if(!result.ok)throw Error()
        const value=await result.json() as BoardResult
        if(!active)return
        if(!value.sources){
          const fresh=await import("./boards").then(b=>b.getOpenings()).catch(()=>null)
          if(!active)return
          if(fresh?.sources)Object.assign(value,{...fresh,openings:[...value.openings,...fresh.openings]})
          else fail(true)
        }
        if(value.sources||value.openings.length){
          try{
            const old:string[]|null=JSON.parse(localStorage.getItem("jobtrail-seen-1")||"null")
            const keys=value.openings.map(o=>o.id)
            if(old)setUnread(keys.filter(k=>!old.includes(k)))
            localStorage.setItem("jobtrail-seen-1",JSON.stringify([...new Set([...keys,...old||[]])].slice(0,1000)))
          }catch{}
          latest=value;setFeed(value)
        }else{fail(true)}
      }catch{if(active)fail(true)}
      finally{if(active)setLoading(false)}
    }
    read();return()=>{active=false;controller.abort()}
  },[request,guest])
  const active=useMemo(()=>{
    const seen=new Set((feed?.openings||[]).map(o=>o.id))
    const live=feed?.openings||[]
    const links=featured.filter(o=>!seen.has(o.id)&&!(o.id.startsWith("greenhouse-enterpret-")&&feed?.boards.includes("enterpret"))&&+now-Date.parse(o.checked!)<45*86400000)
    const all=[...links,...live]
    const saved=data.jobs.filter(j=>!j.sample&&j.status==="Saved")
    const tracked=saved.map(j=>all.find(o=>o.id===j.listingId)||asOpening(j))
    const unseen=all.filter(o=>{const job=findSaved(data.jobs,o);return !job||job.status==="Saved"})
    return {all:unseen,saved:tracked}
  },[data,feed,now])
  const results=useMemo(()=>{
    const items=tab==="Saved"?active.saved:active.all
    const q=text.trim().toLowerCase()
    return items.filter(o=>(!role||o.role===role)&&(!work||o.work===work)&&
        (tab==="All"||tab==="Saved"||tab==="Internships"&&o.type==="Internship"||tab==="Jobs"&&o.type==="Job")&&
        (!route||(route==="Email"?!!o.contact:!o.contact))&&
        (!q||[o.company,o.title,o.location,o.work,o.role,...o.skills].join(" ").toLowerCase().includes(q)))
      .sort((a,b)=> sort==="Newest"?(b.date||"").localeCompare(a.date||""):sort==="Company"?a.company.localeCompare(b.company):rank(b,data)-rank(a,data))
  },[filter,active,data])
  const current=results.find(o=>o.id===selection)||results[0]
  const job=current&&findSaved(data.jobs,current)
  const score=current&&skillMatch(current,data)
  const clear=()=>{f({tab:"All",role:"",text:"",work:"",route:"",sort:"Recommended"});select("");show(false);more(24)}
  function set(fields:Partial<typeof filter>){f({...filter,...fields});select("");more(24);show(false)}
  async function bookmark(o:Opening){
    if(guest){requestSignIn();return}
    const exists=findSaved(data.jobs,o)
    if(exists){info(exists);return}
    if(await save({jobs:[asJob(o,data),...data.jobs],showSamples:false},"Saved to your tracker"))select(o.id)
  }
  const ready=active.saved.filter(o=>o.contact&&!o.warning)
  const tags=["All","Internships","Jobs","Saved"]
  const comparison=!!data.known.length
  function pick(id:string){
    select(id);show(true)
    if(window.matchMedia("(max-width: 780px)").matches)requestAnimationFrame(()=>detail.current?.scrollIntoView({block:"start"}))
    else if(detail.current)detail.current.scrollTop=0
  }
  const profile=()=>guest?requestSignIn():open("profile")
  const lesson=current&&lessonFor(current.role,current.skills.filter(s=>!score?.match.includes(s)))
  const newCount=active.all.filter(o=>unread.includes(o.id)).length
  return <section className="jt">
    <div className="jt-heading">
      <div><h1>Find opportunities</h1><p>Explore jobs and internships in India and remote roles open worldwide.</p></div>
      <div className="jt-row"><button className="btn" onClick={()=>guest?requestSignIn():open("import")}><ClipboardPaste/>Import post</button>
        <button className="btn primary" onClick={profile}><UserRound/>{data.profile||comparison?"Edit profile":"Set up profile"}</button></div>
    </div>
    <div className="jt-search panel">
      <div className="search"><Search size={18}/><input aria-label="Search opportunities" value={text} placeholder="Search roles, skills or cities" onChange={e=>set({text:e.target.value})}/>{text&&<button className="icon-btn" aria-label="Clear search" onClick={()=>set({text:""})}><X size={16}/></button>}</div>
      <Select aria-label="Role" value={role} onChange={e=>set({role:e.target.value})}><option value="">All roles</option>{roles.map(r=><option key={r}>{r}</option>)}</Select>
      <Select aria-label="Work style" value={work} onChange={e=>set({work:e.target.value})}><option value="">All work styles</option>{workTypes.map(r=><option key={r}>{r}</option>)}</Select>
      <Select aria-label="Application method" value={route} onChange={e=>set({route:e.target.value})}><option value="">Any method</option><option value="Email">Email</option><option value="Form">Employer site</option></Select>
    </div>
    <div className="jt-tabs">
      <div>{tags.map(t=><button key={t} onClick={()=>guest&&t==="Saved"?requestSignIn():set({tab:t})} aria-pressed={t===tab}>{t==="Saved"&&<Bookmark size={15}/>}{t}{t==="Saved"&&<span>{active.saved.length}</span>}</button>)}</div>
      <div className="jt-row"><button className="jt-source" aria-expanded={sources} onClick={()=>showSources(!sources)}>
        {guest?"Featured links":loading?<><LoaderCircle className="loader" size={15}/>Checking feeds</>:error?<>{feed?"Last refresh failed":"Employer links"}</>:<>Sources · {feed?.sources||0} feeds</>}<ChevronDown size={16}/></button>
        {!guest&&<button className="icon-btn" disabled={loading} aria-label="Refresh openings" title="Refresh openings" onClick={()=>refresh(request+1)}><RefreshCw size={17}/></button>}</div>
    </div>
    {(sources||error||newCount>0)&&<div className="jt-info">
      {newCount>0&&<b>{newCount} new {newCount===1?"opening":"openings"} since your last visit. </b>}
      {error&&(feed?"Showing available JobTrail posts, cached roles and dated links. Confirm availability before applying.":"Live feeds unavailable. Showing dated links from employer sites.")}
      {sources&&<p>{feed?feed.sources+" of "+feed.total+" employer feeds responded at "+new Date(feed.checkedAt).toLocaleString()+". ":""}We check public Ashby, Greenhouse and Lever feeds when signed in. Results may be cached for 15 minutes. Dated links were collected separately. Check availability and eligibility on the original post. No listing is a guarantee of hiring.</p>}
    </div>}
    {tab==="Saved"&&ready.length>0&&<div className="jt-batch"><p><b>{ready.length} saved {ready.length===1?"role accepts":"roles accept"} email.</b> Prepare up to five drafts together.</p><button className="btn slim" onClick={()=>open("batch")}><Mail/>Prepare drafts</button></div>}
    <div className="jt-split" ref={listRef}>
      <div className={"jt-list "+(mobile&&current?"jt-mobile-hide":"")}>
        <div className="jt-results"><b>{results.length} {results.length===1?"opportunity":"opportunities"}</b>
          <Select value={sort} aria-label="Sort opportunities" onChange={e=>set({sort:e.target.value})}><option>Recommended</option><option>Newest</option><option>Company</option></Select>
        </div>
        {results.length===0&&<div className="panel"><Empty title={tab==="Saved"?"No saved matches":"No matches"} text="Try a different filter or import a hiring post." action={<button className="btn" onClick={clear}>Show all roles</button>}/></div>}
        {results.slice(0,limit).map(o=>{
          const saved=findSaved(data.jobs,o), matched=skillMatch(o,data).match.length
          return <div className={"jt-card panel "+(current.id===o.id?"selected":"")} key={o.id}>
            <button className="jt-pick" aria-pressed={current.id===o.id} onClick={()=>pick(o.id)}>
              <span className="jt-company"><CompanyIcon o={o}/><span><strong>{o.title}</strong><span>{o.company}</span></span></span>
              <span className="jt-location"><MapPin size={15}/>{o.work!=="Unspecified"?o.work+" · ":""}{o.location||"Location not listed"}</span>
              <span className="jt-meta"><span className={o.type==="Job"?"job":"intern"}>{o.type}</span>
                {unread.includes(o.id)&&<span className="new">New</span>}
                {o.warning?<span>Check post</span>:comparison&&o.skills.length?<span>{matched}/{o.skills.length} skills</span>:o.contact?<span><Mail size={14}/>Email</span>:<span><Globe size={14}/>Employer site</span>}
              </span>
            </button>
            <button className={"icon-btn jt-bookmark "+(saved?"saved":"")} aria-label={(saved?"View saved ":"Save ")+o.title+" at "+o.company} title={saved?"View in tracker":"Save role"} disabled={busy} onClick={()=>bookmark(o)}>{saved?<BookmarkCheck size={20}/>:<Bookmark size={20}/>}</button>
          </div>
        })}
        {limit<results.length&&<button className="btn" onClick={()=>more(limit+24)}>Show more roles</button>}
      </div>
      {current&&<div ref={detail} className={"jt-detail panel "+(!mobile?"jt-mobile-hide":"")} key={current.id}>
        <button className="text-btn jt-back" onClick={()=>{show(false);requestAnimationFrame(()=>listRef.current?.scrollIntoView())}}>All results</button>
        <div className="jt-intro">
          <div className="jt-company"><CompanyIcon o={current}/><div><h2>{current.title}</h2><span>{current.company}</span></div></div>
          <div className="jt-facts">
            <span><MapPin/>{current.location||"Location not listed"}</span>
            {current.work!=="Unspecified"&&<span><BriefcaseBusiness/>{current.work}</span>}
            <span><GraduationCap/>{current.type}</span>
            {current.date&&<span><CalendarDays/>{fmt(current.date,"long")}</span>}
          </div>
          {current.salary&&<strong className="jt-pay">{current.salary}</strong>}
          <div className="jt-row">
            <button className="btn primary" disabled={!!current.warning} onClick={()=>{if(guest){requestSignIn();return}select(current.id);open("apply")}}><FileText/>{current.domain?"Review & apply":job?.draft?"Resume draft":current.contact?"Prepare email":"Prepare application"}</button>
            <button className="btn" disabled={busy} onClick={()=>bookmark(current)}>{job?<BookmarkCheck/>:<Bookmark/>}{job?"View saved":"Save"}</button>
          </div>
        </div>
        <div className="jt-section">
          {current.warning&&<p className="jt-risk"><ShieldAlert size={18}/>{current.warning}</p>}
          <h3>About the role</h3>
          <p className="jt-desc">{current.description||"Open the original listing for details and application requirements."}</p>
          <div className="jt-source-line">{urlKey(current.link)?<a href={current.link} target="_blank" rel="noreferrer"><Globe size={15}/>{current.source}</a>:<span>{current.source}</span>}<span>{current.checked?"Collected "+fmt(current.checked,"long"):current.source==="Imported post"?"Added by you":current.date?"Listed "+fmt(current.date,"long"):tab==="Saved"?"Saved role":"Employer feed"}</span></div>
          <div className="jt-fit">
            <div className="between"><h3>Skill match</h3><button className="text-btn" onClick={profile}>{comparison?"Edit skills":"Add skills"}</button></div>
            <p className="hint">{!current.skills.length?"No skill keywords found. Review the original description.":comparison?score.match.length+" of "+current.skills.length+" listed skills are in your profile.":"Add your skills or résumé to see which ones match."}</p>
            <div className="jt-chips">{current.skills.map(s=><span className={score.match.includes(s)?"matched":""} key={s}>{score.match.includes(s)&&<Check size={14}/>}{s}</span>)}</div>
            {lesson&&<a className="jt-class" href={lesson.href}><GraduationCap size={18}/>{lesson.title}</a>}
          </div>
          <div className="jt-row"><button className="btn slim" onClick={()=>{select(current.id);open("learn")}}><BookOpen/>Quick practice</button><button className="text-btn" onClick={()=>go("Interview prep")}><NotebookPen/>Interview prep</button></div>
          <p className="hint jt-caution">Check the employer’s page before applying. Never pay an application fee.</p>
        </div>
      </div>}
    </div>
    {panel==="batch"&&<Batch openings={ready} close={()=>open("")}/>}
    {panel==="profile"&&<Profile close={()=>open("")}/>}
    {panel==="import"&&<ImportPost close={()=>open("")} pick={o=>{clear();f(v=>({...v,tab:"Saved"}));pick(o.id)}}/>}
    {panel==="learn"&&current&&<Practice opening={current} close={()=>open("")}/>}
    {panel==="apply"&&current&&(current.domain?<Direct o={current} close={()=>open("")}/>:<Review key={current.id} opening={current} close={()=>open("")}/>)}
  </section>
}
