"use client"
import {useEffect,useState,type ReactNode} from "react"
import {Search,X,ChevronRight,Check,ChevronDown,Clock3,BookOpen,Compass,FlaskConical,GraduationCap,BriefcaseBusiness,RotateCcw,ExternalLink,Play,Download,NotebookPen,FolderKanban,CheckCircle2,Circle,Map,Lightbulb} from "lucide-react"
import {Modal,useTrail} from "../ui"
import {dateKey,shift,type Learning} from "../model"
import {topic,allLessons,tracks,startState,progress,nextLesson,downloadFile,type Course,type Entry} from "./catalog"
import Art from "./art"
import Lab from "./labs"
import ExperimentCard from "./experiments"

const path=(slug:string)=>"#courses/"+slug
const names=["Foundations","Core skills","Applied work","Advanced"]
function useLearning(){
 const {data,busy,save,now,go}=useTrail()
 const state=data.learning||startState
 const today=dateKey(now)
 return {state,busy,go,today,store:(change:Partial<Learning>,msg?:string)=>save({learning:{...state,...change}},msg)}
}

export default function Courses(){
 const [,id,part]=location.hash.split("/")
 const c=tracks.find(c=>c.id===id)
 const entry=c?.lessons.find(l=>String(l.n)===part)
 const view=id==="review"?<Review/>:!c?<Library/>:part==="project"?<Project c={c}/>:part==="lab"?<Lab c={c}/>:entry?<Reader c={c} entry={entry}/>:<Overview c={c}/>
 return <section className={"academy "+(c?.id||"")}>{view}</section>
}
function Duration({minutes}:{minutes:number}){
 return <span><Clock3/>{minutes>=60?Math.floor(minutes/60)+"h ":""}{minutes%60?minutes%60+" min":""}</span>
}
function Meter({c}:{c:Course}){
 const {state}=useLearning()
 const n=progress(c,state)
 return <div className="ac-meter"><span><i style={{width:n/c.lessons.length*100+"%"}}/></span><b>{n} of {c.lessons.length} lessons</b></div>
}
function Crumbs({c,current}:{c?:Course,current?:string}){
 return <div className="ac-crumbs"><a href="#courses"> Courses</a>{c&&<><ChevronRight/>{current?<a href={path(c.id)}>{c.role}</a>:c.role}</>}{current&&<><ChevronRight/>{current}</>}</div>
}

