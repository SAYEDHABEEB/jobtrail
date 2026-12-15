import Tracker from "./tracker"
import {chatGPTSignInPath,chatGPTSignOutPath,getChatGPTUser} from "./chatgpt-auth"

export const dynamic="force-dynamic"

export default async function Page(){
  // Public pages must not depend on access to a private tracker.
  const signedIn=import.meta.env.DEV || !!(await getChatGPTUser())
  return <Tracker signedIn={signedIn} signInPath={chatGPTSignInPath("/")} signOutPath={chatGPTSignOutPath()}/>
}
