import type {Track} from "./catalog"

export default function Art({id}:{id:Track}){
 return <svg viewBox="0 0 166 134" className="ac-art" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
  <path d="M18 90C-4 24 84 1 132 28S151 125 97 125Q35 129 18 90" fill="var(--wash)"/>
  <path d="M23 38v10m-5-5h10m115 46v9m-4-4h8M119 9v8m-4-4h8" fill="none" stroke="var(--mid)" strokeWidth="2.6"/>
  <ellipse cx="86" cy="116" rx="55" ry="7" fill="var(--mid)" opacity=".23"/>
  {id==="analyst"?<>
   {[[30,70,32],[59,48,54],[88,57,45],[117,28,74]].map(([x,y,h],i)=><g key={x} transform={"translate("+x+","+y+")"}><path d={"M0 4h14v"+h+"H0Z"} fill={["#54b9ad","#129d92","#70cbb4","#008377"][i]}/><path d={"M14 4l8-4v"+h+"l-8 4Z"} fill="#006354"/><path d="M0 4l8-4h14l-8 4Z" fill="#9ee6cc"/></g>)}
   <path d="M28 63 62 33 92 43 128 13m-15 0h15v14" stroke="#f79b3d" strokeWidth="4.6" fill="none"/>
   <circle cx="102" cy="94" r="26" fill="#cff8f3" fillOpacity=".7" stroke="#10475b" strokeWidth="6"/><path d="m122 112 19 16" stroke="#10475b" strokeWidth="10"/><path d="M88 93q1-10 10-12" stroke="white" strokeWidth="4" fill="none"/>
  </>:id==="software"?<>
   <g transform="rotate(-8 78 60)">
   <rect x="26" y="27" width="109" height="83" rx="10" fill="#3682e4"/>
   <rect x="23" y="22" width="107" height="82" rx="9" fill="#213c78"/>
   <path fill="#639efd" d="M23 31q0-9 9-9h89q9 0 9 9v8H23Z"/>
   {[34,43,52].map((x,i)=><circle key={x} cx={x} cy="31" r="2.6" fill={["#ffcd70","#fffbdd","#85ffca"][i]}/>)}
   <path d="m59 57-14 12 14 12m35-24 14 12-14 12" stroke="#fff" strokeWidth="6.4" fill="none"/><path d="m83 50-14 39" stroke="#6fd6ff" strokeWidth="6"/>
   </g>
   <g transform="rotate(8 116 97)"><rect x="90" y="76" width="62" height="42" rx="8" fill="#467ce0"/><path d="m102 88 9 9-9 9m17 0h17" stroke="#fff" strokeWidth="4.2" fill="none"/></g>
  </>:id==="fullstack"?<>
   {[64,42,20].map((y,i)=><g key={y} transform={"translate(0 "+y+")"}>
    <path d="m26 24 58-22 56 22v8l-56 25-58-25Z" fill={["#49308b","#6950c3","#a688eb"][i]}/>
    <path d="M26 24 84 0l56 24-56 25Z" fill={["#7052c7","#ac90f1","#daceff"][i]}/>
    <path d="M84 49v8l56-25v-8Z" fill="#402086" opacity=".31"/>
   </g>)}
   <g transform="translate(42 44) matrix(1 .42 -1 .42 0 0) translate(0 -41)">
    <rect width="42" height="42" rx="3" fill="white"/><path d="M0 1h42v8H0Z" fill="#8655e7"/><path d="M6 14h12v22H6Z" fill="#c1b2ff"/><path d="M23 16h13m-13 7h13m-13 7h9" stroke="#7156c9" strokeWidth="3"/>
   </g>
   <path d="m120 64 1 32 7-6 9 13 7-5-9-12 10-3Z" fill="#3e228e" stroke="white" strokeWidth="2"/>
  </>:<>
   <g stroke="#eb9845" strokeWidth="2.3" opacity=".84">{[35,83].flatMap((x,i)=>(i?[24,67,110]:[42,91]).flatMap(y=>(i?[42,91]:[24,67,110]).map(z=><path key={x+"-"+y+"-"+z} d={"M"+x+" "+y+"L"+(x+48)+" "+z}/>)))}</g>
   {[[35,42],[35,91],[83,24],[83,67],[83,110],[131,42],[131,91]].map(([x,y],i)=><g key={i}><circle cx={x+1} cy={y+3} r="12" fill="#ba5827"/><circle cx={x} cy={y} r="12" fill={i===3?"#e9712a":"#ffb551"}/><circle cx={x-3} cy={y-4} r="4" fill="#ffe7a5"/></g>)}
  </>}
 </svg>
}
