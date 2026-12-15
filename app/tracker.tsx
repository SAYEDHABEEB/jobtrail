"use client"
import {useState,useEffect,useRef} from "react"
import {loadTracker,signInForPage,type SessionLinks} from "./session"
import Courses from "./academy/courses"
import Discover from "./discover"
import Hub from "./hub/panel"
import {withFollowups} from "./hub/rules"
import Pricing from "./hub/pricing"
import {Tags,Zap,Building2,LockKeyhole,LogIn,LogOut,BookOpen,Compass,LayoutDashboard, BriefcaseBusiness, Kanban, CalendarDays, GraduationCap, Plus, Database, ChevronDown, Check, X, Menu, LoaderCircle, Trash2, Eye, EyeOff, MessageSquareText, FolderOpen} from "lucide-react"
import {type Job,type Data,type Stage,roles,newJob,dateKey,fmt} from "./model"
import {type Page,type Confirm,type Filter,TrailContext, Pop,RoleIcon,Modal} from "./ui"
import Dashboard,{Schedule} from "./dashboard"
import {Applications,Details,JobForm} from "./jobs"
import {Preparation,Skills,Documents} from "./prep"

const mainNav=[["Courses",BookOpen],["Discover",Compass],["Automation",Zap],["Employers",Building2],["Pricing",Tags],["Dashboard",LayoutDashboard],["Applications",BriefcaseBusiness],["Pipeline",Kanban],["Schedule",CalendarDays]] as const
const prepNav=[["Interview prep",MessageSquareText],["Documents",FolderOpen],["My skills",GraduationCap]] as const
const pages:Page[]=[...mainNav.map(([name])=>name),...roles,...prepNav.map(([name])=>name)]
const slug=(s:string)=>s.toLowerCase().replaceAll(" ","-")
function getPage(){return pages.find(s=>slug(s)===location.hash.slice(1).split("/")[0])||"Courses"}
function Nav({page,go}:{page:Page,go:(p:Page)=>void}){
  function link(name:Page,icon:React.ReactNode){
    return <a key={name} href={"#"+slug(name)} aria-current={page===name?"page":undefined} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();go(name)}}>{icon}{name==="Discover"?"Find jobs":name}</a>
  }
  return <nav aria-label="Job tracker">
    <div className="nav-group">{mainNav.slice(0,5).map(([name,Icon])=>link(name,<Icon/>))}</div>
    <div className="nav-group"><h2>Job tracker</h2>{mainNav.slice(5).map(([name,Icon])=>link(name,<Icon/>))}
      <details className="role-views" open={roles.some(r=>r===page)||undefined}><summary><BriefcaseBusiness/>By role<ChevronDown/></summary>{roles.map(r=>link(r,<RoleIcon role={r}/>))}</details></div>
    <div className="nav-group"><h2>Preparation</h2>{prepNav.map(([name,Icon])=>link(name,<Icon/>))}</div>
  </nav>
}
function Intro({page,now}:{page:Page,now:Date}){
  if(page==="Dashboard")return <p><CalendarDays size={16}/>{fmt(dateKey(now),"full")}</p>
  const hints:Partial<Record<Page,string>>={
    Applications:"Search all your jobs and update their status.",
    Schedule:"Plan your interviews and keep track of follow-ups.",
    Pipeline:"Drag a card or use its status menu to move a job.",
    "Interview prep":"Review answers and practice one question at a time.",
    Documents:"Keep track of what you need for each interview.",
    "My skills":"Keep an honest list of what you know and what you want to learn."
  }
  return <p>{hints[page]||"Applications in this role view."}</p>
}
export default function Tracker({signedIn,signInPath,signOutPath}:SessionLinks){
  const [guest,setGuest]=useState(!signedIn)
  const [needsSignIn,showSignIn]=useState(false)
  const requestSignIn=()=>showSignIn(true)
  const [expired,setExpired]=useState(false)
  const [data,setData]=useState<Data>()
  const revision=useRef(0)
  const [failure,setFailure]=useState("")
  const [page,setPage]=useState<Page>("Courses")
  const [cv,setCV]=useState<File|null>(null)
  const [filters,setFilters]=useState<Filter>({})
  const [version,setVersion]=useState(0)
  const [menu,setMenu]=useState(false)
  const [editing,setEditing]=useState<{job:Job,section?:string}>()
  const [view,setView]=useState("")
  const [confirm,setConfirm]=useState<Confirm>()
  const [busy,setBusy]=useState(false), writing=useRef(false)
  const [now,setNow]=useState<Date>()
  const [toast,setToast]=useState("")
  const [error,setError]=useState("")
  const [conflict,setConflict]=useState(false)
  useEffect(()=>{
    let active=true
    function route(){
      window.scrollTo(0,0)
      setPage(getPage());setFilters({});setVersion(v=>v+1);setMenu(false);setView("");setEditing(undefined);setConfirm(undefined)
    }
    route(); setNow(new Date())
    const controller=new AbortController()
    const timer=window.setTimeout(()=>controller.abort(),15000)
    loadTracker(signedIn,controller.signal).then(result=>{
      if(!active)return
      revision.current=result.revision
      setGuest(result.guest)
      setData(result.data)
    }).catch(error=>{
      if(!active)return
      if(controller.signal.aborted)setFailure("The tracker took too long to respond. Please try again.")
      else if(error instanceof TypeError)setFailure("Unable to reach the tracker. Check your connection and try again.")
      else if(error instanceof SyntaxError)setFailure("The tracker returned an unexpected response. Please try again.")
      else setFailure(error instanceof Error?error.message:"The tracker is temporarily unavailable.")
    }).finally(()=>clearTimeout(timer))
    window.addEventListener("popstate",route)
    const interval=setInterval(()=>setNow(new Date()),30000)
    return ()=>{active=false;clearTimeout(timer);controller.abort();clearInterval(interval);window.removeEventListener("popstate",route)}
  },[signedIn])
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(""),2750);return()=>clearTimeout(id)},[toast])
  const attempt=useRef(0)
  async function run(args:Record<string,unknown>){
    if(guest||writing.current)return false
    writing.current=true;setBusy(true)
    try{
      const res=await fetch("/api/apply",{method:"POST",headers:{"Content-Type":"application/json","x-jobtrail":"1"},body:JSON.stringify({...args,revision:revision.current})})
      const value=await res.json() as {revision:number,data:Data,message:string,error?:string}
      if(!res.ok){setError(value.error||"Reload and check your activity.");return false}
      revision.current=value.revision;setData(value.data);setToast(value.message);return true
    }catch{setError("Connection lost. Reload to check your activity before retrying.");return false}
    finally{writing.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!data?.rules?.enabled||guest||!now||document.hidden||writing.current||editing||view||error||document.querySelector('[role=dialog]'))return
    if(Date.now()-Math.max(attempt.current,Date.parse(data.activity?.[0]?.at||"")||0)<900000)return
    attempt.current=Date.now();void run({mode:"scan"})
  },[now,data,guest])
  const signInUrl=signInForPage(signInPath,now?location.hash:"")
  const signInLink=<a className="btn primary" href={signInUrl} target="_top"><LogIn/>Sign in with ChatGPT</a>
  if(!data||!now)return <div className="loading"><img width="44" src="/favicon.svg" alt="JobTrail"/>{failure?<><p role="alert">{failure}</p><button className="btn" onClick={()=>location.reload()}>Try again</button>{signInLink}</>:<LoaderCircle className="loader"/>}</div>
  const jobs=data.jobs.filter(j=>data.showSamples||!j.sample)
  const samples=data.jobs.filter(j=>j.sample).length
  const activeJob=data.jobs.find(j=>j.id===view)
  const role=roles.find(r=>r===page)
  async function save(fields:Partial<Data>,message=""){
    if(guest){
      // Practice stays in memory. Never write a guest record or mix it into an account.
      if(fields.learning&&Object.keys(fields).length===1){
        setData(current=>current&&({...current,learning:fields.learning}))
        if(message)setToast("Kept for this visit only")
        return true
      }
      requestSignIn()
      return false
    }
    if(writing.current)return false
    writing.current=true;setBusy(true)
    try{
      const next=withFollowups({...data!,...fields},data!.jobs,dateKey())
      const res=await fetch("/api/tracker",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:revision.current,data:next})})
      setExpired(res.status===401)
      setConflict(res.status===409)
      if(res.status===401){
        setError("Your sign-in expired. Copy any unsaved work before signing in again.")
        return false
      }
      const result=await res.json() as {revision:number, data?:Data, error?:string}
      if(!res.ok){setError(result.error||"Could not save changes. Please try again.");return false}
      revision.current=result.revision;setData(next)
      if(message)setToast(message)
      return true
    }catch{setError("Could not save changes. Check your connection and try again.");return false}
    finally{setBusy(false);writing.current=false}
  }
  function update(job:Job,message?:string){
    return save({jobs:data!.jobs.map(j=>j.id===job.id?job:j)},message)
  }
  function change(job:Job,status:Stage){
    if(job.status===status)return
    update({...job,status,applied:status==="Saved"?"":job.status==="Saved"&&!job.applied?dateKey():job.applied},"Status changed to "+status)
  }
  function edit(job:Job,section?:string){setView("");setEditing({job,section})}
  function remove(job:Job){
    setConfirm({title:"Delete application?",description:"This removes the "+job.title+" application at "+job.company+" and its interviews and notes.",label:"Delete",action:async()=>{
      const ok=await save({jobs:data!.jobs.filter(j=>j.id!==job.id)},"Application deleted")
      if(ok)setView("")
      return ok
    }})
  }
  function go(p:Page,filters:Filter={}){
    if(p!==page||location.hash!=="#"+slug(p))window.history.pushState(null,"","#"+slug(p))
    setPage(p);setFilters(filters);setVersion(v=>v+1);setMenu(false);setView("");setEditing(undefined);window.scrollTo(0,0)
  }
  const showData=!!samples && !prepNav.some(([n])=>n===page)
  const protectedPage=guest&&page!=="Pricing"&&page!=="Courses"&&page!=="Discover"
  return <TrailContext.Provider value={{run,guest,requestSignIn,jobs,data,now,busy,cv,setCV,save,go,update,edit,remove,ask:setConfirm,info:job=>setView(job.id),change}}>
    <div className="app">
      <aside className="sidebar">
        <a className="brand" href="#courses" onClick={e=>{e.preventDefault();go("Courses")}}><img src="/favicon.svg" alt=""/>JobTrail</a>
        <Nav page={page} go={go}/>
        {!guest&&<a className="session-exit" href={signOutPath} target="_top"><LogOut size={16}/>Sign out</a>}
        <div className="scenery" aria-hidden="true"/>
      </aside>
      <div className="mobile-bar"><a href="#courses" className="brand" onClick={e=>{e.preventDefault();go("Courses")}}><img src="/favicon.svg" alt=""/>JobTrail</a>
        <div className="mobile-shortcuts"><a href="#courses" aria-current={page==="Courses"?"page":undefined}>Courses</a><a href="#discover" aria-current={page==="Discover"?"page":undefined}>Find jobs</a></div>
        <button className="icon-btn" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu/></button>
      </div>
      {menu&&<Modal title="JobTrail" onClose={()=>setMenu(false)}><div className="mobile-nav"><Nav page={page} go={go}/>{!guest&&<a className="session-exit" href={signOutPath} target="_top"><LogOut size={16}/>Sign out</a>}</div></Modal>}
      <main>
        {protectedPage?<section className="session-welcome panel">
          <div className="session-lock"><LockKeyhole size={25}/></div>
          <h1>{page}</h1>
          <p>Sign in to open your private tracker, saved applications and course progress.</p>
          {signInLink}
          <a className="text-btn" href="#courses">Browse courses as a guest</a>
        </section>:<>
        {guest&&page!=="Pricing"&&<section className="session-invite" aria-label="Guest session">
          <div><b>Guest mode</b><span>{page==="Courses"?"Progress resets on reload or sign-in. Sign in first to save your work.":"Browse featured jobs. Sign in for live listings and your saved tracker."}</span></div>
          {signInLink}
        </section>}
        {page!=="Pricing"&&page!=="Automation"&&page!=="Employers"&&page!=="Discover"&&page!=="Courses"&&<header className="page-head">
          <div><h1>{page}</h1><Intro page={page} now={now}/></div>
          <div className="actions">
            {showData&&<Pop className="btn sample-trigger" label="Manage sample data" trigger={<><Database/>{data.showSamples?"Sample data":"Samples hidden"}<ChevronDown size={15}/></>}>
              {close=><><div className="pop-copy"><strong>Sample data</strong><p>{samples} fictional applications. {data.showSamples?"They are included in your views.":"They are hidden from your views."} Your own entries stay separate.</p></div>
                <button disabled={busy} onClick={()=>{close();save({showSamples:!data.showSamples},data.showSamples?"Samples hidden":"Samples shown")}}>{data.showSamples?<EyeOff/>:<Eye/>}{data.showSamples?"Hide samples":"Show samples"}</button>
                <button className="danger-text" onClick={()=>{close();setConfirm({title:"Remove sample data?",description:"This permanently removes the "+samples+" sample jobs and their schedules, including your changes to them. Your own applications, skills and practice material will stay.",label:"Remove samples",action:()=>save({jobs:data.jobs.filter(j=>!j.sample),showSamples:false},"Samples removed")})}}><Trash2/>Remove samples</button>
              </>}
            </Pop>}
            <button className="btn primary add-job" onClick={()=>edit(newJob(role))}><Plus/>Add application</button>
          </div>
        </header>}
        <div key={version}>
          {page==="Pricing"?<Pricing/>:page==="Automation"||page==="Employers"?<Hub key={page} employer={page==="Employers"}/>:page==="Courses"?<Courses/>:page==="Discover"?<Discover initialRole={filters.role}/>:page==="Dashboard"?<Dashboard/>:page==="Schedule"?<Schedule follow={filters.follow}/>:page==="Documents"?<Documents/>:page==="My skills"?<Skills/>:page==="Interview prep"?<Preparation/>:<Applications pipeline={page==="Pipeline"} role={role} filters={filters}/>}
        </div>
        </>}
      </main>
      {needsSignIn&&<Modal title="Sign in to your tracker" onClose={()=>showSignIn(false)} footer={<><button className="btn" onClick={()=>showSignIn(false)}>Cancel</button>{signInLink}</>}>
        <p className="confirm">Sign in to keep your applications, profile and progress in your own account. Guest practice stays separate.</p>
      </Modal>}
      {activeJob&&<Details job={activeJob} close={()=>setView("")}/>}
      {editing&&<JobForm initial={editing.job} section={editing.section} close={()=>setEditing(undefined)}/>}
      {confirm&&<Modal title={confirm.title} onClose={()=>setConfirm(undefined)} footer={<><button className="btn" onClick={()=>setConfirm(undefined)}>Cancel</button><button className="btn danger" disabled={busy} onClick={async()=>{if(await confirm.action())setConfirm(undefined)}}>{confirm.label}</button></>}>
        <p className="confirm">{confirm.description}</p></Modal>}
      {error&&<Modal title="Changes not saved" onClose={()=>setError("")} footer={<><button className="btn" onClick={()=>setError("")}>Close</button>{expired&&signInLink}{conflict&&<button className="btn primary" onClick={()=>location.reload()}>Reload</button>}</>}><p className="confirm">{error}</p></Modal>}
      {toast&&<div className="toast" role="status"><Check size={17}/>{toast}</div>}
    </div>
  </TrailContext.Provider>
}
