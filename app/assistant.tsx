"use client"
import {useState} from "react"
import {Check,Copy,FileText,Upload,Download,Mail,Globe,ShieldAlert,Plus,Paperclip,RotateCw} from "lucide-react"
import {Modal,Select,useTrail} from "./ui"
import {roles,workTypes,uid,dateKey,type Job} from "./model"
import {asJob,extractSkills,findSaved,risk,letter,urlKey,emailValid,parseNotice,type Opening} from "./discovery"
import {downloadDraft,readResume} from "./resume"

type Close={close:()=>void}
export function Profile({close}:Close){
  const {data,save,busy,cv,setCV}=useTrail()
  const [profile,patch]=useState(data.profile||{name:"",project:"",preferredRole:"",preferredWork:""})
  const [skills,setSkills]=useState(data.known)
  const [text,put]=useState(""), [manual,add]=useState("")
  const [file,pick]=useState(cv),[loading,load]=useState(false),[err,warn]=useState("")
  const detected=extractSkills(text)
  const all=Array.from(new Set([...data.known,...skills,...detected]))
  const has=(s:string)=>skills.some(k=>k.toLowerCase()===s.toLowerCase())
  function toggle(s:string){setSkills(has(s)?skills.filter(k=>k.toLowerCase()!==s.toLowerCase()):[...skills,s])}
  function withNew(){
    const list=new Map(skills.map(k=>[k.toLowerCase(),k]))
    manual.split(",").map(k=>k.trim()).filter(Boolean).forEach(k=>list.set(k.toLowerCase(),k))
    return Array.from(list.values())
  }
  async function apply(){
    const known=withNew()
    if(await save({known,learn:data.learn.filter(k=>!known.some(v=>v.toLowerCase()===k.toLowerCase())),profile},"Profile updated")){
      setCV(file);close()
    }
  }
  return <Modal title="Your matching profile" wide onClose={close} footer={<>
    <button className="btn" onClick={close}>Cancel</button>
    <button className="btn primary" disabled={loading||busy} onClick={apply}>Save profile</button></>}>
    <div className="form-scroll stack">
      <p className="hint">Your résumé stays in this tab. Only your confirmed skills, preferences, name and project are saved to your tracker.</p>
      <div className="fields">
        <label className="field">Preferred role<Select value={profile.preferredRole} onChange={e=>patch({...profile,preferredRole:e.target.value})}><option value="">Any role</option>{roles.map(r=><option key={r}>{r}</option>)}</Select></label>
        <label className="field">Preferred work style<Select value={profile.preferredWork} onChange={e=>patch({...profile,preferredWork:e.target.value})}><option value="">Any work style</option>{workTypes.filter(r=>r!=="Unspecified").map(r=><option key={r}>{r}</option>)}</Select></label>
      </div>
      <label className="jt-upload"><Upload size={21}/><span><strong>{loading?"Reading résumé…":file?file.name:"Choose a résumé"}</strong><small>PDF, DOCX or TXT · up to 5 MB</small></span>
        <input type="file" disabled={loading} accept=".pdf,.docx,.txt" onChange={async e=>{
          const f=e.target.files?.[0];if(!f)return
          e.target.value=""; load(true);warn("");put("");pick(null)
          if(f.size>5242880||!/\.(pdf|docx|txt)$/i.test(f.name)){warn("Choose a PDF, DOCX or TXT file under 5 MB.");load(false);return}
          pick(f)
          try{const raw=await readResume(f);put(raw);if(!raw.trim())warn("This file has no readable text. Paste the text below.")}
          catch{warn("Couldn’t read the text. Paste it below or add skills by hand. You can still attach this file to a draft.")}
          finally{load(false)}
        }}/>
      </label>
      {file&&<button className="text-btn" disabled={loading} onClick={()=>{pick(null);put("");warn("")}}>Remove file from this tab</button>}
      {err&&<p role="alert" className="error">{err}</p>}
      <label className="field">Or paste résumé text<textarea rows={3} maxLength={50000} placeholder="Paste the sections that describe your skills and projects" value={text} onChange={e=>put(e.target.value)}/></label>
      <div><h3>Skills you can explain</h3>
        <p className="hint">{text&&!detected.length?"No keywords found. Add your skills below.":"Select the skills to include in matches and applications."}</p>
        <div className="jt-chips">{all.map(s=><button type="button" key={s} aria-pressed={has(s)} onClick={()=>toggle(s)}>{has(s)&&<Check size={15}/>}{s}</button>)}</div>
      </div>
      <div className="inline-input"><input aria-label="Other skills" maxLength={250} placeholder="Add skills separated by commas" value={manual} onChange={e=>add(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){setSkills(withNew());add("")}}}/>
        <button className="btn" onClick={()=>{setSkills(withNew());add("")}}><Plus/>Add</button></div>
      <label className="field">Name for applications<input maxLength={90} value={profile.name} onChange={e=>patch({...profile,name:e.target.value})} placeholder="Your name"/></label>
      <label className="field">A project you want to mention<textarea maxLength={800} rows={3} value={profile.project} placeholder="Describe your contribution in one or two sentences. Include a project link if you want." onChange={e=>patch({...profile,project:e.target.value})}/></label>
    </div>
  </Modal>
}

