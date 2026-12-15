import {ruleSchema,activitySchema} from "../../hub/rules"
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { trackers } from "@/db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";
import { roles, stages, kinds, workTypes, topics } from "../../model";

export const dynamic="force-dynamic";
const label=z.string().max(300), note=z.string().max(12000)
const item=z.object({id:label,name:label,done:z.boolean()})
const day=z.string().date().or(z.literal(""))
const job=z.object({
  id:label, domain:label.optional(),listingId:label.optional(),contact:z.string().max(254).email().optional(),subject:label.optional(),
  category:z.enum(["Job","Internship"]).optional(),draft:note.optional(),sample:z.boolean(), company:label.min(1), title:label.min(1), role:z.enum(roles), status:z.enum(stages), work:z.enum(workTypes),
  location:label, salary:label, source:label, link:note, applied:day, follow:day,
  meetings:z.array(z.object({id:label, at:z.string().datetime(),round:label,kind:z.enum(kinds),place:note})),
  description:note, prep:note,notes:note,docs:z.array(item),known:note,learn:note
})
const courseKey=z.string().regex(/^(analyst|software|science|fullstack)\/(\d{1,2}|project)$/)
const learning=z.object({
  completed:z.record(courseKey,z.object({due:z.string().date(),stage:z.number().int().min(0).max(4)})),
  notes:z.record(courseKey,z.string().max(3200)), checks:z.array(courseKey).max(200),last:courseKey.optional()
})
const update=z.object({
  revision:z.number().int().nonnegative(),
  data:z.object({rules:ruleSchema.optional(),activity:z.array(activitySchema).max(60).optional(),learning:learning.optional(),profile:z.object({name:label,project:z.string().max(800),preferredRole:label,preferredWork:label}).optional(),jobs:z.array(job), showSamples:z.boolean(),known:z.array(label),learn:z.array(label),
    docs:z.array(item),questions:z.array(z.object({id:label,topic:z.enum(topics),question:note,answer:note}))})
})
async function ownerId(){
  const user=await getChatGPTUser()
  return user?.userId || (import.meta.env.DEV?"development-only":null)
}
function reply(body:unknown,status=200){
  return Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}})
}
export async function GET(){
  const owner=await ownerId()
  if(!owner)return reply({error:"Please sign in again."},401)
  const row=await getDb().select().from(trackers).where(eq(trackers.owner,owner)).get()
  return reply(row?{revision:row.revision,data:JSON.parse(row.content)}:{revision:0,data:null})
}
export async function PUT(req:Request){
  const owner=await ownerId()
  if(!owner)return reply({error:"Please sign in again."},401)
  if(!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Unsupported request."},403)
  const input=update.safeParse(await req.json().catch(()=>null))
  if(!input.success) return reply({error:"Check your dates and shorten any long fields."},400)
  const {revision,data}=input.data, content=JSON.stringify(data)
  if(new TextEncoder().encode(content).length>1870000)return reply({error:"Your tracker is full. Shorten some notes or remove old applications."},413)
  const db=getDb()
  const result=revision===0
    ?await db.insert(trackers).values({owner,revision:1,content}).onConflictDoNothing().returning({revision:trackers.revision})
    :await db.update(trackers).set({revision:revision+1,content}).where(and(eq(trackers.owner,owner),eq(trackers.revision,revision))).returning({revision:trackers.revision})
  if(!result.length)return reply({error:"This tracker changed in another tab. Reload to see the latest version before editing again."},409)
  return reply({revision:result[0].revision})
}