const choices=[
 ["What sounds fun to work on?","Find out why sales dropped","Get a program to run faster","Build a website people can use","Predict how many orders arrive"],
 ["Which puzzle would you pick?","Why do these two totals disagree?","Which line broke the program?","Why does this button do nothing?","Which predictions can I trust?"],
 ["What would you like to show at an interview?","A dashboard with a recommendation","A program with tests","A working web app","A model and its mistakes"]
]
function Finder({close}:{close:()=>void}){
 const [picks,set]=useState<number[]>([])
 const step=picks.length
 const scores=tracks.map((_,i)=>picks.filter(j=>i===j).length)
 const chosen=tracks[picks.slice().reverse().find(i=>scores[i]===Math.max(...scores))??0]
 return <Modal title="Find your course" onClose={close}>
  <div className={"ac-finder "+chosen.id}>
   {step<choices.length?<><small>QUESTION {step+1} OF {choices.length}</small><h2>{choices[step][0]}</h2>
   {choices[step].slice(1).map((str,i)=><button className="ac-option" key={str} onClick={()=>set([...picks,i])}>{str}</button>)}</>:
   <><Art id={chosen.id}/><small>YOUR STARTING POINT</small><h2>{chosen.role}</h2><p>{chosen.goal}</p>
    <p>{Math.max(...scores)===1?"You have several interests. This path fits your interview project.":"This path matches "+Math.max(...scores)+" of your choices."}</p>
    <a className="btn primary" href={path(chosen.id)}>View course </a></>}
   {!!step&&<button className="text-btn" onClick={()=>set(picks.slice(0,-1))}> Back</button>}
  </div>
 </Modal>
}
function Library(){
 const {state,today}=useLearning()
 const [query,set]=useState(""),[finder,show]=useState(false)
 const q=query.trim().toLowerCase()
 const recent=tracks.find(c=>state.last?.startsWith(c.id+"/"))
 const next=recent&&nextLesson(recent,state)
 const due=allLessons.filter(l=>state.completed[l.key]?.due<=today).length
 const groups=tracks.map(c=>({c,items:c.lessons.filter(l=>[c.role,l.title,...l.skills,l.why,c.content.modules[l.unit].title].some(t=>t.toLowerCase().includes(q)||topic(t)===topic(q)))})).filter(g=>g.items.length)
 const results=groups.reduce((n,g)=>n+g.items.length,0)
 return <>
  <header className="ac-header"><h1>Courses</h1>
   <div className="ac-search"><Search size={18}/><input type="search" aria-label="Search courses, skills or lessons" value={query} onChange={e=>set(e.target.value)} placeholder="Search courses, skills or lessons"/>{query&&<button aria-label="Clear course search" onClick={()=>set("")}><X size={17}/></button>}</div>
  </header>
  {q?<><h2 className="ac-list-title">{results} {results===1?"lesson":"lessons"} found</h2>
    {!groups.length&&<div className="ac-box"><p>Try a skill like SQL, Python, React or statistics.</p><button className="text-btn" onClick={()=>set("")}>Show all courses</button></div>}
    {groups.map(({c,items})=><section className="ac-box ac-results" key={c.id}><h2><a href={path(c.id)}>{c.role}</a></h2>{items.map(l=><LessonRow key={l.n} l={l}/>)}</section>)}</>
  :<>
  <div className="ac-hero">
   {recent?<><span className="ac-label">{next?"Continue learning":"Lessons complete"} · {recent.role}</span>
   <h2>{next?next.title:recent.content.project.title}</h2><p>{progress(recent,state)} of {recent.lessons.length} lessons complete{next?" · "+next.minutes+" min up next":" · Build your portfolio"}</p>
   <a className="btn primary" href={path(next?.key||recent.id+"/project")}>{next?"Continue lesson":"View project"}</a></>
   :<><h2>Where should you start?</h2><p>Answer three questions to find a course that fits your interests.</p><button className="btn primary" onClick={()=>show(true)}><Compass/> Help me choose</button></>}
  </div>
  {due>0&&<a className="ac-due" href="#courses/review"><RotateCcw/>{due} {due===1?"question is":"questions are"} due for review </a>}
  <div className="ac-section"><h2>All courses</h2>{recent?<button className="text-btn" onClick={()=>show(true)}><Compass/> Help me choose</button>:<span>Beginner to advanced</span>}</div>
  <div className="ac-grid">{tracks.map(c=>{
   const n=progress(c,state)
   return <article key={c.id} className={"ac-course "+c.id}>
    <Art id={c.id}/>
    <h3><a href={path(c.id)}>{c.role}</a></h3><p>{c.skills}</p>
    {n?<Meter c={c}/>:<div className="ac-meta"><span><BookOpen/>{c.lessons.length} lessons</span><Duration minutes={c.minutes}/><span><FolderKanban/>1 project</span></div>}
    <div className="ac-card-links"><a href={path(n?(nextLesson(c,state)?.key||c.id+"/project"):c.id)}><BookOpen size={16}/>{n?(n===c.lessons.length?"View project":"Continue"):"View course"}</a><a href={path(c.id+"/lab")}><FlaskConical size={16}/> Try lab</a></div>
   </article>
  })}</div>
  {Object.keys(state.completed).length>0&&<a className="text-btn ac-review-link" href="#courses/review"><RotateCcw/>Review past lessons</a>}
  </>}
  {finder&&<Finder close={()=>show(false)}/>}
 </>
}
function LessonRow({l,active=false}:{l:Entry,active?:boolean}){
 const {state}=useLearning()
 return <a href={path(l.key)} className="ac-lesson" aria-current={active?"step":undefined}>
  {state.completed[l.key]?<CheckCircle2 size={21} aria-label="Complete"/>:<span>{String(l.n).padStart(2,"0")}</span>}
  <b>{l.title}</b><small>{l.minutes} min</small></a>
}
function Outline({c,active}:{c:Course,active?:Entry}){
 const {state}=useLearning()
 return <div className="ac-syllabus">
 {c.content.modules.map((m,i)=>{
   const lessons=c.lessons.filter(l=>l.unit===i)
   const complete=lessons.filter(l=>state.completed[l.key]).length
   return <details key={i} open={i===(active||nextLesson(c,state))?.unit||undefined}>
    <summary><span><small>{i+1} &nbsp;·&nbsp; {names[i]}</small><strong>{m.title}</strong></span><em>{complete}/{lessons.length}</em><ChevronDown size={18}/></summary>
    {lessons.map(l=><LessonRow key={l.key} l={l} active={l.n===active?.n}/>)}
   </details>
 })}
 </div>
}
function Overview({c}:{c:Course}){
 const {state,go}=useLearning()
 const next=nextLesson(c,state), n=progress(c,state)
 return <>
 <Crumbs c={c}/>
 <div className="ac-top ac-box">
  <Art id={c.id}/><h1>{c.role}</h1><p>{c.goal}</p>
  <div className="ac-meta"><span><GraduationCap/>Beginner to advanced</span><Duration minutes={c.minutes}/><span><FolderKanban/>1 project</span></div>
  <div className="ac-buttons"><a className="btn primary" href={path(next?.key||c.id+"/project")}><Play/>{next?n?"Continue learning":"Start course":"Open project"}</a><Meter c={c}/></div>
 </div>
 <div className="ac-split">
  <div><h2 className="ac-list-title">Course roadmap</h2><Outline c={c}/>
   <div className="ac-box ac-project"><span className="ac-label"><FolderKanban/> Portfolio project</span><h2>{c.content.project.title}</h2><p>{c.content.project.brief}</p><a className="text-btn" href={path(c.id+"/project")}>Open project </a></div>
  </div>
  <aside className="ac-aside">
   <section className="ac-box ac-side-lab"><span className="ac-label"><FlaskConical/> Interactive lab</span><h2>{c.lab}</h2><p>{c.experiment}</p><a className="btn" href={path(c.id+"/lab")}>Try lab </a></section>
   <details className="ac-box ac-help"><summary><Map/>Set up your tools<ChevronDown/></summary><p>{c.tools}</p>
   {["science","analyst"].includes(c.id)&&<a className="text-btn" href="https://www.python.org/downloads/" target="_blank" rel="noreferrer">Get Python <ExternalLink/></a>}
   {c.id==="analyst"&&<><a className="text-btn" href="https://www.libreoffice.org/download/download-libreoffice/" target="_blank" rel="noreferrer">LibreOffice <ExternalLink/></a><a className="text-btn" href="https://learn.microsoft.com/en-us/power-bi/fundamentals/desktop-get-the-desktop" target="_blank" rel="noreferrer">Power BI Desktop <ExternalLink/></a></>}</details>
   <details className="ac-box ac-help"><summary><BookOpen/>Study resources<ChevronDown/></summary>{c.extras.map(([name,desc,url])=><a key={url} className="ac-resource" href={url} target="_blank" rel="noreferrer">{name} <ExternalLink size={14}/><small>{desc}</small></a>)}</details>
   <button className="text-btn" onClick={()=>go("Discover",{role:c.role})}><BriefcaseBusiness/> Find {c.role} jobs</button>
  </aside>
 </div>
 </>
}


