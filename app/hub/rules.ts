import {type Data,type Job,roles,workTypes,dateKey,shift,openJob} from "../model"
import {type Opening,asJob,letter,findSaved,skillMatch,rank,risk,urlKey} from "../discovery"
import {z} from "zod"
export const ruleSchema=z.object({
 enabled:z.boolean(),role:z.enum(roles),work:z.enum(["Any",...workTypes]),kind:z.enum(["Any","Job","Internship"]),
 city:z.string().max(60),minimum:z.number().int().min(1).max(100),paid:z.boolean(),limit:z.number().int().min(1).max(10),
 follow:z.number().int().min(0).max(30),domain:z.string().max(180),auto:z.boolean()
}).refine(r=>!r.auto||(r.enabled&&validDomain(r.domain)))
export type Rules=z.infer<typeof ruleSchema>
export const defaults:Rules={enabled:false,role:"Data Analyst",work:"Any",kind:"Any",city:"",paid:false,minimum:50,limit:3,follow:5,domain:"",auto:false}
export const activitySchema=z.object({at:z.string().datetime(),event:z.string().max(320),count:z.number().int().min(0).max(10)})
export type Activity=z.infer<typeof activitySchema>
export function validDomain(s:string){
 return /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(s)&&!["gmail.com","googlemail.com","outlook.com","hotmail.com","icloud.com","proton.me","yahoo.com","live.com","example.com"].includes(s)
}
export const posting=z.object({
 company:z.string().trim().min(2).max(100),title:z.string().trim().min(4).max(140),role:z.enum(roles),type:z.enum(["Job","Internship"]),
 work:z.enum(["Remote","Hybrid","In-office"]),location:z.string().trim().min(2).max(90),
 amount:z.number().int().positive().max(5000000),description:z.string().trim().min(80).max(2500),
 skills:z.array(z.string().trim().min(1).max(45)).min(1).max(12)
}).refine(x=>{const body=[x.company,x.title,x.location,x.description,...x.skills].join(" ");return !risk(body)&&!/(?:https?:|www\.|@|whatsapp|telegram|\bunpaid\b|\bdeposit\b|\bfees?\b)/i.test(body)})
export type Posting=z.infer<typeof posting>
export type Receipt={id:string,post:string,role:string,company:string,created:number,state:string,automatic:boolean}
export type Vacancy=Posting&{id:string,state:string,domain:string,created:number,expires:number,email?:string}
export type Inbox={id:string,name:string,body:string,email:string,state:string,post:string,created:number}
export type Market={email:string,admin:boolean,own:Vacancy[],review:Vacancy[],inbox:Inbox[],outbox:Receipt[],interest:{service:string,email:string,created:number}[],requested:string[],updates:Record<string,string>,stats?:{users:number,posts:number,sent:number}}
export function toOpening(p:Vacancy):Opening{
 return {id:p.id,title:p.title,company:p.company,work:p.work,location:p.location,type:p.type,role:p.role,description:p.description,
   salary:"₹"+p.amount.toLocaleString("en-IN")+" / month",date:new Date(p.created).toISOString().slice(0,10),skills:p.skills,
   link:"",source:"JobTrail",domain:p.domain}
}
export function matches(o:Opening,d:Data,r:Rules){
 return o.role===r.role&&(r.kind==="Any"||r.kind===o.type)&&(r.work==="Any"||r.work===o.work)&&
   (!r.city.trim()||o.location.toLowerCase().includes(r.city.trim().toLowerCase()))&&
   (!r.paid||!!o.salary&&/₹|\bpaid\b|\bINR\b/i.test(o.salary)&&!/unpaid|no stipend/i.test(o.salary))&&
   !o.warning&&!risk(o.description)&&!!(o.domain||urlKey(o.link))&&skillMatch(o,d).ratio*100>=r.minimum
}
export function allowDirect(o:Opening,d:Data,r:Rules){
 return r.enabled&&r.auto&&validDomain(r.domain)&&o.domain===r.domain&&o.source==="JobTrail"&&o.id.startsWith("jt-")&&
  !!d.profile?.name.trim()&&!!d.profile.project.trim()&&matches(o,d,r)&&skillMatch(o,d).ratio===1&&o.skills.every(s=>d.known.some(k=>k.trim().toLowerCase()===s.toLowerCase()))
}
export function candidates(rows:Opening[],d:Data,r:Rules){
 const hits=rows.filter(o=>matches(o,d,r)&&!findSaved(d.jobs,o)).sort((a,b)=>rank(b,d)-rank(a,d))
 const output:Opening[]=[]
 for(const o of hits)if(!output.some(x=>x.id===o.id||(o.link&&urlKey(x.link)===urlKey(o.link))||(x.company.toLowerCase()===o.company.toLowerCase()&&x.title.toLowerCase()===o.title.toLowerCase())))output.push(o)
 return output
}
export function prepare(o:Opening,d:Data):Job{
 const {subject,body}=letter(o,d)
 return {...asJob(o,d),draft:body,subject,domain:o.domain}
}
export function withFollowups(data:Data,before:Job[],today:string){
 const days=data.rules?.follow
 if(!days||!data.rules?.enabled)return data
 const prior=new Map(before.map(j=>[j.id,j]))
 return {...data,jobs:data.jobs.map(j=>!j.sample&&j.status==="Applied"&&!j.follow&&prior.get(j.id)?.status!=="Applied"?{...j,follow:shift(j.applied||today,days)}:j)}
}
export function calendar(jobs:Job[],now:Date){
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z"
 const clean=(s:string)=>s.replace(/\\/g,"\\\\").replace(/\r?\n|\r/g," ").replace(/[,;]/g,v=>"\\"+v)
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JobTrail//Reminders//EN","CALSCALE:GREGORIAN"]
 function push(id:string,title:string,at:Date,minutes:number){
  if(!Number.isFinite(+at)||+at<=+now)return
  lines.push("BEGIN:VEVENT","UID:"+clean(id)+"@jobtrail","DTSTAMP:"+stamp(now),"DTSTART:"+stamp(at),"DTEND:"+stamp(new Date(+at+minutes*60000)),"SUMMARY:"+clean(title),"BEGIN:VALARM","TRIGGER:-PT30M","ACTION:DISPLAY","DESCRIPTION:JobTrail reminder","END:VALARM","END:VEVENT")
 }
 for(const j of jobs.filter(j=>!j.sample&&openJob(j))){
  if(j.follow)push(j.id+"-follow","Follow up with "+j.company,new Date(j.follow+"T10:00:00"),15)
  for(const m of j.meetings)push(m.id,"Interview · "+j.company+" · "+j.title,new Date(m.at),45)
 }
 if(lines.length===4)return ""
 return [...lines,"END:VCALENDAR",""].map(line=>{
  let folded="",size=0
  for(const char of line){const bytes=new TextEncoder().encode(char).length;if(size+bytes>74){folded+="\r\n ";size=1}folded+=char;size+=bytes}
  return folded
 }).join("\r\n")
}
export const indiaDay=(n=Date.now())=>new Date(n+19800000).toISOString().slice(0,10)

