"use client"
import {skillLesson} from "./academy/catalog"
import {useState} from "react"
import {Plus, Search, Play, Pencil, X, ChevronDown, CircleCheck, Sprout, FileCheck2, ListChecks} from "lucide-react"
import {type Question,type Topic,topics,uid} from "./model"
import {Modal,Select,Checklist,Empty,useTrail} from "./ui"

function QuestionForm({initial,close}:{initial:Question,close:()=>void}){
  const {save,data,busy}=useTrail()
  const [q,setQ]=useState(initial)
  const editing=data.questions.some(v=>v.id===q.id)
  return <Modal title={editing?"Edit question":"Add question"} onClose={close}>
    <form onSubmit={async e=>{
      e.preventDefault()
      const ready={...q,question:q.question.trim(),answer:q.answer.trim()}
      if(await save({questions:editing?data.questions.map(v=>v.id===q.id?ready:v):[ready,...data.questions]},"Question saved"))close()
    }}>
      <div className="form-scroll stack">
        <label className="field">Topic<Select value={q.topic} onChange={e=>setQ({...q,topic:e.target.value as Topic})}>{topics.map(t=><option key={t}>{t}</option>)}</Select></label>
        <label className="field">Question<textarea rows={2} required value={q.question} maxLength={12000} onChange={e=>setQ({...q,question:e.target.value})}/></label>
        <label className="field">Answer<textarea rows={5} required value={q.answer} maxLength={12000} onChange={e=>setQ({...q,answer:e.target.value})}/></label>
      </div>
      <div className="modal-foot"><button type="button" className="btn" onClick={close}>Cancel</button><button className="btn primary" disabled={busy||!q.question.trim()||!q.answer.trim()}>Save question</button></div>
    </form>
  </Modal>
}
function Practice({list,close}:{list:Question[],close:()=>void}){
  const [index,setIndex]=useState(0)
  const [shown,setShown]=useState(false)
  const q=list[index]
  return <Modal title={"Practice · "+(index+1)+" of "+list.length} onClose={close} footer={<>
    <button className="btn" disabled={!index} onClick={()=>{setIndex(index-1);setShown(false)}}>Previous</button>
    <button className="btn primary" onClick={()=>{if(index===list.length-1)close();else {setIndex(index+1);setShown(false)}}}>{index===list.length-1?"Finish":"Next question"}</button>
  </>}>
    <div className="form-scroll stack practice"><span className="eyebrow">{q.topic}</span>
      <h2>{q.question}</h2>
      <p className="hint">Try answering out loud. Then compare your answer with the example.</p>
      <button className="text-btn" onClick={()=>setShown(!shown)}>{shown?"Hide answer":"Show answer"}</button>
      {shown&&<p className="answer">{q.answer}</p>}
    </div>
  </Modal>
}
export function Preparation(){
  const {data,ask,save}=useTrail()
  const [topic,setTopic]=useState("")
  const [query,setQuery]=useState("")
  const [editing,setEditing]=useState<Question>()
  const [practicing,setPracticing]=useState(false)
  const list=data.questions.filter(q=>(!topic||q.topic===topic)&&(q.question+" "+q.answer).toLowerCase().includes(query.toLowerCase().trim()))
  return <div className="panel">
    <div className="toolbar prep-toolbar">
      <label className="search"><Search size={18}/><input value={query} aria-label="Search questions" placeholder="Search questions" onChange={e=>setQuery(e.target.value)}/></label>
      <Select aria-label="Filter questions by topic" value={topic} onChange={e=>setTopic(e.target.value)}><option value="">All topics</option>{topics.map(t=><option key={t}>{t}</option>)}</Select>
      <div className="toolbar-actions"><button className="btn" onClick={()=>setEditing({id:uid(),question:"",answer:"",topic:topic as Topic||"General"})}><Plus/>Add question</button>
        <button className="btn primary" disabled={!list.length} onClick={()=>setPracticing(true)}><Play/>Practice</button>
      </div>
    </div>
    <div className="q-list">
      <p className="hint">{list.length} {list.length===1?"question":"questions"} · Replace the words in brackets with your own examples. Only describe work you did.</p>
      {list.map(q=><details key={q.id}>
        <summary><span className="topic">{q.topic}</span><strong>{q.question}</strong><ChevronDown size={18}/></summary>
        <div className="q-answer"><p>{q.answer}</p><div className="toolbar-actions"><button className="btn slim" onClick={()=>setEditing(q)}><Pencil/>Edit</button>
          <button className="text-btn danger-text" onClick={()=>ask({title:"Delete question?",description:q.question,label:"Delete",action:()=>save({questions:data.questions.filter(v=>v.id!==q.id)},"Question removed")})}>Delete</button></div></div>
      </details>)}
      {!list.length&&<Empty title="No questions found" text="Choose a different topic or add your own question."/>}
    </div>
    {editing&&<QuestionForm initial={editing} close={()=>setEditing(undefined)}/>}
    {practicing&&<Practice list={list} close={()=>setPracticing(false)}/>}
  </div>
}
export function Documents(){
  const {data,jobs,save,ask,info,busy}=useTrail()
  const count=data.docs.filter(d=>d.done).length
  const jobList=jobs.filter(j=>j.docs.length&&!["Rejected","Withdrawn"].includes(j.status))
  return <div className="two-col documents">
    <section className="panel content-card">
      <div className="between"><h2><ListChecks/>Documents to carry</h2><button className="text-btn" disabled={busy||!count} onClick={()=>ask({title:"Reset checklist?",label:"Reset",description:"All items in this checklist will be unchecked. Your job checklists will stay the same.",action:()=>save({docs:data.docs.map(d=>({...d,done:false}))},"Checklist reset")})}>Reset</button></div>
      <p className="hint">Check the invitation for what to bring. For a video call, keep the files and links ready.</p>
      <div className="progress"><span style={{width:(count/(data.docs.length||1))*100+"%"}}/></div><p className="hint">{count} of {data.docs.length} ready</p>
      <Checklist items={data.docs} setItems={docs=>save({docs})}/>
    </section>
    <section className="panel content-card">
      <h2><FileCheck2/>By application</h2>
      <p className="hint">Each job has its own list. Open an application to check off items or edit its preparation details.</p>
      {jobList.map(j=><button className="doc-job" onClick={()=>info(j)} key={j.id}><span><strong>{j.company}</strong><small>{j.title}{j.sample&&jobs.some(job=>!job.sample)?" · Sample":""}</small></span><span>{j.docs.filter(d=>d.done).length} / {j.docs.length}</span></button>)}
      {!jobList.length&&<Empty title="No job checklists yet" text="Add required documents in the Preparation tab of a job."/>}
    </section>
  </div>
}
const ideas=["React","Next.js","TypeScript","Tailwind CSS","JavaScript","Python","SQL","Pandas","Excel","Power BI","Machine learning","Git"]
function SkillsList({known}:{known:boolean}){
  const {data,busy,save}=useTrail()
  const [input,setInput]=useState("")
  const field=known?"known":"learn", other=known?"learn":"known"
  const skills=data[field]
  function updateSkill(name:string,move=false){
    const fields={...data,[field]:skills.filter(s=>s!==name)}
    if(move)fields[other]=[...data[other],name]
    save(fields,move?"Skill moved":"Skill removed")
  }
  async function add(name:string){
    const toAdd=name.split(",").map(s=>s.trim()).filter(Boolean)
    const index=new Set(skills.map(s=>s.toLowerCase()))
    const next=[...skills]
    for(const skill of toAdd)if(!index.has(skill.toLowerCase())){index.add(skill.toLowerCase());next.push(skill)}
    if(await save({[field]:next,[other]:data[other].filter(s=>!index.has(s.toLowerCase()))},"Skills updated"))setInput("")
  }
  return <section className="panel content-card">
    <h2>{known?<CircleCheck/>:<Sprout/>}{known?"Skills I know":"Skills to learn"}</h2>
    <p className="hint">{known?"Add skills you can explain and show with an example.":"Add tools you want to practice or understand better."}</p>
    <form className="inline-input" onSubmit={e=>{e.preventDefault();if(input.trim())add(input)}}>
      <input maxLength={300} aria-label={known?"Skills I know":"Skills to learn"} placeholder="Type a skill or a list with commas" value={input} onChange={e=>setInput(e.target.value)}/>
      <button disabled={busy||!input.trim()} className="btn"><Plus/>Add</button>
    </form>
    {skills.map(name=>{
      const lesson=!known&&skillLesson(name,data.profile?.preferredRole)
      return <div key={name} className="skill-row"><strong>{name}{lesson&&<a href={"#courses/"+lesson.key} className="skill-study" title={lesson.title}>Study lesson</a>}</strong><button className="text-btn" disabled={busy} onClick={()=>updateSkill(name,true)}>{known?"Move to learn":"Move to known"}</button><button className="icon-btn" disabled={busy} aria-label={"Remove "+name} onClick={()=>updateSkill(name)}><X size={17}/></button></div>})}
    {!skills.length&&<p className="hint">No skills added yet.</p>}
    {!known&&<div className="ideas"><h3>Ideas to add</h3><div>{ideas.filter(t=>![...data.known,...data.learn].some(s=>s.toLowerCase()===t.toLowerCase())).map(t=><button className="btn slim" key={t} onClick={()=>add(t)} disabled={busy}><Plus/>{t}</button>)}</div></div>}
  </section>
}
export function Skills(){return <div className="two-col"><SkillsList known/><SkillsList known={false}/></div>}
