import {env} from "cloudflare:workers"
import {member,local,fail,reply} from "../../hub/server"
export const dynamic="force-dynamic"
async function handle(req:Request){
 const user=await member(),bucket=env.BUCKET
 if(!user||req.method!=="GET"&&!local(req))return fail("Sign in again.",403)
 if(!bucket)return fail("Storage unavailable.",503)
 const key="resume/"+encodeURIComponent(user.id)+".pdf"
 if(req.method==="DELETE"){await bucket.delete(key);return reply({size:0})}
 if(req.method==="PUT"){
  if(req.headers.get("content-type")!=="application/pdf"||Number(req.headers.get("content-length"))>5242880)return fail("Choose a PDF up to 5 MB.")
  const bytes=await req.arrayBuffer()
  if(bytes.byteLength>5242880||new TextDecoder().decode(bytes.slice(0,5))!=="%PDF-")return fail("Choose a PDF up to 5 MB.")
  await bucket.put(key,bytes)
  return reply({size:bytes.byteLength})
 }
 if(new URL(req.url).searchParams.has("info"))return reply({size:(await bucket.head(key))?.size||0})
 const obj=await bucket.get(key)
 return obj?new Response(obj.body,{headers:{"Cache-Control":"private, no-store","Content-Disposition":"attachment; filename=resume.pdf","Content-Type":"application/octet-stream","X-Content-Type-Options":"nosniff"}}):fail("No file.",404)
}
export {handle as GET,handle as PUT,handle as DELETE}
