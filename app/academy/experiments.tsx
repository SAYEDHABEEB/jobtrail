import {useState} from "react"
import {SlidersHorizontal} from "lucide-react"

type Reading=[string,string,number?]
type Experiment={
 control:string, start:number, min:number, max:number, step?:number, labels?:string[], prompt:string,
 show:(n:number)=>{readings:Reading[],note:string}
}
const rounded=(n:number)=>Number(n.toFixed(2))
const qty=(n:number)=>n>=1&&n<=5
const experiments:Record<string,Experiment>={
 "analyst/1":{control:"Tuesday orders",min:10,max:120,step:10,start:80,prompt:"Tuesday always serves half its orders on time. What happens if it gets busier?",
  show:n=>{
   const rate=(18+n/2)/(20+n)*100
   return {readings:[["Each day counts once","70%",70],["Each order counts once",rounded(rate)+"%",rate]],note:n===20?"Both days had 20 orders. Only now do the two methods agree.":(18+n/2)+" timely pickups across "+(20+n)+" orders. Try making Tuesday as busy as Monday."}
  }},
 "analyst/6":{control:"Dishes in order 1",min:1,max:5,start:2,prompt:"Add a dish to the ₹100 meal without changing its price. Watch the two totals.",
  show:n=>({readings:[["Raw left join","₹"+(100*n+60),(100*n+60)/5.6],["One row per order","₹160",160/5.6]],note:"The first order appears "+n+(n===1?" time.":" times.")+" The second order still contributes ₹60."})},
 "analyst/9":{control:"Digits in ID",min:1,max:6,start:3,prompt:"The scanner stores the number 7 with a fixed width. Which import keeps the exact label?",
  show:n=>({readings:[["Numeric import","7"],["String import","7".padStart(n,"0")]],note:n===1?"Both look identical at this width. Try three digits.":"The numeric import drops "+(n-1)+" leading zero"+(n>2?"s":"")+". Restore the width only if the ID specification is known."})},
 "analyst/13":{control:"Paid checkouts in B",min:70,max:150,start:120,prompt:"Keep group A at 100 out of 500. When does the approximate interval for the difference stop crossing zero?",
  show:n=>{
   const b=n/500,delta=b*100-20,margin=196*Math.sqrt((.16+b*(1-b))/500)
   return {readings:[["Difference",rounded(delta)+" pp"],["95% interval",rounded(delta-margin)+" to "+rounded(delta+margin)+" pp"]],note:Math.abs(delta)>margin?"Zero falls outside the interval. Check practical importance before recommending a change.":"The interval includes zero. The result is uncertain. Here pp stands for percentage points."}
  }},
 "science/1":{control:"Students who arrived",min:20,max:50,start:40,prompt:"Keep bookings at 34. How many extra lunches did the canteen actually need?",
  show:n=>({readings:[["Booked","34",68],["Arrived",String(n),n*2],["Extra lunches",String(Math.max(0,n-34)),Math.max(0,n-34)*2]],note:n<34?"A negative gap means there were spare lunches. max keeps the answer at zero.":n+" − 34 = "+(n-34)+". This is a target you can calculate after lunch."})},
 "science/6":{control:"Random sample size",min:50,max:1000,step:50,start:100,prompt:"Hold the result at 60%. How many students does it take to halve the margin of error?",
  show:n=>{
   const m=196*Math.sqrt(.24/n)
   return {readings:[["Margin of error","±"+m.toFixed(1)+" pp",m*6],["95% interval",(60-m).toFixed(1)+"% – "+(60+m).toFixed(1)+"%"]],note:"Four times the sample size halves the margin. A larger biased sample can still give a misleading result."}
  }},
 "science/9":{control:"Learning rate",min:0,max:.3,step:.01,start:.05,prompt:"One training step, two printed pages and a target of ₹10. Try a learning rate of 0.10, then 0.25.",
  show:n=>{
   const pred=5+50*n,loss=(pred-10)**2
   return {readings:[["Before loss","25",25],["After loss",String(rounded(loss)),loss]],note:"w = "+rounded(2+20*n)+", b = "+rounded(1+10*n)+". Prediction = "+rounded(pred)+". "+(loss<.001?"A perfect fit on this example says little about a larger order.":loss>25?"The update overshot the target and increased the error.":"The target stays fixed as the prediction moves.")}
  }},
 "science/13":{control:"Pages printed",min:0,max:30,start:13,prompt:"Explore the bend at ten pages. How does a neuron represent free printing?",
  show:n=>({readings:[["Pages charged",String(Math.max(0,n-10)),Math.max(0,n-10)*5],["Bill","₹"+2*Math.max(0,n-10)]],note:n<=10?"The input to ReLU is zero or negative, so it returns 0.":"Only pages past 10 activate the hidden unit. Each adds ₹2."})},
 "software/1":{control:"Typed quantity",min:1,max:9,start:3,prompt:"Each item costs ₹3. Change the quantity to see why the input type matters.",
  show:n=>({readings:[['"'+n+'" × 3',String(n).repeat(3)],["int(“"+n+"”) × 3","₹"+(n*3)]],note:"Python repeats a string three times. Converting to an integer first gives you a bill you can add up."})},
 "software/6":{control:"Extra commas inside quotes",min:0,max:3,start:1,prompt:"What if a club name contains commas?",
  show:n=>({readings:[["split(',')",String(n+2)+" fields"],["CSV reader","2 fields"]],note:'Input row  "'+["Art","Music","Drama","Film"].slice(0,n+1).join(", ")+'",2. Quotation marks keep the entire name together.'})},
 "software/9":{control:"Target spend in ₹",min:45,max:120,step:5,start:100,prompt:"Pick the exact budget for two items. The menu costs ₹35, ₹10, ₹65 and ₹50.",
  show:n=>{
   const menu=[35,10,65,50],seen=new Map<number,number>()
   for(const [i,price] of menu.entries()){
    const j=seen.get(n-price)
    if(j!==undefined)return {readings:[["Positions","("+j+", "+i+")"],["Items","₹"+menu[j]+" + ₹"+price]],note:"At position "+i+", the needed price of ₹"+(n-price)+" has already been seen at position "+j+"."}
    seen.set(price,i)
   }
   return {readings:[["Positions","None"]],note:"No two distinct items add to ₹"+n+". The same position cannot be used twice."}
  }},
 "software/13":{control:"Event ID",min:5,max:9,start:7,prompt:"Only event 7 exists and it is full. How should the API respond?",
  show:n=>({readings:[["GET /events/"+n,n===7?"200 OK":"404 Not Found"]],note:n===7?"Robotics has 0 seats. Finding a full event still counts as a successful read.":"There is no event with ID "+n+". Return a clear error to the client."})},
 "fullstack/1":{control:"Number of idlis",min:0,max:7,start:2,prompt:"The form accepts 1 to 5 idlis. Predict the browser address at each end of the range.",
  show:n=>({readings:[["GET preview",qty(n)?"index.html?count="+n:"Blocked"]],note:qty(n)?"The input’s name supplies the query key and the entered quantity supplies the value.":"The value falls outside the permitted range. The browser stops this form before sending it."})},
 "fullstack/6":{control:"Input",min:0,max:4,start:0,labels:["3",'"3"',"0","2.5","6"],prompt:"Send five different inputs to the same parser. Which ones count as an order?",
  show:n=>({readings:[["parseQty",n===0?"{ qty: 3 }":"null"]],note:["Valid integer within the range. The quote is ₹45.","This is a string. It fails the type check.","Zero is below the minimum.","Fractional idlis fail Number.isInteger.","Six exceeds the maximum."][n]})},
 "fullstack/9":{control:"Requested quantity",min:0,max:7,start:3,prompt:"Your browser claims the total is ₹1. Try changing the quantity the server receives.",
  show:n=>({readings:[["/quote?qty="+n,qty(n)?"200 OK":"400 Bad Request"],["Response",qty(n)?'{"rupees":'+n*15+'}':'{"error":"Quantity"}']],note:"The server sets the ₹15 price and validates the quantity. A price edited in the browser has no effect."})},
 "fullstack/13":{control:"Test quantity",min:0,max:6,start:5,prompt:"Someone changed the condition from qty > 5 to qty >= 5. Find the test that catches the bug.",
  show:n=>({readings:[["Expected",qty(n)?"₹"+15*n:"null"],["New code",qty(n)&&n<5?"₹"+15*n:"null"]],note:n===5?"Test fails at 5. The new code rejects a valid upper boundary.":"Both implementations agree. Try the largest valid order."})}
}
export default function ExperimentCard({id}:{id:string}){
 const model=experiments[id]
 const [value,set]=useState(model?.start??0)
 if(!model)return null
 const result=model.show(value)
 return <div className="ac-experiment">
  <span className="ac-label"><SlidersHorizontal/> Try it live</span>
  <p>{model.prompt}</p>
  <label>{model.control}<b>{model.labels?.[value]??value}</b>
   <input type="range" min={model.min} max={model.max} step={model.step??1} value={value} onChange={e=>set(Number(e.target.value))}/>
  </label>
  <div aria-live="polite">{result.readings.map(([label,text,percent])=><div key={label}><span>{label}</span><strong>{text}</strong>{percent!==undefined&&<div><i style={{width:Math.min(100,percent)+"%"}}/></div>}</div>)}
  <p>{result.note}</p></div>
 </div>
}