export function ImportPost({close,pick}:Close&{pick:(o:Opening)=>void}){
  const {data,busy,save}=useTrail()
  const [s,set]=useState(""),[fields,patch]=useState(parseNotice(""))
  const [error,flag]=useState("")
  const warning=risk(s)
  const fieldsList=[["title","Job title"],["company","Company"],["location","Location"],["link","Original link (HTTPS)"],["contact","Application email, if requested"]] as const
  async function submit(){
    const {contact,company,link,title}=fields
    if(!company.trim()||!title.trim()||!s.trim()){flag("Add the posting, job title and company.");return}
    if(link&&!urlKey(link)){flag("Check the original link. Use a full https:// address.");return}
    if(contact&&!emailValid(contact)){flag("Check the application address.");return}
    if(!contact&&!link){flag("Include the employer’s application link or email.");return}
    const o:Opening={...fields,title:title.trim(),company:company.trim(),id:"import-"+uid(),contact:contact||undefined,skills:extractSkills(s),description:s.trim(),source:"Imported post",warning}
    if(findSaved(data.jobs,o)){flag("This role is already in your tracker.");return}
    if(await save({jobs:[asJob(o,data),...data.jobs],showSamples:false},"Post saved")){pick(o);close()}
  }
  return <Modal wide title="Import a hiring post" onClose={close} footer={<><button className="btn" onClick={close}>Cancel</button><button className="btn primary" disabled={busy||!s.trim()} onClick={submit}>Save for review</button></>}>
    <div className="form-scroll stack">
      <label className="field">Job description or recruiter post<textarea rows={5} placeholder={"Data Analyst Intern at Company\nLocation: Hyderabad\nSkills: Python, SQL\nInclude the original link or application email."} maxLength={10000} value={s} onChange={e=>{set(e.target.value);patch(parseNotice(e.target.value));flag("")}}/></label>
      {warning&&<p className="jt-risk"><ShieldAlert size={18}/>{warning} Drafts are disabled for flagged posts.</p>}
      <p className="hint">Check the details below before saving. Use an email only if the employer asks for applications there.</p>
      <div className="fields">
        {fieldsList.map(([k,label])=><label key={k} className={"field "+(k==="link"?"span":"")}>{label}<input maxLength={k==="link"?2000:240} value={fields[k]} onChange={e=>patch({...fields,[k]:e.target.value})}/></label>)}
        <label className="field">Role view<Select value={fields.role} onChange={e=>patch({...fields,role:e.target.value as Job["role"]})}>{roles.map(r=><option key={r}>{r}</option>)}</Select></label>
        <label className="field">Type<Select value={fields.type} onChange={e=>patch({...fields,type:e.target.value as "Job"|"Internship"})}><option>Job</option><option>Internship</option></Select></label>
        <label className="field">Work style<Select value={fields.work} onChange={e=>patch({...fields,work:e.target.value as Job["work"]})}>{workTypes.map(w=><option key={w}>{w}</option>)}</Select></label>
      </div>
      {error&&<p role="alert" className="error">{error}</p>}
    </div></Modal>
}

