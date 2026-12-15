// Run from the repository root with node --import tsx --test tests/discovery.test.mts
import assert from "node:assert/strict"
import test from "node:test"
import {initialData} from "../app/model"
import {featured} from "../app/featured"
import {asJob,asOpening,findSaved,extractSkills,rank,skillMatch,parseNotice,letter,risk,urlKey,emailValid} from "../app/discovery"
import {normalize,boards} from "../app/boards"
import {draftBytes,readResume} from "../app/resume"

test("new account and saved draft keep sample data out of submissions",()=>{
 const data=initialData()
 assert.equal(data.showSamples,false)
 const job=asJob(featured[0],data)
 assert.equal(job.applied,"")
 assert.equal(job.status,"Saved")
 assert.equal(job.sample,false)
 assert.equal(asOpening(job).id,featured[0].id)
})
test("a reposted opportunity is recognized even with tracking parameters",()=>{
 const job=asJob(featured[0],initialData())
 assert.equal(findSaved([job],{...featured[0],id:"new",link:job.link+"?utm_source=mobile"}),job)
 assert.equal(findSaved([job],featured[1]),undefined)
})
test("résumé parser handles skill aliases and word boundaries",async()=>{
 const text=await readResume(new File(["JavaScript, Next.js, Python and PowerBI"],"test.txt"))
 assert.deepEqual(extractSkills(text),["Python","Power BI","Next.js","JavaScript"])
 assert.ok(!extractSkills("I go running").includes("Go"))
})
test("preferred role and confirmed skills affect ranking, learning items never enter a pitch",()=>{
 const data={...initialData(),profile:{name:"Candidate",project:"I built a dashboard.",preferredRole:"Data Analyst",preferredWork:"Remote"},known:["python","sql"],learn:["Pandas"]}
 const o=featured[2]
 assert.equal(skillMatch(o,data).match.length,2)
 assert.ok(rank(o,data)>rank(featured[1],data))
 assert.ok(!letter(o,data).body.includes("Pandas"))
 assert.match(letter(o,data).body,/dashboard/)
 assert.match(letter(o,data,true).body,/referring me/)
 assert.match(letter(featured[6],data).subject,/IIT-IN-108.*Candidate/)
})
test("hiring post imports role, city and recruiter instructions",()=>{
 const p=parseNotice("Data Analyst Intern at Example\nLocation: Hyderabad\nRemote, Python\nApply to team@example.org")
 assert.equal(p.title,"Data Analyst Intern")
 assert.equal(p.company,"Example")
 assert.equal(p.type,"Internship")
 assert.equal(p.role,"Data Analyst")
 assert.equal(p.work,"Remote")
 assert.equal(p.contact,"team@example.org")
 assert.equal(p.location,"Hyderabad")
})
test("payment and sensitive-data requests trigger a warning",()=>{
 assert.ok(risk("A processing fee of ₹199 is required for final submission"))
 assert.ok(risk("Send your OTP"))
 assert.equal(risk("We never charge an application fee."),"")
 assert.equal(urlKey("javascript:alert(1)"),"")
 assert.equal(urlKey("https://login:pass@employer.invalid"),"")
 assert.equal(emailValid("a@example.org\nBcc: b@example.org"),false)
})
const job={title:"Data Analyst Intern",location:"Bengaluru, India",jobUrl:"https://jobs.example.org/jobs/12",descriptionPlain:"SQL and Python",isRemote:true}
test("Ashby listings respect visibility, geography and role limits",()=>{
 assert.equal(normalize(boards[1],job)?.work,"Remote")
 assert.equal(normalize(boards[1],{...job,isListed:false}),null)
 assert.equal(normalize(boards[1],{...job,location:"NYC"}),null)
 assert.equal(normalize(boards[1],{...job,title:"Senior Data Scientist"}),null)
 assert.equal(normalize(boards[1],{...job,descriptionPlain:"Pay a registration fee"}),null)
})
test("Greenhouse descriptions are converted to plain text",()=>{
 const o=normalize(boards[2],{id:111,title:"Full-stack Intern",location:{name:"Pune, India"},content:"&lt;p&gt;React and SQL&lt;/p&gt;",absolute_url:job.jobUrl})
 assert.equal(o?.description,"React and SQL")
 assert.equal(o?.role,"Full Stack Developer")
})
test("Lever uses all listed locations and workplace type",()=>{
 const o=normalize(boards[0],{text:"Data Analyst Intern",categories:{location:"Singapore",allLocations:["Singapore","Hyderabad"]},hostedUrl:job.jobUrl,workplaceType:"remote"})
 assert.equal(o?.type,"Internship")
 assert.equal(o?.work,"Remote")
})
test("downloadable draft is unsent and contains only the chosen attachment",async()=>{
 const raw=await draftBytes("jobs@example.org","Analyst internship","Hello",new File(["Demo CV"],"CV.txt"))
 const txt=new TextDecoder().decode(raw)
 assert.match(txt,/X-Unsent: 1/)
 assert.match(txt,/To: jobs@example.org/)
 assert.match(txt,/attachment; filename="CV.txt"/)
 assert.ok(txt.includes(btoa("Demo CV")))
})
