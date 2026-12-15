export const services=["Premium weekly","Premium monthly","Résumé review","Mock interview","Portfolio review","Mentor-guided project","Featured listing","Recruiter subscription","Hiring campaign","Placement fee"] as const
export const plans=[
 [150,"week","Weekly access to guided application tools"],
 [500,"month","Monthly access to guided application tools"],
 [199,"review","Personal feedback on one résumé"],
 [299,"session","A practice interview with feedback"],
 [399,"review","A review of your project portfolio"],
 [999,"project","Build one portfolio project with a mentor"],
 [499,"listing","Extra visibility for an approved vacancy"],
 [1999,"month","Recruiter tools for managing several roles"],
 [4999,"campaign","A dedicated hiring campaign"],
 [3000,"hire","Employer-paid fee per successful hire",10000]
] as const
// Whole rupee reference amounts. Round half up once to paise.
export function quote(rupees:number,first:boolean){
 return Math.round(rupees*70*(first?95:100)/100)
}
export function display(paise:number){
 return "₹"+(paise/100).toLocaleString("en-IN",{minimumFractionDigits:paise%100?2:0,maximumFractionDigits:2})
}