function Notebook({value,change,save,saved,title="Your work"}:{value:string,change:(v:string)=>void,save:()=>void,saved:string,title?:string}){
 const {busy,guest}=useTrail()
 return <div className="ac-note">
  <label><b><NotebookPen size={17}/> {title}</b>
   <textarea rows={5} maxLength={3200} value={value} placeholder="Write your approach, code or questions here…" onChange={e=>change(e.target.value)}/>
  </label>
  <div className="between"><small>{value===saved?(guest?"This visit only":value?"Saved":"Private notes"):"Unsaved changes"} · {value.length}/3200</small><button className="btn slim" disabled={busy||saved===value} onClick={save}>{guest?"Keep for this visit":"Save notes"}</button></div>
 </div>
}
function Reveal({title,children}:{title:string,children:ReactNode}){
 return <details className="ac-reveal"><summary>{title}<ChevronDown size={16}/></summary>{children}</details>
}
function Quiz({entry,children}:{entry:Entry,children:(mistake:boolean)=>ReactNode}){
 const [chosen,pick]=useState<number>(),[missed,setMissed]=useState(false)
 const {question,options,answer,why}=entry.quiz
 const right=chosen===answer
 return <div className="ac-quiz">
  <h2>{question}</h2>
  {options.map((o,i)=><button className={"ac-option "+(chosen===i?(right?"right":"wrong"):"")} disabled={right} key={i} onClick={()=>{pick(i);if(i!==answer)setMissed(true)}}><span>{String.fromCharCode(i+65)}</span>{o}{i===chosen&&(right?<Check size={20}/>:<X size={20}/>)}</button>)}
  <div role="status">{chosen!==undefined&&<div className={"ac-feedback "+(right?"right":"wrong")}><b>{right?"Correct":"Give it another try"}</b><p>{right?why:"Think about the rule in the worked example. Choose another answer or reveal the explanation below."}</p></div>}</div>
  {!right&&chosen!==undefined&&<Reveal title="Explain the answer"><p>{why}</p></Reveal>}
  {right&&children(missed)}
 </div>
}
function Reader({c,entry:l}:{c:Course,entry:Entry}){
 const {state,store,today,busy}=useLearning()
 const [stage,set]=useState(0),[done,finish]=useState(false)
 const saved=state.notes[l.key]||""
 const [note,write]=useState(saved)
 const notes={...state.notes,[l.key]:note}
 const next=nextLesson(c,state)
 const advance=(i:number)=>{set(i);window.scrollTo(0,0)}
 async function complete(){
  const completed=state.completed[l.key]?state.completed:{...state.completed,[l.key]:{stage:0,due:shift(today,1)}}
  if(await store({notes,completed,last:l.key})) {finish(true);window.scrollTo(0,0)}
 }
 const tools=<div className="ac-row"><a href={l.resource.url} className="text-btn" target="_blank" rel="noreferrer">{l.resource.title}<ExternalLink/></a></div>
 return <>
  <Crumbs c={c} current={"Lesson "+l.n}/>
  <div className="ac-reader">
   <article>
   {done?<div className="ac-box ac-success">
    <CheckCircle2 size={46}/><h1>Lesson complete</h1><p>{l.title}</p><Meter c={c}/>
    <p>{next?"Keep going with "+next.title+".":"You’ve finished every lesson. Put your skills to work on the portfolio project."}</p>
    <div className="ac-buttons"><a className="btn primary" href={path(next?.key||c.id+"/project")}>{next?"Next lesson":"Open project"}</a><a className="btn" href={path(c.id)}>Course roadmap</a></div>
   </div>:<>
   <span className="ac-label">Lesson {l.n} of {c.lessons.length} &nbsp;·&nbsp; {l.minutes} min {state.completed[l.key]?" · Complete":""}</span>
   <h1>{l.title}</h1>
   <div className="ac-tabs">{["Learn","Practise","Quick check"].map((s,i)=><button key={s} aria-pressed={stage===i} onClick={()=>advance(i)}><span>{i+1}</span>{s}</button>)}</div>
   <section className="ac-box ac-text">
    {stage===0?<><h2>{l.why}</h2><Supplement id={l.key}/>
     {l.explain.map((p,i)=><p key={i}>{p}</p>)}
     <div className="ac-example-head"><h3>Worked example</h3><button className="text-btn" onClick={()=>downloadFile(c.id+"-lesson-"+l.n+".txt",l.example.code)}><Download/> Example</button></div>
     <pre>{l.example.code}</pre>
     <Reveal title="Predict the result, then reveal it"><pre className="ac-plain">{l.example.output}</pre><p>{l.example.note}</p></Reveal>
     <ExperimentCard id={l.key}/>
     {c.id==="analyst"&&l.n>=5&&l.n<=8&&<a className="btn ac-try-query" href={path(c.id+"/lab/"+l.n)}><Play/> Run this example in SQL</a>}
     <div className="ac-tip"><Lightbulb size={19}/><p><b>Watch for this</b> {l.pitfall}</p></div>
     {tools}
     <div className="ac-foot"><button className="btn primary" onClick={()=>advance(1)}>Try it yourself </button></div></>:
    stage===1?<><h2>Your turn</h2><p>{l.task}</p>
     <Notebook value={note} change={write} saved={saved} save={()=>store({notes,last:l.key},"Notes saved")}/>
     <Reveal title="Get a hint"><p>{l.hint}</p></Reveal>
     <Reveal title="Compare with the solution"><pre className="ac-plain">{l.solution}</pre></Reveal>
     <h3>Interview practice</h3><p>{l.interview.q}</p>
     <Reveal title="See a sample answer"><p>{l.interview.a}</p></Reveal>
     <div className="ac-foot"><button className="text-btn" onClick={()=>advance(0)}>Learn</button><button className="btn primary" onClick={()=>advance(2)}>Quick check </button></div></>:
     <Quiz entry={l}>{()=> <div className="ac-foot"><button className="btn primary" disabled={busy} onClick={complete}><Check/>{state.completed[l.key]?"Finish review":"Complete lesson"}</button></div>}</Quiz>}
   </section></>}
   </article>
   <aside className="ac-aside"><h2>Course roadmap</h2><Meter c={c}/>
     <Outline c={c} active={l}/>
     <a className="text-btn" href={path(c.id+"/lab/"+l.n)}><FlaskConical/> {c.lab}</a>
     <a className="text-btn" href={path(c.id+"/project")}><FolderKanban/> Portfolio project</a>
   </aside>
  </div>
 </>
}

