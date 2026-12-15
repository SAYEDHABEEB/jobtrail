import {services} from "../../hub/rates"
import {db,member,local,reply,fail,visible,type PostRow,courseNotes} from "../../hub/server"
import {posting,validDomain} from "../../hub/rules"
import {z} from "zod"
export const dynamic="force-dynamic"
const service=z.enum(services)
export async function GET(req:Request){
 if(new URL(req.url).searchParams.has("lessons"))return reply(await courseNotes())
 const user=await member()
 if(!user)return fail("Please sign in.",401)
 const q=db()
 const [own,inbox,outbox,requests]=await q.batch([
  q.prepare("SELECT * FROM job_posts WHERE owner=? ORDER BY created DESC LIMIT 100").bind(user.id),
  q.prepare("SELECT s.id,s.post,s.state,s.created,s.payload FROM submissions s JOIN job_posts p ON s.post=p.id WHERE p.owner=? ORDER BY s.created DESC LIMIT 500").bind(user.id),
  q.prepare("SELECT s.id,s.post,s.state,s.created,json_extract(s.payload,'$.automatic') AS automatic,json_extract(p.content,'$.company') AS company,json_extract(p.content,'$.title') AS role FROM submissions s JOIN job_posts p ON s.post=p.id WHERE s.applicant=? ORDER BY s.created DESC LIMIT 300").bind(user.id),
  q.prepare("SELECT service FROM service_requests WHERE owner=?").bind(user.id)])
 const extra:Record<string,unknown>={review:[],interest:[],updates:{}}
 if(user.admin){
  const review=await q.prepare("SELECT * FROM job_posts WHERE state IN ('Pending','Live') AND expires>? ORDER BY state DESC,created ASC LIMIT 300").bind(Date.now()).all<PostRow>()
  extra.review=review.results.map(r=>({...visible(r),email:r.email}))
  extra.interest=(await q.prepare("SELECT email,service,created FROM service_requests ORDER BY created DESC LIMIT 150").all()).results
  extra.stats=await q.prepare("SELECT (SELECT count(*) FROM trackers) users,(SELECT count(*) FROM job_posts) posts,(SELECT count(*) FROM submissions) sent").first()
  extra.updates=await courseNotes()
 }
 return reply({...extra,email:user.email,admin:user.admin,own:(own.results as PostRow[]).map(visible),
  inbox:(inbox.results as {payload:string}[]).map(({payload,...r})=>({...r,...JSON.parse(String(payload))})),outbox:outbox.results,requested:(requests.results as {service:string}[]).map(r=>r.service)})
}
export async function POST(req:Request){
 const user=await member()
 if(!user||!local(req))return fail("Sign in again to continue.",403)
 const x=await req.json().catch(()=>null) as Record<string,unknown>|null
 if(!x)return fail("Missing request.")
 const q=db(),id=typeof x.id==="string"?x.id:"",now=Date.now()
 if(x.action==="post"){
  const parsed=posting.safeParse(x.post)
  if(!parsed.success)return fail("Complete all fields. Use 80–2500 characters for the description, 1–12 skills and positive monthly pay. Avoid contact links and applicant fees.")
  const domain=user.email.split("@").at(-1)||""
  if(!validDomain(domain)&&!import.meta.env.DEV)return fail("Use a company email on your ChatGPT account to submit a vacancy.")
  const result=await q.prepare("INSERT INTO job_posts (id,owner,email,state,created,expires,content) SELECT ?,?,?,'Pending',?,?,? WHERE (SELECT count(*) FROM job_posts WHERE owner=? AND created>?)<5 AND NOT EXISTS (SELECT 1 FROM job_posts WHERE owner=? AND state IN ('Pending','Live') AND expires>? AND content=?)").bind("jt-"+crypto.randomUUID(),user.id,user.email,now,now+30*86400000,JSON.stringify(parsed.data),user.id,now-86400000,user.id,now,JSON.stringify(parsed.data)).run()
  return result.meta.changes?reply({ok:true}):fail("Duplicate listing or daily limit reached.",409)
 }
 if(x.action==="request"){
  const item=service.safeParse(x.service)
  if(!item.success||typeof x.add!=="boolean")return fail("Unknown request.")
  if(x.add)await q.prepare("INSERT OR IGNORE INTO service_requests VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),user.id,user.email,item.data,now).run()
  else await q.prepare("DELETE FROM service_requests WHERE owner=? AND service=?").bind(user.id,item.data).run()
  return reply({ok:true})
 }
 if(x.action==="lesson"&&user.admin){
  if(!/^(analyst|software|science|fullstack)\/([1-9]|1[0-6])$/.test(id)||typeof x.note!=="string"||x.note.length>2000)return fail("Check lesson or note.")
  if(!x.note.trim())await q.prepare("DELETE FROM lesson_updates WHERE id=?").bind(id).run()
  else await q.prepare("INSERT OR REPLACE INTO lesson_updates (id,note,updated) VALUES (?,?,?)").bind(id,x.note.trim(),now).run()
  return reply({ok:true})
 }
 let stmt:D1PreparedStatement|undefined
 if(x.action==="close")stmt=q.prepare("UPDATE job_posts SET state='Closed' WHERE id=? AND owner=? AND state IN ('Live','Pending')").bind(id,user.id)
 if(x.action==="moderate"&&user.admin&&(x.state==="Live"||x.state==="Declined")){
  stmt=q.prepare("UPDATE job_posts SET state=? WHERE id=? AND state=? AND expires>? AND (owner<>? OR ?='Declined')").bind(x.state,id,x.state==="Live"?"Pending":x.previous==="Live"?"Live":"Pending",now,user.id,x.state)
 }
 if(x.action==="status"&&typeof x.state==="string"&&["Screening","Interview","Offer","Rejected"].includes(x.state)){
  stmt=q.prepare("UPDATE submissions SET state=? WHERE id=? AND state<>'Withdrawn' AND post IN (SELECT id FROM job_posts WHERE owner=?)").bind(x.state,id,user.id)
 }
 if(x.action==="withdraw")stmt=q.prepare("UPDATE submissions SET state='Withdrawn',payload='{}' WHERE id=? AND applicant=? AND state<>'Withdrawn'").bind(id,user.id)
 if(!stmt)return fail("Action unavailable.",403)
 return (await stmt.run()).meta.changes?reply({ok:true}):fail("No change. Check access or reload this listing.",409)
}
