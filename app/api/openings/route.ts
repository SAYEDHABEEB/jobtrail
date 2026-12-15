import {member,openPosts,snapshot,fail,reply} from "../../hub/server"
export const dynamic="force-dynamic"
export async function GET(){
 const user=await member()
 if(!user)return fail("Sign in to refresh",401)
 const [feed,posts]=await Promise.all([snapshot(),openPosts(user.id)])
 return reply({...feed,openings:[...posts,...feed.openings]})
}
