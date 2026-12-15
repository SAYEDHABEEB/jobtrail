export async function readResume(file:File){
  if(file.size>5*1024*1024)throw Error("Choose a file under 5 MB.")
  const bytes=await file.arrayBuffer()
  if(/\.txt$/i.test(file.name))return new TextDecoder().decode(bytes).slice(0,50000)
  if(/\.docx$/i.test(file.name)){
    const {unzipSync,strFromU8}=await import("fflate")
    const data=unzipSync(new Uint8Array(bytes),{filter:f=>f.name==="word/document.xml"&&f.originalSize<6000000})
    const xml=strFromU8(data["word/document.xml"])
    const doc=new DOMParser().parseFromString(xml,"application/xml")
    return Array.from(doc.getElementsByTagNameNS("*","p")).map(p=>p.textContent).join("\n").slice(0,50000)
  }
  if(!/\.pdf$/i.test(file.name))throw Error("Use a PDF, DOCX or TXT file.")
  const pdf=await import("pdfjs-dist")
  const worker=await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  pdf.GlobalWorkerOptions.workerSrc=worker.default
  const task=pdf.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true,disableFontFace:true})
  try{
    const doc=await task.promise, pages=[]
    for(let n=1;n<=Math.min(doc.numPages,8);n++){
      const page=await doc.getPage(n)
      pages.push((await page.getTextContent()).items.map(s=>"str" in s?s.str:"").join(" "))
      page.cleanup()
    }
    return pages.join("\n").slice(0,50000)
  }finally{await task.destroy()}
}
function encode(a:Uint8Array){
  let s=""
  for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192))
  return btoa(s)
}
const wrap=(a:Uint8Array)=>encode(a).match(/.{1,76}/g)?.join("\r\n")||""
const utf=(s:string)=>new TextEncoder().encode(s)
export async function draftBytes(recipient:string,subject:string,body:string,file:File|null){
  const boundary="trail-"+crypto.randomUUID()
  const headers=["X-Unsent: 1","To: "+recipient.replace(/[\r\n]/g,""),"Subject: "+(Array.from(subject).join("").replace(/[\r\n]/g," ").match(/.{1,12}/gu)||[]).map(part=>"=?UTF-8?B?"+encode(utf(part))+"?=").join("\r\n "),"MIME-Version: 1",'Content-Type: multipart/mixed; boundary="'+boundary+'"',"","--"+boundary,"Content-Type: text/plain; charset=UTF-8","Content-Transfer-Encoding: base64","",wrap(utf(body))]
  if(file){
    const name=file.name.replace(/[^a-zA-Z0-9_.-]/g,"_")
    headers.push("--"+boundary,"Content-Type: application/octet-stream",'Content-Disposition: attachment; filename="'+name+'"',"Content-Transfer-Encoding: base64","",wrap(new Uint8Array(await file.arrayBuffer())))
  }
  headers.push("--"+boundary+"--","")
  return utf(headers.join("\r\n"))
}
function download(data:Uint8Array,filename:string,type:string){
  const a=document.createElement("a")
  a.href=URL.createObjectURL(new Blob([new Uint8Array(data)],{type}))
  a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export async function downloadDraft(recipient:string,subject:string,body:string,file:File|null){
  download(await draftBytes(recipient,subject,body,file),"Application.eml","message/rfc822")
}
export async function downloadSet(items:{email:string,subject:string,body:string}[],file:File|null){
  const {zipSync}=await import("fflate")
  const files:Record<string,Uint8Array>={}
  for(const [i,o] of items.entries()){
    files[(i+1)+"-"+o.email.split("@")[1].replace(/[^A-Za-z0-9.-]/g,"_")+".eml"]=await draftBytes(o.email,o.subject,o.body,file)
  }
  download(zipSync(files,{level:0}),"JobTrail-drafts.zip","application/zip")
}
