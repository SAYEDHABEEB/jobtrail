import {initialData,type Data} from "./model"

export type TrackerSession={guest:boolean,revision:number,data:Data}
export type SessionLinks={signedIn:boolean,signInPath:string,signOutPath:string}

export function signInForPage(path:string,hash:string){
  // Only restore internal navigation, never arbitrary query parameters or destinations.
  return path+(/^#[a-z-]+(?:\/[a-z0-9-]+)*$/i.test(hash)?encodeURIComponent(hash):"")
}

function guestSession():TrackerSession{
  const data=initialData()
  return {guest:true,revision:0,data:{...data,jobs:[]}}
}

export async function loadTracker(signedIn:boolean,signal:AbortSignal,read:typeof fetch=fetch):Promise<TrackerSession>{
  if(!signedIn)return guestSession()
  const response=await read("/api/tracker",{cache:"no-store",credentials:"same-origin",signal})
  // An expired sign-in is distinct from an unavailable or malformed database response.
  if(response.status===401)return guestSession()
  if(response.status===403)throw new Error("This account cannot access the tracker. Sign in with the account you used to save your data.")
  if(!response.ok)throw new Error("The tracker service is temporarily unavailable. Please try again in a moment.")
  const result=await response.json() as {revision:number,data?:Data|null}
  const d=result?.data
  if(!Number.isSafeInteger(result?.revision)||result.revision<0||
    (!d && result.revision!==0) ||
    (d && ![d.jobs,d.learn,d.known,d.docs,d.questions].every(Array.isArray))){
    throw new Error("The tracker returned incomplete data. Your saved records have not been replaced.")
  }
  return {guest:false,revision:result.revision,data:d??initialData()}
}