function Review(){
 const {state,store,today,busy}=useLearning()
 const [pool]=useState(()=>{
   const list=allLessons.filter(l=>state.completed[l.key]).sort((a,b)=>state.completed[a.key].due.localeCompare(state.completed[b.key].due))
   const due=list.filter(l=>state.completed[l.key].due<=today)
   return (due.length?due:list).slice(0,8)
 })
 const [index,step]=useState(0),[first,add]=useState(0)
 const l=pool[index]
 async function record(missed:boolean){
  const stage=missed?0:Math.min(4,state.completed[l.key].stage+1)
  const due=shift(today,[1,3,7,14,30][stage])
  if(await store({completed:{...state.completed,[l.key]:{stage,due}}})){
   if(!missed)add(first+1)
   step(index+1);window.scrollTo(0,0)
  }
 }
 return <><Crumbs current="Review"/><div className="ac-review"><h1>Practice review</h1>
 {l?<><p>Question {index+1} of {pool.length} · {l.title}</p><div className="ac-box"><Quiz key={l.key} entry={l}>{missed=><><p>{missed?"This will come up again tomorrow.":"You’ll see this again in "+[3,7,14,30,30][state.completed[l.key].stage]+" days."}</p><button className="btn primary" disabled={busy} onClick={()=>record(missed)}>{index+1<pool.length?"Next question":"Finish review"} </button></>}</Quiz></div></>:
 <div className="ac-box"><h2>{index?"Review complete":"No completed lessons yet"}</h2><p>{index?first+" of "+index+" correct on the first try.":"Finish a lesson to add it to your review queue."}</p><a href="#courses" className="btn">Back to courses</a></div>}
 </div></>
}

