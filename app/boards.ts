import {type Opening, type BoardResult,extractSkills,getWork,inferRole,risk,urlKey} from "./discovery"
export const boards=[
  ["lever","portcast","Portcast"],["ashby","sarvam","Sarvam"],["greenhouse","enterpret","Enterpret"],
  ["ashby","bolna","Bolna AI"],["ashby","ema","Ema"],["lever","drivetrain","Drivetrain"],
  ["greenhouse","razorpaysoftwareprivatelimited","Razorpay"],["greenhouse","instawork","Instawork"],
  ["ashby","Meraki-Labs","Meraki Labs"],["ashby","altimate","Altimate.ai"],
  ["lever","Onehouse","Onehouse"],["ashby","aistudio","AiStudio"]
] as const
export type Board=typeof boards[number]
function endpoint([kind,slug]:Board){
  if(kind==="greenhouse")return "https://boards-api.greenhouse.io/v1/boards/"+slug+"/jobs?content=true"
  if(kind==="lever")return "https://api.lever.co/v0/postings/"+slug+"?mode=json"
  return "https://api.ashbyhq.com/posting-api/job-board/"+slug
}
const clean=(raw:unknown)=>String(raw||"").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&nbsp;|&#160;/g," ").replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g," ").trim()
type RecordData={text?:string,title?:string,location?:string|{name?:string},categories?:{location?:string,commitment?:string,allLocations?:string[]},absolute_url?:string,jobUrl?:string,hostedUrl?:string,applyUrl?:string,id?:string|number,descriptionPlain?:string,content?:string,lists?:{text:string,content:string}[],employmentType?:string,isListed?:boolean,isRemote?:boolean,workplaceType?:string,publishedAt?:string,first_published?:string,createdAt?:number}
export function normalize([kind,slug,company]:Board,j:RecordData):Opening|null{
  if(!j||j.isListed===false)return null
  const title=clean(j.text||j.title).slice(0,210)
  const role=inferRole(title)
  if(!role||/\b(sr|principal|senior|manager|lead|head|director|staff|architect|vp|ii[i]?|iv)\b/i.test(title))return null
  const location=clean(j.categories?.allLocations?.join(", ")||j.categories?.location||(typeof j.location==="object"?j.location.name:j.location))
  if(!/\b(india|bengaluru|bangalore|pune|hyderabad|gurugram|gurgaon|delhi|noida|mumbai|chennai|kolkata|ahmedabad|kochi|worldwide|global remote)\b/i.test(location))return null
  const link=j.absolute_url||j.jobUrl||j.hostedUrl||j.applyUrl||""
  if(!urlKey(link)||link.length>2000)return null
  const full=clean([j.descriptionPlain,j.content,...(j.lists||[]).map(l=>l.content)].join(" ")).slice(0,26000)
  if(risk(full)||/\b(?:[4-9]|\d\d)\+?\s+(?:years|yrs)\s+(?:of )?(?:relevant |professional |work )?experience/i.test(full))return null
  const type=/\b(intern|internship|interns|internships|trainee)\b/i.test(title+" "+(j.employmentType||j.categories?.commitment||""))?"Internship":"Job"
  const work=getWork([j.workplaceType,j.isRemote?"remote":"",location,title].join(" "))
  const stamp=j.publishedAt||j.first_published||j.createdAt
  const date=stamp&&Number.isFinite(+new Date(stamp))?new Date(stamp).toISOString().slice(0,10):undefined
  const id=kind+"-"+slug+"-"+(j.id||urlKey(link).split("/").at(-1))
  const summary=full.slice(0,440).replace(/\s+\S*$/,"")+(full.length>440?"…":"")
  return {id:id.slice(0,298),company,title,location:location.slice(0,245),type,work,role,link,date,
    source:kind==="greenhouse"?"Greenhouse":kind==="lever"?"Lever":"Ashby",description:full.length>440?summary:full,
    skills:extractSkills(title+" "+full).slice(0,14)}
}
async function getBoard(b:Board):Promise<Opening[]>{
  const response=await fetch(endpoint(b),{headers:{Accept:"application/json"},redirect:"error",credentials:"omit",referrerPolicy:"no-referrer"})
  if(!response.ok||+(response.headers.get("content-length")||0)>5500000)throw Error("HTTP "+response.status)
  const body=await response.json() as RecordData[]|{jobs:RecordData[]}
  const items=Array.isArray(body)?body:body.jobs
  if(!Array.isArray(items))throw Error("HTTP "+response.status)
  return items.slice(0,450).map(j=>normalize(b,j)).filter((j):j is Opening=>!!j).slice(0,45)
}
let cached:BoardResult|undefined
let inflight:Promise<BoardResult>|undefined
async function refresh(){
  const boardsRead:string[]=[],all=new Map<string,Opening>()
  const failures:string[]=[]
  const results=await Promise.allSettled(boards.map(b=>Promise.race([getBoard(b),new Promise<Opening[]>((_,reject)=>setTimeout(()=>reject(Error("Timed out")),9000))])))
  for(const [index,r] of results.entries()){
    if(r.status!=="fulfilled"){
      failures.push(r.reason instanceof Error&&/^HTTP [0-9]{3}$/.test(r.reason.message)?r.reason.message:r.reason?.message==="Timed out"?"timeout":r.reason?.name==="SyntaxError"?"non-JSON":"network")
      continue
    }
    boardsRead.push(boards[index][1])
    for(const o of r.value)all.set(urlKey(o.link),o)
  }
  return {failures,openings:[...all.values()].slice(0,240),boards:boardsRead,sources:boardsRead.length,total:boards.length,checkedAt:new Date().toISOString()}
}
export async function getOpenings(){
  if(cached&&Date.now()-Date.parse(cached.checkedAt)<(cached.sources?900000:30000))return cached
  if(!inflight)inflight=refresh().then(r=>cached=r).finally(()=>{inflight=undefined})
  return inflight
}