export function Review({opening:o,close}:Close&{opening:Opening}){
  const {data,cv,save,busy}=useTrail()
  const saved=findSaved(data.jobs,o)
  const [ref,setRef]=useState(false)
  const [refBody,setRefBody]=useState(()=>letter(o,data,true).body)
  const [subject,setSubject]=useState(saved?.subject?.includes("{name}")?letter(o,data).subject:saved?.subject||letter(o,data).subject)
  const [body,setBody]=useState(saved?.draft||letter(o,data).body)
  const [notice,show]=useState(""),[confirm,ask]=useState(false)
  const email=o.contact&&emailValid(o.contact)?o.contact:""
  const link=!!urlKey(o.link)
  const valid=!!body.trim()&&!!subject.trim()&&!subject.includes("[Your name]")
  const canSend=!!email&&valid&&!ref&&!o.warning
  const params="&su="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body)
  function reset(r:boolean){
    setRef(r);const d=letter(o,data,r)
    if(r)setRefBody(d.body);else {setSubject(d.subject);setBody(d.body)}
    show("");ask(false)
  }
  async function persist(applied:boolean){
    const base=saved||asJob(o,data)
    const j={...base,subject,draft:body,...(applied?{status:"Applied" as const,applied:dateKey()}:{})}
    const jobs=saved?data.jobs.map(job=>job.id===saved.id?j:job):[j,...data.jobs]
    if(await save({jobs,showSamples:false},applied?"Application recorded":"Draft saved"))close()
  }
  async function copy(){
    try{await navigator.clipboard.writeText(ref?refBody:body);show("Copied to clipboard.")}
    catch{show("Select the text and copy it with your keyboard.")}
  }
  return <Modal wide title={ref?"Request a referral":"Review application"} onClose={close} footer={<>
    <button className="btn" onClick={close}>Close</button>
    {!confirm&&!ref&&<button className="btn" disabled={busy||!body.trim()} onClick={()=>persist(false)}>Save draft</button>}
    {!confirm&&!ref&&(!saved||saved.status==="Saved")&&<button className="btn primary" disabled={busy} onClick={()=>ask(true)}>I applied</button>}
    </>}>
    <div className="form-scroll stack">
      <div><h3>{o.title}</h3><p className="hint">{o.company} · {o.location}</p></div>
      {confirm?<div className="jt-box"><h3>Did you submit this application?</h3><p>Confirm only after you sent the email or completed the employer’s form. This records today’s date in the tracker.</p>
        <div className="jt-row"><button className="btn" onClick={()=>ask(false)}>Not yet</button><button className="btn primary" disabled={busy} onClick={()=>persist(true)}>Confirm submission</button></div></div>:<>
      <div className="jt-row">
        <button className="text-btn" onClick={()=>{setRef(!ref);show("")}}>{ref?"Back to application":"Write a referral request"}</button>
        <button className="text-btn" onClick={()=>reset(ref)}><RotateCw/>Reset text</button>
      </div>
      {!ref&&email&&<p className="jt-box"><Mail size={17}/> To <strong>{email}</strong><br/>Check the original posting and the recipient before sending.</p>}
      {ref?<p className="hint">Copy this note to someone you know at {o.company}. No contact details are collected.</p>:<label className="field">Subject<input value={subject} maxLength={300} onChange={e=>setSubject(e.target.value)}/></label>}
      <label className="field">{ref?"Referral note":email?"Application email":"Cover note for the employer’s form"}<textarea rows={8} maxLength={8000} value={ref?refBody:body} onChange={e=>ref?setRefBody(e.target.value):setBody(e.target.value)}/></label>
      {!ref&&email&&<p className="hint"><Paperclip size={16}/> {cv?cv.name+" is included in the downloadable draft only.":"To attach a résumé to a downloaded draft, select it in your profile."} In Gmail, attach your file manually and press Send. {subject.includes("[Your name]")?"Replace [Your name] in the subject.":""}</p>}
      <div className="jt-row">
        <button className="btn" onClick={copy}><Copy/>Copy text</button>
        {!ref&&link&&<a className={"btn "+(email?"":"primary")} href={o.link} target="_blank" rel="noreferrer"><Globe/>{email?"Original post":"Open employer form"}</a>}
        {canSend&&<><button className="btn" onClick={async()=>{try{await downloadDraft(email,subject,body,cv);show("Open the .eml draft in a compatible email app. Check it before sending.")}catch{show("Download unavailable. Copy the text and attach your file manually.")}}}><Download/>Download draft</button>
        <a className="btn primary" href={"https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(email)+params} target="_blank" rel="noreferrer"><Mail/>Open Gmail</a></>}
      </div>
      {notice&&<p role="status" className="jt-box">{notice}</p>}
      <p className="hint"><FileText size={16}/> JobTrail prepares the text. You submit it yourself. Opening a link or saving a draft never marks a job as applied.</p>
      </>}
    </div></Modal>
}
export function Batch({openings,close}:Close&{openings:Opening[]}){
  const {data,cv}=useTrail()
  const [drafts,update]=useState(()=>openings.filter(o=>emailValid(o.contact||"")).map((o,i)=>{
    const saved=findSaved(data.jobs,o)
    const d=letter(o,data)
    return {email:o.contact!,company:o.company,title:o.title,id:o.id,subject:saved?.draft&&saved.subject?saved.subject:d.subject,body:saved?.draft||d.body,selected:i<5}
  }))
  const [status,note]=useState(""),[working,setWorking]=useState(false)
  const picked=drafts.filter(d=>d.selected)
  const valid=picked.length>0&&picked.length<=5&&picked.every(d=>d.subject.trim()&&!d.subject.includes("[Your name]")&&d.body.trim())
  async function download(){
    setWorking(true)
    try{const {downloadSet}=await import("./resume");await downloadSet(picked,cv);note("Downloaded. Open the .eml files in a compatible mail app and check each message before sending.")}
    catch{note("The download failed. Try preparing each role separately.")}
    finally{setWorking(false)}
  }
  return <Modal wide title="Prepare email drafts" onClose={close} footer={<><button className="btn" onClick={close}>Close</button><button className="btn primary" disabled={working||!valid} onClick={download}><Download/>Download ZIP ({picked.length})</button></>}>
    <div className="form-scroll stack">
      <p className="hint">Choose up to five saved roles. Review each address, subject and message. Edits here affect this download only. Nothing is sent or marked applied.</p>
      <div className="jt-box">{cv?"Each draft includes "+cv.name+".":"No résumé attached. To include one, select a file in your profile first."}</div>
      {drafts.map((d,i)=>{
        const change=(fields:Partial<typeof d>)=>update(drafts.map((v,n)=>n===i?{...v,...fields}:v))
        return <div key={d.id} className="jt-batch-item">
          <label><input type="checkbox" checked={d.selected} disabled={!d.selected&&picked.length>=5} onChange={e=>change({selected:e.target.checked})}/> {d.title} · {d.company}</label>
          {d.selected&&<><p className="hint">{d.email}</p>
          <label className="field">Subject<input maxLength={300} value={d.subject} onChange={e=>change({subject:e.target.value})}/></label>
          <label className="field">Email<textarea rows={5} maxLength={8000} value={d.body} onChange={e=>change({body:e.target.value})}/></label></>}
        </div>
      })}
      {!valid&&<p className="error">Select at least one role, complete each subject and message, and replace any [Your name] placeholders.</p>}
      <p role="status" className="hint">{status}</p>
    </div></Modal>
}
