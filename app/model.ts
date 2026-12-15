export const roles = ["Software Developer", "Full Stack Developer", "Data Analyst", "Data Scientist"] as const;
export const stages = ["Saved","Applied","Screening","Interview","Offer","Rejected","Withdrawn"] as const;
export const workTypes = ["Remote", "Hybrid", "In-office", "Unspecified"] as const;
export const kinds = ["Video call","Phone call","In person","Online test"] as const;
export const topics = ["General", ...roles] as const;
export type Role = typeof roles[number];
export type Stage = typeof stages[number];
export type Topic = typeof topics[number];
export type Item = { id:string, name:string, done:boolean };
export type Question = { id:string, topic:Topic, question:string, answer:string }
export type Meeting = {id:string, at:string, round:string, kind:typeof kinds[number], place:string};
export type Job = {
  id:string, domain?:string, listingId?:string, contact?:string, subject?:string, category?:"Job"|"Internship", draft?:string, sample:boolean, company:string, title:string, role:Role, status:Stage, work:typeof workTypes[number],
  location:string, salary:string, source:string, link:string, applied:string, follow:string, meetings:Meeting[],
  description:string, prep:string, notes:string, docs:Item[], known:string, learn:string
}
export type MatchProfile = {name:string, project:string, preferredRole:string, preferredWork:string}
export type Learning = {
  completed:Record<string,{due:string,stage:number}>, notes:Record<string,string>, checks:string[], last?:string
}
export type Data = { rules?:import('./hub/rules').Rules, activity?:import('./hub/rules').Activity[], learning?:Learning, profile?:MatchProfile, jobs:Job[], showSamples:boolean, known:string[], learn:string[], docs:Item[], questions:Question[] }
export const tones:Record<Stage,string> = {Saved:"slate",Applied:"blue",Screening:"orange",Interview:"purple",Offer:"green",Rejected:"red",Withdrawn:"gray"}
export const color:Record<Stage,string> = {Saved:"#7e95b1",Applied:"#4c8cf6",Screening:"#f9ac49",Interview:"#9875ee",Offer:"#20b691",Rejected:"#f47981",Withdrawn:"#a9b1bd"}
export function uid(){return crypto.randomUUID() as string}
export function dateKey(d=new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")
}
export function shift(day:string,n:number){
  const d = new Date(day+"T12:00:00"); d.setDate(d.getDate()+n);return dateKey(d)
}
export function fmt(day:string,mode:"short"|"month"|"long"|"full"="short") {
  if (!day) return "—"
  const d=new Date(day+"T12:00:00");
  const month=d.toLocaleDateString("en-US",{month:"short"});
  if(mode==="month") return month;
  if(mode==="full") return d.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  return month+" "+d.getDate()+(mode==="long" || d.getFullYear()!==new Date().getFullYear()?", "+d.getFullYear():"")
}
export function localTime(at:string){
  const d=new Date(at)
  return dateKey(d)+"T"+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")
}
export function timeLabel(at:string){
  return new Date(at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})
}
export function openJob(j:Job){return !["Rejected","Withdrawn"].includes(j.status)}
export function newJob(role:Role="Software Developer"):Job {
  return {id:uid(), sample:false, company:"", role, title:"", status:"Applied", work:"Remote", location:"",salary:"", source:"",link:"",applied:dateKey(),follow:"",meetings:[],description:"",prep:"",notes:"",docs:[],known:"",learn:""}
}
export type Event = {id:string, date:string, job:Job, meeting?:Meeting, past:boolean, order:number}
export function agenda(jobs:Job[], now:Date):Event[] {
  const events:Event[]=[];
  for (const job of jobs){
    if(job.follow && openJob(job))events.push({id:job.id,date:job.follow,job,past:false,order:+new Date(job.follow+"T18:00")})
    for(const m of job.meetings){
      const at=new Date(m.at)
      events.push({id:m.id,date:dateKey(at),job,meeting:m,past:+at<+now || !openJob(job),order:+at})
    }
  }
  return events.sort((a,b)=>a.order-b.order)
}
const basics = ["Updated resume", "Interview invitation and address or meeting link", "Photo ID, if requested", "Latest marks sheet, if requested", "Copies of requested certificates", "Portfolio or project links", "Notebook and pen"]
const qa:[Topic,string,string][] = [
 ["General","Tell me about yourself.","I'm [name]. I'm looking for a [role] position. In [a course or project], I worked on [your part]. I used [tools] to solve [problem]. I'd like to grow in [skill] and help your team with [task]."],
 ["General","How do you use AI in your work?","One example is [task]. I asked the tool for [specific help]. I checked its suggestion by [test or review]. I changed [part] myself. Only use an example you can explain."],
 ["General","What if a job needs a skill you are still learning?","I'm still learning [skill]. So far, I can [small task]. My next step is [practice plan]. If I have never used it, I say so and explain how I would start."],
 ["General","How would you work with a remote team?","I would agree on working hours, share a short progress update and ask questions early. If I get stuck, I would explain what I tried and what help I need."],
 ["General","Tell me about a problem you solved.","The goal was [goal]. I ran into [problem]. I tried [action] and checked it by [test]. The result was [real outcome]. Next time, I would [lesson]."],
 ["Software Developer","How do you check code written by AI?","Read the change, explain each part, then run it with normal, missing and unexpected inputs. Check the result against the task. Remove anything unnecessary and ask for a review if unsure."],
 ["Software Developer","What is an API?","An API is a way for two programs to exchange information. For example, a job tracker can ask a server for saved jobs. The server sends the list back."],
 ["Software Developer","How would you fix a bug?","Repeat the problem, read the error and find the smallest part that fails. Change one thing, test it and add a test to catch the same bug later."],
 ["Software Developer","What is TypeScript?","TypeScript adds type checks to JavaScript. If a function expects a number and you pass text, your editor can warn you before the code runs."],
 ["Full Stack Developer","How do the frontend and backend work together?","The frontend shows a form. When you save it, the frontend sends a request to the backend. The backend checks the data, saves it in a database and sends back a result."],
 ["Full Stack Developer","What is a React component?","It is a reusable part of a screen. A job card can show different company names using the same layout. The values it receives are called props."],
 ["Full Stack Developer","What does Next.js add to React?","Next.js helps organize pages, match URLs to those pages and run code on a server. For example, it can load a job list before sending a page to the browser."],
 ["Full Stack Developer","What is Tailwind CSS?","Tailwind gives you small CSS classes to style parts of a page. For example, you can use one class for spacing and another for text color."],
 ["Data Analyst","How would you clean a dataset?","Keep the original data. Check what each row means, look for missing values and duplicates, and make dates and labels consistent. Compare the totals before and after cleaning."],
 ["Data Analyst","Why did the number of rows grow after a left join?","One row on the left can match several rows on the right. Count repeated keys on the right first. In pandas, use validate='many_to_one' if each key on the right should be unique."],
 ["Data Analyst","How do you update only some rows in pandas?","Use .loc with a condition and a column. For example, df.loc[df['sales'] > 100, 'flag'] = 'high' marks rows where sales are above 100."],
 ["Data Analyst","When would you use a bar chart or a line chart?","A bar chart compares groups, such as sales by city. A line chart shows change over time, such as monthly sales."],
 ["Data Scientist","What is overfitting?","A model learns the training examples too closely, including random noise. It does well on that data but poorly on new examples. Check it on separate data."],
 ["Data Scientist","Why split data into training and test sets?","The model learns from the training set. The test set gives a final check on examples the model has not seen. Use a separate validation set to choose settings."],
 ["Data Scientist","What are weights and bias?","A weight changes how much an input adds to a prediction. Bias is a starting value added to the total. For y = 2x + 3, the weight is 2 and the bias is 3."],
 ["Data Scientist","What is the difference between precision and recall?","Precision asks how many positive predictions were right. Recall asks how many of the real positives the model found. If it flagged 5 items and 4 were correct, precision is 4 out of 5."]
]
export function sampleJobs(today:string):Job[]{
  const rows: [string, number, Stage, number, number?, number?][] = [
    ["Orbit Labs",0,"Interview",0,0,1], ["LayerShift",2,"Applied",1,2], ["Mintbyte",1,"Screening",1,4],
    ["Sunpeak",3,"Applied",2,6], ["PixelNest",0,"Applied",3,8], ["Wavefront",2,"Interview",3,0,3],
    ["Cobalt Grid",1,"Applied",9,10], ["Northgrain",3,"Screening",4], ["Brightleaf",2,"Applied",5],
    ["Looplane",0,"Interview",5,0,5], ["Arcfield",1,"Screening",15,12], ["Pebble AI",3,"Interview",10,0,8],
    ["Horizon Stack",1,"Applied",8], ["Coral Metrics",2,"Rejected",9], ["Kiteworks Studio",0,"Applied",10],
    ["Plainwave",2,"Offer",3], ["Pineframe",0,"Screening",11], ["Pathline",3,"Applied",12],
    ["Violet Beam",1,"Interview",18,0,10], ["Amberbyte",2,"Applied",17], ["Skyloom",0,"Rejected",18],
    ["Cloudmill",1,"Applied",18], ["Delta Finch",3,"Rejected",21], ["Juniper Lab",2,"Offer",14]
  ]
  return rows.map(([name,r,status,days,follow,meeting],i)=>{
    const role=roles[r]
    const job=newJob(role)
    const date=(n:number)=>shift(today,n)
    const at=meeting?new Date(date(meeting)+"T"+(["10:30","14:00","11:00","16:30","15:00"][[1,3,5,8,10].indexOf(meeting)])).toISOString():""
    return {...job, id:"example-"+i,sample:true,company:name,status,applied:date(-days),
      title: i===0 ? "Software Developer" : i===4?"AI-assisted Software Developer":i===8?"Data Analyst Intern":i===11?"Junior Data Scientist":role,
      salary:["₹6–8 LPA","₹5–7 LPA","₹8 LPA","₹7–9 LPA","₹18,000 / month"][i%5],
      work: i%9===7?"In-office":i%7===3?"Hybrid":"Remote",
      location: i%9===7 || i%7===3?"Bengaluru":"",
      source:["LinkedIn","Indeed","Company website","Naukri","Internshala"][i%5],
      link:"https://example.com/jobs/"+(i+1),
      follow:follow?date(follow):"",
      meetings: meeting ? [{id:uid(),at,round:meeting===1?"Technical interview":meeting===3?"HR interview":"First interview",kind:meeting===3?"Phone call":"Video call",place:""}] : [],
      description:["Build web tools with AI assistance and review the code.","Work on the website, API and database.","Clean data and prepare weekly reports.","Build and test prediction models."][r],
      prep:["Explain how to test a code suggestion from AI.","Practice explaining how data gets from a form to a database.","Review SQL joins and missing values in pandas.","Explain a model and how to test it on new data."][r],
      notes:status==="Rejected"?"The team chose another candidate. Ask for feedback.":status==="Offer"?"Review the salary, start date and work hours.":follow?"Send a short email to ask about the next step.":meeting?"Confirm the time and prepare questions for the interviewer.":"Check for a reply.",
      docs:["Updated resume",r<2?"Project links":"Sample report", "Interview invitation"].map(name=>({id:uid(),name,done:false}))
    } as Job
  })
}
export function initialData():Data {
  return {jobs:sampleJobs(dateKey()), showSamples:false, known:[],learn:[],
    docs:basics.map(name=>({id:uid(),name,done:false})),
    questions:qa.map(([topic,question,answer],i)=>({id:"question-"+i,topic,question,answer}))}
}
