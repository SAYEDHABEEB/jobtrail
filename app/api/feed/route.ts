import {featured} from "../../featured"
import {db,snapshot,reply} from "../../hub/server"
export const dynamic="force-dynamic"
export async function GET(){
 const result=await snapshot()
 const row=await db().prepare("SELECT checked, json_extract(content,'$.checkedAt') AS saved FROM job_feeds WHERE id='boards'").first<{checked:number,saved:string}>()
 return reply({datedLinks:featured.filter(o=>o.checked&&Date.now()-Date.parse(o.checked)<45*86400000).length,failures:result.failures,checkedAt:result.checkedAt,feedsResponding:result.sources,feedsConfigured:result.total,openings:result.openings.length,persisted:row?.saved===result.checkedAt,stale:Date.now()-Date.parse(result.checkedAt)>3600000})
}