function Project({c}:{c:Course}){
 const {state,store,busy,go}=useLearning()
 const p=c.content.project,key=c.id+"/project"
 const saved=state.notes[key]||"",[note,write]=useState(saved)
 const items=p.rubric.map((text,i)=>({text,id:c.id+"/"+(i+1)}))
 const ok=(id:string)=>state.checks.includes(id)
 const count=items.filter(i=>ok(i.id)).length
 const toggle=(id:string)=>store({checks:ok(id)?state.checks.filter(k=>k!==id):[...state.checks,id]})
 function exportWork(){
  const body=[c.role+" · "+p.title,p.brief,"BUILD PLAN",...p.steps.map((s,i)=>(i+1)+". "+s),"SELF-ASSESSMENT",...items.map(({id,text})=>(ok(id)?"[x] ":"[ ] ")+text),"PROJECT NOTES",note,"LESSON NOTES",...c.lessons.filter(l=>state.notes[l.key]).map(l=>l.title+"\n"+state.notes[l.key])].join("\n\n")
  downloadFile(c.id+"-workbook.txt",body)
 }
 return <>
 <Crumbs c={c} current="Portfolio project"/>
 <h1>{p.title}</h1><p className="ac-intro">{p.brief}</p>
 <div className="ac-split">
  <section className="ac-box ac-project-work">
   <h2>Build your project</h2>
   <button className="btn primary" onClick={()=>downloadFile(p.filename,p.starter)}><Download/>Download {p.filename}</button>
   <ol>{p.steps.map(step=><li key={step}>{step}</li>)}</ol>
   <Notebook title="Project notes and links" value={note} saved={saved} change={write} save={()=>store({notes:{...state.notes,[key]:note}},"Project notes saved")}/>
  </section>
  <aside className="ac-aside"><section className="ac-box ac-checks">
   <span className="ac-label">Self-assessment · {count}/{items.length}</span><h2>Ready to show your work?</h2>
   {items.map(({text,id})=><button key={id} disabled={busy} aria-pressed={ok(id)} onClick={()=>toggle(id)}>{ok(id)?<CheckCircle2/>:<Circle/>}{text}</button>)}
   {count===items.length&&<p>Checklist complete. Rehearse a two-minute demo with one decision, one test and one limitation.</p>}
   <button className="btn" onClick={exportWork}><Download/>Export workbook</button>
  </section><button className="text-btn" onClick={()=>go("Discover",{role:c.role})}><BriefcaseBusiness/> Find related jobs</button></aside>
 </div>
 </>
}


function Supplement({id}:{id:string}){
 const [notes,set]=useState<Record<string,string>>({})
 useEffect(()=>{fetch("/api/market?lessons=1").then(r=>r.json()).then(v=>set(v as Record<string,string>)).catch(()=>{})},[])
 return notes[id]?<aside className="ac-box" style={{whiteSpace:"pre-wrap"}}><b>Course update</b><p>{notes[id]}</p></aside>:null
}
