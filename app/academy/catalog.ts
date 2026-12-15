import type {Role,Learning} from "../model"
import analyst from "./analyst.json"
import science from "./science.json"
import software from "./software.json"
import fullstack from "./fullstack.json"

export type Track="analyst"|"software"|"fullstack"|"science"
export type Lesson={
  title:string, minutes:number, skills:string[], why:string, explain:string[],
  example:{code:string,output:string,note:string}, pitfall:string, task:string,hint:string,solution:string,
  quiz:{question:string,options:string[],answer:number,why:string},interview:{q:string,a:string},
  resource:{title:string,url:string}
}
type Syllabus={modules:{title:string,lessons:Lesson[]}[],project:{title:string,brief:string,steps:string[],rubric:string[],starter:string,filename:string}}
type Meta={
  id:Track,role:Role,skills:string,goal:string,lab:string,experiment:string,tools:string,
  extras:[string,string,string][],content:Syllabus
}
const meta:Meta[]=[
 {id:"analyst",role:"Data Analyst",skills:"Excel, SQL, pandas & Power BI",goal:"Turn messy sales data into a decision a business can act on.",lab:"The double-counted lunch",experiment:"Run SQL on a canteen ledger. Find out why a join changes the total.",content:analyst,
 tools:"Start with a free spreadsheet such as LibreOffice Calc. Try the SQL lab here. For Python, install Python 3 and run python -m pip install pandas numpy matplotlib. Power BI Desktop is optional for the reporting exercises on Windows. A spreadsheet chart works for the visual tasks.",
 extras:[["SQLBolt","Practise joins in the browser","https://sqlbolt.com/"],["Harvard CS50 SQL","Go deeper on relational design and indexes","https://cs50.harvard.edu/sql/"],["pandas tutorials","Compare grouping, reshaping and merging","https://pandas.pydata.org/docs/getting_started/intro_tutorials/index.html"],["Microsoft Learn","Check your coverage against Power BI skills","https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300"]]},
 {id:"software",role:"Software Developer",skills:"Python, algorithms, Git & testing",goal:"Write dependable programs, diagnose bugs and justify design choices.",lab:"Trace a Python loop",experiment:"Step through a receipt and catch a bug before it reaches the cashier.",content:software,
 tools:"Start with the loop lab here. For your programs install Python 3 and Git. In a folder, save a file as hello.py with print('Hello') inside it. Run python hello.py from that folder. Use python3 on macOS or Linux if needed. You should see Hello.",
 extras:[["Python","Install Python for your computer","https://www.python.org/downloads/"],["Harvard CS50P","Practise Python with longer problem sets","https://cs50.harvard.edu/python/"],["CS50x","Explore memory, algorithms and systems","https://cs50.harvard.edu/x/"],["Pro Git","Study branching and collaboration","https://git-scm.com/book/en/v2"]]},
 {id:"fullstack",role:"Full Stack Developer",skills:"HTML, JavaScript, React & Node.js",goal:"Build accessible pages and connect them to a database through an API.",lab:"Follow a booking request",experiment:"Change the form, see the server response and track the seats left.",content:fullstack,
 tools:"Make a folder with an index.html file using a text editor. Put <h1>Hello</h1> in it, save and open it in your browser. For later lessons install Git and the current Node.js LTS. Run node -v and npm -v in a terminal to check your setup. Use local sample data.",
 extras:[["MDN","Set up an editor and build a first page","https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started"],["React","Experiment with editable component examples","https://react.dev/learn"],["Node.js","Install the LTS runtime","https://nodejs.org/en/download"],["Full Stack Open","Build and test larger React and Node apps","https://fullstackopen.com/en/"]]},
 {id:"science",role:"Data Scientist",skills:"Python, statistics & machine learning",goal:"Build a prediction model, measure its errors and explain the trade-offs.",lab:"Tune a prediction threshold",experiment:"Adjust the cutoff for a late delivery alert. Count mistakes and measure their cost.",content:science,
 tools:"Start with the visual lab. For code, install Python 3 and run python -m pip install numpy pandas scikit-learn matplotlib jupyterlab in a terminal. Run jupyter lab, open a Python notebook and try import numpy as np followed by print(np.mean([1, 3])). Expect 2.0.",
 extras:[["Seeing Theory","Explore probability visually","https://seeing-theory.brown.edu/"],["Google ML Crash Course","Experiment with loss and classification","https://developers.google.com/machine-learning/crash-course"],["scikit-learn","Build a training and evaluation pipeline","https://scikit-learn.org/stable/getting_started.html"],["Common pitfalls","Investigate leakage and inconsistent preprocessing","https://scikit-learn.org/stable/common_pitfalls.html"]]}
]
export const tracks=meta.map(c=>{
 const lessons=c.content.modules.flatMap((m,unit)=>m.lessons.map(l=>({...l,unit}))).map((l,i)=>({...l,n:i+1,key:c.id+"/"+(i+1)}))
 return {...c,lessons,minutes:lessons.reduce((sum,l)=>sum+l.minutes,0)}
})
export type Course=typeof tracks[number]
export type Entry=Course["lessons"][number]
export const allLessons=tracks.flatMap(c=>c.lessons)
const topicNames:Record<string,string>={
 "spreadsheets":"google sheets","spreadsheet":"google sheets","data structures":"dsa",
 "machine-learning":"machine learning","ml":"machine learning","js":"javascript",
 "api":"rest api","apis":"rest api","rest apis":"rest api","testing":"unit testing",
 "nodejs":"node.js","nextjs":"next.js","reactjs":"react","postgres":"postgresql",
 "sklearn":"scikit-learn","analytics":"business analysis","powerbi":"power bi","tailwind":"tailwind css"
}
export function topic(s:string){
 const key=s.trim().toLowerCase()
 return topicNames[key]||key
}
export function skillLesson(skill:string,role?:string){
 const first=tracks.find(c=>c.role===role)
 const candidates=first?[...first.lessons,...allLessons]:allLessons
 return candidates.find(l=>l.skills.some(k=>topic(k)===topic(skill)))
}
export function lessonFor(role:Role,skills:string[]){
 const c=tracks.find(t=>t.role===role)!
 const matches=skills.map(s=>({s,l:skillLesson(s,role)}))
 const best=matches.find(m=>m.l&&c.lessons.includes(m.l))||matches.find(m=>m.l)
 if(best?.l)return {title:"Learn "+best.s+" · "+best.l.title,href:"#courses/"+best.l.key}
 return {title:"View "+role+" course",href:"#courses/"+c.id}
}
export const startState:Learning={completed:{},notes:{},checks:[]}
export function nextLesson(c:Course,state:Learning){
 return c.lessons.find(l=>l.key===state.last&&!state.completed[l.key])||c.lessons.find(l=>!state.completed[l.key])
}
export function progress(c:Course,state:Learning){
 return c.lessons.filter(l=>state.completed[l.key]).length
}
export function downloadFile(name:string,body:string){
 const url=URL.createObjectURL(new Blob([body],{type:"text/plain;charset=utf-8"}))
 const link=document.createElement("a");link.href=url;link.download=name
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
}

