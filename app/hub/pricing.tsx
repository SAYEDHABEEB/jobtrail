"use client"
import {useEffect,useState} from "react"
import {Check,ArrowRight} from "lucide-react"
import {useTrail} from "../ui"
import {plans,services,quote,display} from "./rates"
export default function Pricing(){
 const {guest,go,requestSignIn}=useTrail()
 const [employer,switchTo]=useState(false),[first,preview]=useState(true)
 const [joined,set]=useState<string[]>([]),[busy,wait]=useState(!guest),[message,tell]=useState("")
 useEffect(()=>{
  if(guest)return
  fetch("/api/market",{cache:"no-store"}).then(async r=>{
    if(!r.ok)throw Error()
    set((await r.json() as {requested:string[]}).requested)
  }).catch(()=>tell("Could not load your interest lists. Refresh to try again.")).finally(()=>wait(false))
 },[guest])
 async function toggle(service:string){
  if(guest)return requestSignIn()
  const add=!joined.includes(service)
  wait(true)
  try{
   const r=await fetch("/api/market",{method:"POST",headers:{"x-jobtrail":"1","content-type":"application/json"},body:JSON.stringify({action:"request",service,add})})
   if(!r.ok)throw Error()
   set(add?[...joined,service]:joined.filter(s=>s!==service))
   tell((add?"Joined the list for ":"Left the list for ")+service+".")
  }catch{tell("Could not save. Check your sign-in and retry.")}finally{wait(false)}
 }
 return <div className="rates">
 <header><small>JOBTRAIL &nbsp; / &nbsp; PRICING</small><h1>Start for free</h1><p>Courses, job search, tracking and basic vacancy posts stay free during the pilot.</p>
 <button className="btn" onClick={()=>go(employer?"Employers":"Courses")}>{employer?"Post a vacancy":"Explore courses"} <ArrowRight size={16}/></button></header>
 <div className="switches">{[[false,"Candidates"],[true,"Employers"]].map(([v,name])=><button key={String(name)} aria-pressed={employer===v} onClick={()=>switchTo(!!v)}>{name}</button>)}</div>
 <div className="offer"><div><h2>Launch prices</h2><p>30% off every paid option. New accounts get an extra 5% off the reduced price on their first purchase or first billing period.</p></div>
 <div className="switches" aria-label="Price preview"><button aria-pressed={first} onClick={()=>preview(true)}>New user</button><button aria-pressed={!first} onClick={()=>preview(false)}>Returning</button></div></div>
 <p>Preview only. Joining a list shares your account email with the site owner for that service. No payment or automatic renewal.</p>
 {message&&<div role="status">{message}</div>}
 <div className="rategrid">{plans.map(([base,unit,description,max],i)=>{
 if(employer!==(i>=6))return null
 const name=services[i],on=joined.includes(name)
 const price=(f:boolean)=>display(quote(base,f))+(max?" – "+display(quote(max,f)):"")
 return <article key={name} className="panel"><small>{first?"33.5% OFF":"30% OFF"}</small><h3>{name}</h3><p>{description}</p>
 <div className="price">{price(first)} <span>/ {unit}</span></div>
 <p>{i<2?"Hopin web rate":"Pilot base"} · {display(base*100)}{max?" – "+display(max*100):""}
 {first&&<><br/>{unit==="week"||unit==="month"?"Then ":"Returning users · "}{price(false)} / {unit}</>}</p>
 <button disabled={busy} className={"btn "+(on?"":"primary")} onClick={()=>toggle(name)}>{on?<><Check/>Joined · Leave list</>:guest?"Sign in to join list":"Join interest list"}</button></article>
 })}</div>
 <p>Premium uses <a href="https://hopinjobs.com/terms" rel="noreferrer" target="_blank">Hopin’s web and Android rates</a> as a price reference. Other services use JobTrail’s proposed base prices. Offers differ between platforms. Prices round to the nearest paise.</p></div>
}
