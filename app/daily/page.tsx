"use client"
import {useEffect,useState} from 'react'

type Match={company:string,title:string,location:string,url:string,pay:string,hiring:string,skills:string,score:number}
type Report={checked:string,status:string,matches:Match[]}
export default function Daily(){
 const [report,setReport]=useState<Report|null>(null)
 const [error,setError]=useState(false)
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/jobtrail-daily.json',{cache:'no-store',signal:controller.signal}).then(async r=>{
   if(!r.ok)throw Error()
   const result=await r.json()
   if(!Array.isArray(result?.matches)||!result.checked)throw Error()
   setReport(result)
  }).catch(()=>{if(!controller.signal.aborted)setError(true)})
  return ()=>controller.abort()
 },[])
 return <main style={{maxWidth:780,margin:'auto',padding:'36px 20px',font:'16px/1.6 system-ui',color:'#163342',background:'#f7faf9',minHeight:'100vh'}}>
  <a href="/" style={{color:'#03695c'}}>← JobTrail</a>
  <h1 style={{fontSize:34,fontWeight:700,marginTop:24}}>Daily shortlist</h1>
  <p>Remote across India · Hyderabad · Paid roles</p>
  {error?<p role="alert">Report unavailable. Check the latest scheduled run.</p>:!report?<p>Loading employer report…</p>:<>
   <header style={{background:'#103c39',color:'white',padding:20,borderRadius:16,margin:'24px 0'}}>
    <strong>{report.status}</strong><p>Last scan · {report.checked}</p>
   </header>
   {!report.matches.length&&<p>No roles met every filter in the responding feeds. The next search is scheduled for 8 AM IST.</p>}
   {report.matches.map(j=><article key={j.url} style={{padding:20,background:'white',border:'1px solid #c3dbd3',borderRadius:14,marginBottom:14}}>
    <strong>{j.company} · {j.location}</strong><h2 style={{fontSize:22,fontWeight:650}}>{j.title}</h2>
    <p>{j.pay}</p><p>{j.hiring}</p><p>Skill keywords · {j.skills}</p>
    {/^https:\/\//i.test(j.url)&&<a href={j.url} target="_blank" rel="noreferrer" style={{color:'#00695c',textDecoration:'underline'}}>View employer listing ↗</a>}
   </article>)}
   <p style={{marginTop:28,fontSize:14}}>Check pay, eligibility and interview arrangements directly with the employer. Never pay to apply.</p>
  </>}
  <a href="https://github.com/SAYEDHABEEB/jobtrail/blob/main/DAILY.md" style={{color:'#00695c'}}>Latest private report and unavailable feeds ↗</a>
 </main>
}
