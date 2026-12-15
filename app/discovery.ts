import {type Job, type Role, type Data, roles, newJob, dateKey} from "./model"

export type Opening = {
  id:string, domain?:string, title:string, company:string, role:Role, work:Job["work"], location:string,
  type:"Internship"|"Job", link:string, source:string, description:string,
  salary?:string, contact?:string, subject?:string, date?:string, checked?:string,
  skills:string[], warning?:string
}
export type BoardResult = {failures?:string[],openings:Opening[], checkedAt:string, sources:number, total:number, boards:string[]}
const terms = ["Python","SQL","Excel","Spreadsheets","Pandas","NumPy","Power BI","Tableau","Matplotlib","Google Sheets","PostgreSQL","MySQL","SQLite","MongoDB","React","Next.js","TypeScript","JavaScript","HTML","CSS","Git","Node.js","Express","Java","C++","C#","Go","Django","Flask","FastAPI","APIs","Docker","Kubernetes","Linux","AWS","Azure","GCP","Supabase","Tailwind CSS","Figma","Machine learning","Deep learning","Statistics","TensorFlow","PyTorch","Scikit-learn","NLP","RAG","LLMs","Spark","Data visualization","Testing","Analytics","Data structures","Algorithms","System design"]
const aliases:Record<string,string[]> = {
  "Spreadsheets":["spreadsheet","excel","google sheets"],"Power BI":["powerbi"],"APIs":["api","rest apis","RESTful"],"Node.js":["nodejs","node js"],"Next.js":["nextjs","next js"],
  "React":["reactjs","react.js"],"Git":["git version control"],"PostgreSQL":["postgres"],"LLMs":["llm","large language models"],
  "Machine learning":["ML","machine-learning"],"Go":["golang"],"Tailwind CSS":["tailwind"],"Scikit-learn":["sklearn"],"Data visualization":["data visualisation"]
}
const dict=terms.map(skill=>({skill,test:new RegExp("(^|[^a-zA-Z0-9])(?:"+(skill==="Go"?["golang","go programming","go language"]:[skill,...(aliases[skill]||[])]).map(s=>s.replace(/[.*+?^$()|[\]\\]/g,"\\$&")).join("|")+")(?![a-zA-Z0-9])","i")}))
export function extractSkills(text:string){
  return dict.filter(t=>t.test.test(text)).map(t=>t.skill)
}
export function inferRole(title:string):Role|undefined{
  if(/data scien|machine learning|\bML\b|AI engineer|applied ai|research engineer|generative AI|AI\/ML/i.test(title))return roles[3]
  if(/analyst|analytics|business intelligence|data analysis|data engineer|\bBI\b/i.test(title))return roles[2]
  if(/full[ -]?stack/i.test(title))return roles[1]
  if(/software|developer|frontend|back[ -]?end|engineer|\bsde\b|front[ -]?end|programmer/i.test(title))return roles[0]
}
export function getWork(t:string):Job["work"]{
  if(/\bhybrid\b/i.test(t))return "Hybrid"
  if(/\b(on[ -]?site|in[ -]?office|office[ -]based|work from office|wfo|not remote|no remote)\b/i.test(t))return "In-office"
  if(/\b(remote|work from home|wfh)\b/i.test(t))return "Remote"
  return "Unspecified"
}
export function risk(text:string){
  const stripped=text.replace(/[^.!?\n]*(?:never (?:ask|charge|request)|no (?:payment|fees?|registration fee)|do not (?:charge|pay|ask)|don't (?:charge|pay|ask)|without (?:any )?fee)[^.!?\n]*/gi,"")
  if(/(?:processing|placement|security|registration|application|training|onboarding|assessment|certificate|refundable|joining|interview)\s+(?:fees?|deposit|charges?|payment)|pay\s*(?:₹|rs\.?|\d+ (?:inr|rupees))|paid training (?:course|program)|payment (?:required|link)|pay to (?:apply|join)/i.test(stripped))return "Possible fee or deposit. Check the original source and never pay to apply."
  if(/\b(otp|one.time password|upi pin|bank (?:details|account number)|guaranteed placement|guaranteed job)\b/i.test(stripped))return "This post may request sensitive information or guarantee a job. Verify the employer independently."
  return ""
}
export function urlKey(raw:string){
  try{
    const u=new URL(raw)
    if(u.protocol!=="https:"||u.username||u.password)return ""
    for(const k of [...u.searchParams.keys()])if(/^(utm_|gh_src$|source$|ref$|lever-)/i.test(k))u.searchParams.delete(k)
    return u.origin+u.pathname.replace(/\/(apply\/?)?$/,"")+u.search
  }catch{return ""}
}
export function emailValid(raw:string){
  return raw.length<=254&&/^[A-Z0-9_+.-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(raw)&&!raw.includes("..")
}
export function findSaved(jobs:Job[],o:Opening){
  return jobs.find(j=>!j.sample&&(j.listingId===o.id||
    (urlKey(o.link)&&urlKey(j.link)===urlKey(o.link)&&
      (o.title.toLowerCase()===j.title.toLowerCase()||/jobs\.lever\.co|greenhouse\.io|ashbyhq\.com/.test(o.link)))||
    (!!o.contact&&j.contact?.toLowerCase()===o.contact.toLowerCase()&&j.title.toLowerCase()===o.title.toLowerCase())))
}
export function skillMatch(o:Opening,data:Pick<Data,"known">){
  const known=new Set([...data.known,...extractSkills(data.known.join(", "))].map(x=>x.toLowerCase()))
  const match=o.skills.filter(s=>known.has(s.toLowerCase()))
  const remaining=o.skills.filter(s=>!known.has(s.toLowerCase()))
  return {match,remaining,ratio:o.skills.length?match.length/o.skills.length:0}
}
export function rank(o:Opening,data:Data){
  const p=data.profile
  return (p?.preferredRole===o.role?45:0)+(p?.preferredWork===o.work?25:0)+skillMatch(o,data).ratio*55+
  (o.type==="Internship"?10:0)+(o.work==="Remote"?4:0)+(o.checked?0:1)-(o.warning?100:0)
}
export function asJob(o:Opening,data:Data,applied=false):Job{
  const {match,remaining}=skillMatch(o,data)
  return {...newJob(o.role),listingId:o.id,domain:o.domain,contact:o.contact,subject:o.subject,category:o.type,
    title:o.title,company:o.company,location:o.location,work:o.work,source:o.source,link:o.link,
    salary:o.salary||"",description:o.description,status:applied?"Applied":"Saved",applied:applied?dateKey():"",
    known:match.join(", "),learn:remaining.join(", ")}
}
export function asOpening(j:Job):Opening{
  return {id:j.listingId||j.id,title:j.title,company:j.company,domain:j.domain,role:j.role,type:j.category||(/intern/i.test(j.title)?"Internship":"Job"),
    work:j.work,location:j.location,link:j.link,source:j.source,description:j.description,contact:j.contact,subject:j.subject,salary:j.salary,
    skills:extractSkills([j.known,j.learn,j.description].join(", ")),warning:risk(j.description)}
}
export function letter(o:Opening,data:Data,referral=false){
  const known=skillMatch(o,data).match.slice(0,4)
  const name=data.profile?.name.trim()||""
  const project=data.profile?.project.trim()||""
  const title=o.title
  const subject=referral?"Referral request for "+title:(o.subject||("Application for "+title+(name?" – "+name:""))).replace("{name}",name||"[Your name]")
  const body=[referral?"Hello,":"Dear "+o.company+" hiring team,",
    referral?"I’m interested in the "+title+" position at "+o.company+". Would you be comfortable referring me if my background looks relevant?":
    "I’m applying for the "+title+" position at "+o.company+".",
    known.length?"My relevant skills include "+known.join(", ")+".":"",
    project,referral&&o.link?"Job posting: "+o.link:"",
    "Thank you for your time and consideration.","Best regards,"+(name?"\n"+name:"")].filter(Boolean).join("\n\n")
  return {subject:subject.slice(0,300),body}
}
export function parseNotice(s:string){
  const get=(k:string)=>s.match(new RegExp("^(?:"+k+")\\s*[:–\\-]\\s*(.+)$","im"))?.[1]?.trim()||""
  const title=(get("role|job title|position|title")||s.trim().split(/\n/)[0].replace(/^(?:we.re hiring|hiring|opening for)\s*[:\-–]?\s*/i,"").split(/\s+(?:at|@|\|)\s+/i)[0]).slice(0,160)
  const company=(get("company|organisation|organization|employer")||s.match(/^[^\n]*? (?:at|@) ([^\n|,]+)/i)?.[1]||"").slice(0,150)
  const link=s.match(/https:\/\/[^\s<>"']+/i)?.[0].replace(/[),.;]+$/,"")||""
  const mail=s.split(/\n/).find(l=>/apply|resume|résumé|cv|send|email|share/i.test(l)&&l.includes("@"))?.match(/[a-z0-9_+.-]+@[a-z0-9.-]+\.[a-z]{2,}/i)?.[0]||""
  const location=(get("location|city")||s.match(/\b(hyderabad|bengaluru|bangalore|mumbai|pune|india|chennai|delhi|noida|gurugram|kolkata)\b/i)?.[0]||"").slice(0,200)
  return {title,company,link,contact:emailValid(mail)?mail:"",location,work:getWork(s),role:inferRole(title)||roles[0],type:/\bintern(?:ship)?\b/i.test(s)?"Internship" as const:"Job" as const}
}
