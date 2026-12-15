"use client"
import {useState, useEffect, useRef, createContext, useContext, type ReactNode, type ComponentProps} from "react";
import {X, Check, ChevronDown, Pencil, Trash2, MoreHorizontal, FileText, Plus, Layers, CodeXml, ChartColumn, BrainCircuit, Orbit, Sun, Waves, Boxes, Hexagon, Command, Gem, Flower, Mountain, Aperture} from "lucide-react"
import {type Data,type Job,type Role,type Stage,type Item,roles,stages,tones,uid} from "./model"

export type Page="Pricing"|"Automation"|"Employers"|"Courses"|"Discover"|"Dashboard"|"Applications"|"Pipeline"|"Schedule"|"Interview prep"|"Documents"|"My skills"|Role
export type Filter={status?:string,follow?:boolean,role?:string}
export type Confirm={title:string,description:string,label:string,action:()=>Promise<boolean>}
export type Trail={
  guest:boolean, requestSignIn:()=>void
  data:Data, jobs:Job[], now:Date, busy:boolean, cv:File|null,setCV:(f:File|null)=>void,
  run:(args:Record<string,unknown>)=>Promise<boolean>,
  save:(fields:Partial<Data>,note?:string)=>Promise<boolean>,
  update:(j:Job,note?:string)=>Promise<boolean>,
  go:(p:Page,filters?:Filter)=>void,
  edit:(job:Job,section?:string)=>void,
  info:(job:Job)=>void,
  change:(job:Job,status:Stage)=>void,
  remove:(job:Job)=>void,
  ask:(confirm:Confirm)=>void
}
export const TrailContext=createContext<Trail>(null!)
export const useTrail=()=>useContext(TrailContext)
export const roleIcons=[CodeXml,Layers,ChartColumn,BrainCircuit]
export const roleColors=["blue","purple","orange","green"]
export function RoleIcon({role}:{role:Role}){
  const index=roles.indexOf(role)
  const Icon=roleIcons[index]
  return <Icon className={roleColors[index]} size={19} />
}
export function Select({children,className="",...props}:ComponentProps<"select">){
  return <span className={"select "+className}><select {...props}>{children}</select><ChevronDown size={16}/></span>
}
export function Modal({onClose,title,children,wide=false,footer}:{onClose:()=>void,title:string,children:ReactNode,wide?:boolean,footer?:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    return ()=>{d.close()}
  },[])
  return <dialog aria-label={title} className={wide?"wide":""} ref={ref} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget && !wide)onClose()}}>
    <div className="modal-body">
      <div className="modal-head"><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={21}/></button></div>
      {children}
      {footer && <div className="modal-foot">{footer}</div>}
    </div>
  </dialog>
}
export function Pop({trigger,children,label,className="",align="right"}:{trigger:ReactNode,children:(close:()=>void)=>ReactNode,label:string,className?:string,align?:"left"|"right"}){
  const ref=useRef<HTMLDivElement>(null)
  const [open,setOpen]=useState(false)
  const [up,setUp]=useState(false)
  useEffect(()=>{
    if (!open)return
    function down(e:MouseEvent){if(!ref.current?.contains(e.target as Node))setOpen(false)}
    function key(e:KeyboardEvent){if(e.key==="Escape")setOpen(false)}
    document.addEventListener("pointerdown",down); document.addEventListener("keydown",key)
    return ()=>{document.removeEventListener("pointerdown",down);document.removeEventListener("keydown",key)}
  },[open])
  return <div className="pop" ref={ref}>
    <button aria-label={label} className={className} aria-expanded={open} onClick={()=>{
      const rect=ref.current!.getBoundingClientRect()
      setUp(rect.bottom+188>window.innerHeight&&rect.top>188); setOpen(!open)
    }}>{trigger}</button>
    {open&&<div className={"popover "+align+(up?" up":"")}>{children(()=>setOpen(false))}</div>}
  </div>
}
export function Mark({job}:{job:Job}){
  const marks=[Orbit,Layers,Mountain,Sun,Boxes,Waves,Hexagon,Aperture,Flower,Gem,Command]
  const bg=["#4268EF","#8556e8","#10a77d","#ff8c32","#de587b","#2189cd","#264cd6","#c88125","#209369","#6874da","#26334b"]
  const n=job.sample?Number(job.id.split("-")[1])%marks.length:job.company.charCodeAt(0)%marks.length
  const Logo=marks[n]
  return <span className={"mark logo"+n} aria-hidden="true" style={{background:bg[n]}}>{job.sample?<Logo size={22} strokeWidth={2.1}/>:job.company.trim().slice(0,1).toUpperCase()}</span>
}
export function Status({job}:{job:Job}){
  const {change,busy}=useTrail()
  return <span className={"pill "+tones[job.status]} onClick={e=>e.stopPropagation()}>
    <i/>{job.status}<ChevronDown size={14}/>
    <select disabled={busy} aria-label={"Status for "+job.company} value={job.status} onChange={e=>change(job,e.target.value as Stage)}>
      {stages.map(s=><option key={s}>{s}</option>)}
    </select>
  </span>
}
export function More({job}:{job:Job}) {
  const {info,edit,remove}=useTrail()
  return <div onClick={e=>e.stopPropagation()}><Pop label={"Actions for "+job.company} className="icon-btn" trigger={<MoreHorizontal size={20}/>}>
    {close=><><button onClick={()=>{close();info(job)}}><FileText/>View details</button><button onClick={()=>{close();edit(job)}}><Pencil/>Edit application</button><button className="danger-text" onClick={()=>{close();remove(job)}}><Trash2/>Delete</button></>}
  </Pop></div>
}
export function Checklist({items,setItems,editable=true,hint="Add a document",draft,emptyText="No documents yet."}:{items:Item[],setItems:(items:Item[])=>void,editable?:boolean,hint?:string,draft?:{value:string,set:(value:string)=>void},emptyText?:string}){
  const [local,setLocal]=useState("")
  const input=draft?draft.value:local, setInput=draft?draft.set:setLocal
  const {busy}=useTrail()
  function add(){
    if(!input.trim()||busy)return;
    setItems([...items,{id:uid(),name:input.trim(),done:false}]);setInput("")
  }
  return <div className="checklist">
    {items.map(item=><div className="check-row" key={item.id}>
      <label className={item.done?"done":""}><input type="checkbox" disabled={busy} checked={item.done} onChange={()=>setItems(items.map(v=>v.id===item.id?{...v,done:!v.done}:v))}/><span className="check"><Check size={15}/></span>{item.name}</label>
      {editable&&<button aria-label={"Remove "+item.name} type="button" className="icon-btn" disabled={busy} onClick={()=>setItems(items.filter(i=>i.id!==item.id))}><X size={17}/></button>}
    </div>)}
    {!items.length&&<p className="muted">{emptyText}</p>}
    {editable&&<div className="inline-input"><input placeholder={hint} maxLength={300} aria-label={hint} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();add()}}}/><button type="button" className="btn" disabled={!input.trim()||busy} onClick={add}><Plus/>Add</button></div>}
  </div>
}
export function Empty({title,text,action}:{title:string,text?:string,action?:ReactNode}){
  return <div className="empty"><strong>{title}</strong>{text&&<p>{text}</p>}{action}</div>
}
