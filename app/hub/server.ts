import {env} from "cloudflare:workers"
import {getChatGPTUser} from "../chatgpt-auth"
import {getOpenings} from "../boards"
import {toOpening,type Vacancy} from "./rules"
import type {BoardResult} from "../discovery"
export function db(){if(!env.DB)throw Error("Missing binding");return env.DB}
export async function member(){
 const user=await getChatGPTUser()
 if(!user)return import.meta.env.DEV?{id:"development-only",email:"demo@campus.test",admin:true}:null
 return {id:user.userId,email:user.email.toLowerCase(),admin:!!env.JOBTRAIL_ADMIN&&user.email.toLowerCase()===env.JOBTRAIL_ADMIN}
}
export function reply(value:unknown,status=200){return Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})}
export const fail=(error:string,status=400)=>reply({error},status)
export function local(req:Request){
 const origin=req.headers.get("origin")
 return req.headers.get("sec-fetch-site")!=="cross-site"&&(!origin||new URL(req.url).origin===origin)&&req.headers.get("x-jobtrail")==="1"
}
export type PostRow={id:string,owner:string,email:string,state:string,created:number,expires:number,content:string}
export function visible(row:PostRow):Vacancy{
 return {...JSON.parse(row.content),id:row.id,domain:row.email.split("@").at(-1),state:row.expires<=Date.now()?"Expired":row.state,created:row.created,expires:row.expires}
}
export async function openPosts(except=""){
 const rows=await db().prepare("SELECT * FROM job_posts WHERE state='Live' AND expires>? AND owner<>? AND NOT EXISTS (SELECT 1 FROM submissions WHERE post=job_posts.id AND applicant=?) ORDER BY created DESC LIMIT 200").bind(Date.now(),except,except).all<PostRow>()
 return rows.results.map(row=>toOpening(visible(row)))
}
// A read-through public cache. No request parameters or visitor data enter this snapshot.
export async function snapshot():Promise<BoardResult>{
 const row=await db().prepare("SELECT checked,content FROM job_feeds WHERE id='boards'").first<{checked:number,content:string}>()
 const old:BoardResult|undefined=row&&JSON.parse(row.content)
 if(old&&row&&Date.now()-row.checked<(old.sources?900000:120000))return old
 const fresh=await getOpenings()
 if(!fresh.sources&&old?.sources&&Date.now()-Date.parse(old.checkedAt)<86400000)return old
 const payload=JSON.stringify(fresh)
 if(new TextEncoder().encode(payload).length>1760000)return fresh
 await db().prepare("INSERT INTO job_feeds(id,checked,content) VALUES ('boards',?,?) ON CONFLICT(id) DO UPDATE SET checked=excluded.checked,content=excluded.content WHERE job_feeds.checked<excluded.checked").bind(Date.now(),payload).run()
 return fresh
}
export async function courseNotes(){
 const rows=await db().prepare("SELECT id,note FROM lesson_updates").all<{id:string,note:string}>()
 return Object.fromEntries(rows.results.map(r=>[r.id,r.note]))
}
