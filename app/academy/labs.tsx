"use client"
import {useState,useEffect,useRef} from "react"
import {RotateCcw,Play,FlaskConical,Check,ChevronDown} from "lucide-react"
import sqlWorkerUrl from "sql.js/dist/worker.sql-asm.js?url"
import type {Course} from "./catalog"
type Result={columns:string[],values:(string|number|null)[][]}
export const seed="CREATE TABLE orders(id INTEGER PRIMARY KEY, amount INTEGER); INSERT INTO orders VALUES(1,100),(2,60),(3,60); CREATE TABLE items(id INTEGER,dish TEXT); INSERT INTO items VALUES(1,'tea'),(1,'dosa'),(2,'rice');"
const fault="SELECT SUM(o.amount) AS revenue\nFROM orders o\nLEFT JOIN items i ON o.id = i.id"
const fix="SELECT SUM(o.amount) AS revenue\nFROM orders o\nLEFT JOIN (SELECT DISTINCT id FROM items) i\nON o.id = i.id"
function Table({data}:{data:Result}){
 return <div className="ac-table"><table><thead><tr>{data.columns.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>{data.values.map((row,i)=><tr key={i}>{row.map((val,j)=><td key={j}>{val===null?"NULL":String(val)}</td>)}</tr>)}</tbody></table></div>
}
function Sql({c,n}:{c:Course,n:number}){
 const [initial]=useState(n>=5&&n<=8?c.lessons[n-1].example.code:fault)
 const [sql,edit]=useState(initial)
 const [output,show]=useState<Result>(),[error,warn]=useState(""),[busy,wait]=useState(false)
 const worker=useRef<Worker|null>(null)
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 function stop(){worker.current?.terminate();worker.current=null;clearTimeout(timer.current)}
 useEffect(()=>()=>stop(),[])
 function load(text:string){edit(text);show(undefined);warn("")}
 function run(){
  const query=sql.trim().replace(/;$/,"")
  show(undefined);warn("")
  if(!/^(SELECT|WITH)\b/i.test(query)||query.includes(";")){warn("Use one SELECT or WITH query at a time.");return}
  const fail=(msg:string)=>{stop();warn(msg);wait(false)}
  try{
   wait(true)
   const w=new Worker(sqlWorkerUrl)
   worker.current=w
   timer.current=setTimeout(()=>fail("That query took too long. Try fewer joins or rows."),8000)
   w.onmessage=e=>{
    if(e.data.error)return fail(e.data.error)
    const result=e.data.results?.[0] as Result | undefined
    if(!result)return fail("No rows returned. Check the conditions and try again.")
    show(result);wait(false);stop()
   }
   w.onerror=()=>fail("The SQL engine couldn’t load. Reload the page and try again.")
   w.postMessage({id:1,action:"exec",sql:seed+" PRAGMA query_only=ON; SELECT * FROM ("+query+"\n) LIMIT 100"})
  }catch{fail("Your browser couldn’t start the SQL engine. Try reloading.")}
 }
 const total=output?.values.length===1&&output.columns.length===1?output.values[0][0]:undefined
 return <div className="ac-lab-pair">
  <div className="ac-box">
   <h2>SQLite playground</h2>
   <p>Edit a query and run it locally. The first 100 rows are shown. Each run starts fresh.</p>
   <div className="ac-presets"><button disabled={busy} onClick={()=>load(fault)}>Broken join</button>{c.lessons.slice(4,8).map(l=><button key={l.key} title={l.title} disabled={busy} onClick={()=>load(l.example.code)}>Lesson {l.n}</button>)}</div>
   <textarea spellCheck={false} className="ac-sql" rows={Math.max(6,Math.min(13,sql.split("\n").length+1))} maxLength={4500} aria-label="SQL query" value={sql} onChange={e=>load(e.target.value)} disabled={busy}/>
   <div className="ac-buttons"><button className="btn primary" onClick={run} disabled={busy}><Play/>{busy?"Running…":"Run SQL"}</button><button disabled={busy} className="text-btn" onClick={()=>load(initial)}><RotateCcw/> Reset</button></div>
   <div aria-live="polite">{error&&<p className="ac-feedback wrong">{error}</p>}
    {output&&<><h3>Result</h3><Table data={output}/></>}
    {total===320&&<p className="ac-feedback wrong">₹320 is too high. The ₹100 order matched two dishes and got counted twice. Replace SUM(o.amount) with o.id, o.amount, i.dish to see it.</p>}
    {total===160&&<p className="ac-feedback wrong">Look closely. Two different orders cost ₹60 each. Keep distinct order IDs, even when the amounts match.</p>}
    {total===220&&<p className="ac-feedback right">₹220 matches the ledger. For a reliable solution, check you counted each order ID exactly once.</p>}
   </div>
  </div>
  <div className="ac-box"><h2>Challenge</h2><p>Find total sales across all orders, including the one with no dish recorded. The broken join inflates the bill.</p>
   <h3>orders</h3><Table data={{columns:["id","amount"],values:[[1,100],[2,60],[3,60]]}}/>
   <h3>items</h3><Table data={{columns:["id","dish"],values:[[1,"tea"],[1,"dosa"],[2,"rice"]]}}/>
   <details className="ac-reveal"><summary>Solution<ChevronDown size={16}/></summary><p>For sales alone, sum the orders table. If you need a join, first reduce the right side to one row per order.</p><button disabled={busy} className="text-btn" onClick={()=>load(fix)}>Load fixed join </button></details>
   <p className="ac-hint">Lesson queries define their own sample rows inside WITH.</p>
  </div>
 </div>
}

function Trace(){
 const prices=[30,0,40,20]
 const [step,move]=useState(0),[bug,toggle]=useState(true),[guess,predict]=useState("")
 const total=(upto:number)=>prices.slice(0,upto).reduce((v,p)=>bug?p:v+p,0)
 const done=step===prices.length
 return <div className="ac-lab-pair">
  <div className="ac-box"><h2>Receipt simulator</h2><p>You buy tea, a free sample, a sandwich and fruit. The till should charge ₹90. What will this code print?</p>
   <pre>{"prices = [30, 0, 40, 20]\ntotal = 0\nfor price in prices:\n    total "+(bug?"=":"+=")+" price\nprint(total)"}</pre>
   <div className="ac-choice">{["=  Replace","+=  Add"].map((s,i)=><button key={s} aria-pressed={i===Number(!bug)} onClick={()=>{toggle(i===0);move(0);predict("")}}>{s}</button>)}</div>
   <label>Predict the final number<input type="number" disabled={done} value={guess} onChange={e=>predict(e.target.value)}/></label>
   <div className="ac-buttons"><button className="btn primary" disabled={done} onClick={()=>move(step+1)}>Step through </button><button className="text-btn" onClick={()=>{move(0);predict("")}}><RotateCcw/>Reset</button></div>
  </div>
  <div className="ac-box"><h2>Inside the loop</h2><p>Step {step} of {prices.length}</p>
   <Table data={{columns:["Before","Price","After"],values:prices.map((p,i)=>i<step?[total(i),p,total(i+1)]:["—",p,"—"])}}/>
   <div aria-live="polite"><div className="ac-result">₹{total(step)} <small>{done?"Printed value":"Running total"}</small></div>
   {step>0&&<p>{bug?"The old "+total(step-1)+" is replaced with "+prices[step-1]+".":total(step-1)+" + "+prices[step-1]+" = "+total(step)+"."}</p>}
   {done&&<div className="ac-feedback right">{guess!==""&&(Number(guess)===total(step)?"Your prediction was right. ":"You predicted "+guess+". ")}{bug?"Only the last price survived. Switch to += and try again.":"Every item now contributes once. Even the free sample leaves the total intact."}</div>}</div>
  </div>
 </div>
}
function Booking(){
 const [seats,change]=useState(3),[user,login]=useState(false),[qty,choose]=useState("1")
 const [log,reply]=useState<string[]>([])
 function submit(){
  const n=Number(qty)
  let result=""
  if(!user)result="401 · Sign in before reserving a seat."
  else if(!Number.isInteger(n)||n<1)result="400 · A positive whole number is required."
  else if(n>seats)result="409 · The requested seats are no longer available."
  else {change(seats-n);result="201 · Reserved "+n+". "+(seats-n)+" left."}
  reply([result,...log].slice(0,5))
 }
 return <div className="ac-lab-pair">
  <div className="ac-box"><h2>Campus workshop</h2><p>Try reserving a seat as a guest. Then sign in here, enter zero, book two and try another two.</p>
   <div className="ac-choice">{["Guest","Signed in"].map((s,i)=><button key={s} aria-pressed={i===Number(user)} onClick={()=>login(!!i)}>{s}</button>)}</div>
   <label>Seats requested<input type="number" value={qty} onChange={e=>choose(e.target.value)}/></label>
   <pre>{"POST /bookings\nSession: "+(user?"student":"guest")+"\n\n"+JSON.stringify({seats:qty===""?null:Number(qty)})}</pre>
   <div className="ac-buttons"><button className="btn primary" onClick={submit}>Send request</button><button className="text-btn" onClick={()=>{change(3);login(false);choose("1");reply([])}}><RotateCcw/>Reset</button></div>
   <p className="ac-hint">This simulation runs locally. No account or real booking is involved.</p>
  </div>
  <div className="ac-box"><h2>Server response</h2>
   <div className="ac-seats">{[1,2,3].map(i=><i key={i} className={i>seats?"taken":""}>{i>seats?<Check/>:i}</i>)}</div>
   <h3>{seats} of 3 seats left</h3>
   <p>Only a successful request changes the seat count. The server checks identity, then quantity, then capacity.</p>
   <div aria-live="polite">{log.map((s,i)=><div key={i} className={"ac-feedback "+(s.startsWith("201")?"right":"wrong")}>{s}</div>)}</div>
  </div>
 </div>
}
function Threshold(){
 const [cut,adjust]=useState(50)
 const scores=[5,18,27,39,45,57,63,74,87,95]
 const actual=[false,false,false,true,false,true,false,true,true,true]
 const alerts=scores.map(v=>v>=cut)
 const hit=alerts.filter((v,i)=>v&&actual[i]).length
 const miss=5-hit,extra=alerts.filter((v,i)=>v&&!actual[i]).length
 const cost=miss*50+extra*10
 return <div className="ac-lab-pair">
  <div className="ac-box">
   <h2>When should we warn a customer?</h2><p>Each dot is one delivery. A score at or above the cutoff sends an alert. A missed delay costs ₹50 and a false alarm costs ₹10. Can you get down to ₹20?</p>
   <div className="ac-plot">
    <div className="ac-line" style={{left:cut+"%"}}/>
    {scores.map((s,i)=><span key={s} title={s+"% · "+(actual[i]?"Late":"On time")+(alerts[i]?" · Alerted":" · No alert")} className={(actual[i]?"late ":"")+(alerts[i]?"alerted":"")} style={{left:s+"%",top:actual[i]?"28%":"72%"}}>{s}</span>)}
   </div>
   <div className="ac-legend"><span>Late</span><span>On time</span><span>Ring = alert</span></div>
   <label>Alert cutoff · {cut}%<input type="range" min="0" max="100" value={cut} onChange={e=>adjust(Number(e.target.value))}/></label>
   <button className="text-btn" onClick={()=>adjust(50)}><RotateCcw/> Reset</button>
  </div>
  <div className="ac-box" aria-live="polite"><h2>Cost of mistakes</h2><div className="ac-result">₹{cost}</div><p>{miss} missed × ₹50 + {extra} false alerts × ₹10</p>
   <Table data={{columns:["","Alert","No alert"],values:[["Late",hit,miss],["On time",extra,5-extra]]}}/>
   <p><b>Precision</b> · {hit+extra?Math.round(100*hit/(hit+extra))+"% of alerts were useful.":"No alerts, so precision is undefined."}</p>
   <p><b>Recall</b> · {20*hit}% of late deliveries triggered an alert.</p>
   <div className={"ac-feedback "+(cost===20?"right":"")}>{cost===20?"Lowest cost on this sample. Catching every delay is worth two false alarms here. Check a fresh sample before setting a real policy.":miss?"Slide left to catch more delays. Watch what happens to false alarms.":"You caught every delay. Can you send fewer alerts?"}</div>
  </div>
 </div>
}
export default function Lab({c}:{c:Course}){
 const n=Number(location.hash.split("/")[3])
 const lesson=c.lessons[n-1]
 const link="#courses/"+(lesson?.key||c.id)
 return <><div className="ac-crumbs"><a href={link}>{lesson?"Back to lesson "+n:c.role}</a></div>
  <span className="ac-label"><FlaskConical/> Interactive lab</span><h1>{c.lab}</h1>
  <p className="ac-intro">{c.experiment}</p>
  {c.id==="analyst"?<Sql c={c} n={n}/>:c.id==="software"?<Trace/>:c.id==="fullstack"?<Booking/>:<Threshold/>}
  <a className="btn primary ac-lab-back" href={link}>{lesson?"Return to lesson":"View course"} </a>
 </>
}
