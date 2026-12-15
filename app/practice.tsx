"use client"
import {useState} from "react"
import {Check,BookOpen, RotateCcw} from "lucide-react"
import type {Opening} from "./discovery"
import {Modal,useTrail} from "./ui"

type Exercise=[string,string,string,string[],number,string,string]
const bank:Exercise[]=[
 ["SQL","Join orders to customers","You have three orders and two customers. One customer appears twice in the customer table. Why might a LEFT JOIN return four rows?",["A join always creates one extra row","One order matched two customer records","The order date is missing"],1,"A join returns one row per match. Check customer IDs for duplicates before adding sales.","Group customers by ID and count each group. Explain how you would handle repeated IDs before joining."],
 ["Python","Clean a sales file","A CSV has blank amounts. Which step should come first?",["Fill every blank with zero","Delete all affected rows","Count the blanks and check what they mean"],2,"A missing amount might be unknown or actually zero. Decide with context.","Load a small sales CSV, report missing amounts and show the totals before and after your cleaning rule."],
 ["Pandas","Update selected rows","Which syntax updates the original price column for rows selected by a mask?",["df.loc[mask, 'price'] = 0","df[mask]['price'] = 0","df.drop('price')"],0,"One .loc operation specifies both the rows and the column.","Build a sales DataFrame and update returned items with a Boolean mask. Check that other rows stay unchanged."],
 ["Excel","Summarise sales by city","Which setup gives total sales for each city in a pivot table?",["Sales in Rows, city in Filters","City in Rows, sum of sales in Values","City in Columns, count of sales in Values"],1,"The row field groups records. The value field decides what each group measures.","Build a five-row pivot table by city and reconcile the sum with the original data."],
 ["React","Render a changing list","A user sorts an editable job list. What should identify each row in React?",["Its current position","A new random key on every render","A stable job ID"],2,"Stable keys keep the right state with each job as the order changes.","Build a small sortable list. Type into one row and verify your text follows the same job."],
 ["JavaScript","Wait for a response","What does await do inside an async function?",["Waits for the promise to settle before continuing that function","Blocks the entire browser","Repeats the request"],0,"Other tasks can continue while that function waits for the promise.","Load a local JSON file and add loading, success and error states."],
 ["Git","Check staged changes","Which command previews edits staged for your next commit?",["git pull","git diff --staged","git branch"],1,"The staged diff compares the index with the last commit.","Change two files, stage one and compare the output of git diff and git diff --staged."],
 ["APIs","Handle failed requests","A request returns HTTP 404. What should a fetch client check?",["Only the loading state","The local time","response.ok or response.status"],2,"HTTP errors can still resolve the fetch promise.","Use a sample endpoint to show success and a helpful missing-record message."],
 ["Machine learning","Test a prediction","Where should you evaluate a final model?",["On held-out data","Only on training examples","On repeated copies of one row"],0,"New examples give a better estimate of how it generalises.","Split a small dataset before training. Report one evaluation metric and one error you investigated."],
 ["LLMs","Evaluate a chatbot","How can you test a support assistant that uses a FAQ?",["Measure how long its answers are","Use questions with known answers and include missing facts","Read only the most impressive output"],1,"A useful test checks accuracy and whether the assistant admits missing information.","Write five FAQ questions, including one without an answer. Document the expected and actual responses."]
]
export function Practice({opening:o,close}:{opening:Opening,close:()=>void}){
  const {data,save,busy}=useTrail()
  const ordered=[...bank].sort((a,b)=>score(b[0])-score(a[0]))
  function score(skill:string){return (o.skills.includes(skill)?5:0)+(data.known.some(k=>k.toLowerCase()===skill.toLowerCase())?0:1)+(o.role==="Data Scientist"&&skill==="Machine learning"?2:0)}
  const [key,set]=useState(ordered[0][0]), [answer,choose]=useState<number>()
  const [skill,title,q,options,correct,explain,exercise]=bank.find(b=>b[0]===key)!
  const added=[...data.known,...data.learn].some(k=>k.toLowerCase()===key.toLowerCase())
  return <Modal title="Skill practice" onClose={close} wide footer={<>
    <button className="btn" onClick={close}>Close</button>
    <button className="btn primary" disabled={busy||added} onClick={()=>save({learn:[...data.learn,skill]})}>{added?<Check/>:<BookOpen/>}{added?"In My skills":"Add to skills to learn"}</button></>}>
    <div className="form-scroll stack jt-practice">
      <div className="jt-chips">{ordered.map(([k])=><button key={k} aria-pressed={k===key} onClick={()=>{set(k);choose(undefined)}}>{k}</button>)}</div>
      <h2>{title}</h2><p>{q}</p>
      <div className="jt-options">{options.map((label,i)=><button key={label} className={answer===undefined?"":i===correct?"right":answer===i?"wrong":""} onClick={()=>choose(i)}>{label}{answer!==undefined&&i===correct&&<Check size={18}/>}</button>)}</div>
      {answer!==undefined&&<div className="jt-box" role="status"><b>{answer===correct?"Correct. ":"Take another look. "}</b>{explain}<p><strong>Try it yourself</strong></p>{exercise}<p><button className="text-btn" onClick={()=>choose(undefined)}><RotateCcw/>Try again</button></p></div>}
    </div>
  </Modal>
}
