// Run with node --import tsx --test tests/*.test.mts
import test from "node:test"
import assert from "node:assert/strict"
import {DatabaseSync} from "node:sqlite"
import {roles,shift} from "../app/model"
import {tracks,allLessons,skillLesson,lessonFor,progress,nextLesson,startState} from "../app/academy/catalog"
import {renderToStaticMarkup} from "react-dom/server"
import React from "react"
import ExperimentCard from "../app/academy/experiments"
test("all career paths have 16 self-contained lessons, resource links and a starter project",()=>{
 assert.deepEqual(tracks.map(c=>c.role).sort(),[...roles].sort())
 assert.equal(new Set(allLessons.map(l=>l.key)).size,64)
 for(const c of tracks){
  assert.equal(c.lessons.length,16)
  assert.equal(c.content.modules.length,4)
  assert.ok(c.content.project.starter.length>120)
  assert.match(c.content.project.filename,/^[a-z0-9-]+\.(csv|html|py)$/i)
  assert.ok(c.content.project.steps.length>=3 && c.content.project.rubric.length>=3)
  for(const l of c.lessons){
   assert.ok(l.explain.length>=2 && l.minutes>0 && l.skills.length>0)
   for(const item of [l.task,l.hint,l.solution,l.pitfall,l.why,l.example.code,l.example.output,l.example.note,l.quiz.why,l.interview.q,l.interview.a])assert.ok(item?.trim(),l.key)
   assert.ok(l.quiz.options[l.quiz.answer])
   assert.equal(new Set(l.quiz.options).size,3)
   assert.equal(new URL(l.resource.url).protocol,"https:")
  }
 }
})
test("each module includes a live demonstration",()=>{
 for(const c of tracks)for(let unit=0;unit<4;unit++){
  const markup=c.lessons.filter(l=>l.unit===unit).map(l=>renderToStaticMarkup(React.createElement(ExperimentCard,{id:l.key}))).join("")
  assert.match(markup,/type="range"/)
  assert.doesNotMatch(markup,/NaN|undefined/)
 }
})
test("a skill gap links to a relevant lesson even for adjacent roles or aliases",()=>{
 assert.equal(lessonFor("Data Analyst",["Spreadsheets"]).href,"#courses/analyst/3")
 assert.equal(lessonFor("Software Developer",["React"]).href,"#courses/fullstack/7")
 assert.equal(lessonFor("Data Scientist",["SQL"]).href,"#courses/science/3")
 assert.equal(lessonFor("Data Analyst",["Unknown"]).href,"#courses/analyst")
 assert.equal(skillLesson("powerbi")?.n,15)
 assert.equal(skillLesson("ML")?.n,8)
})
test("progress and resuming are independent by course",()=>{
 const [first,second]=tracks, entry=first.lessons[0]
 const completion={due:shift("2026-12-31",1),stage:0}
 const state={...startState,completed:{[entry.key]:completion},last:entry.key}
 assert.equal(completion.due,"2027-01-01")
 assert.equal(nextLesson(first,state)?.n,2)
 assert.equal(progress(first,state),1)
 assert.equal(progress(second,state),0)
 assert.equal(nextLesson(first,{...state,last:first.lessons[3].key})?.n,4)
 assert.equal(nextLesson(first,{...state,completed:Object.fromEntries(first.lessons.map(l=>[l.key,completion]))}),undefined)
})
test("all four SQL lesson examples run in the lab query wrapper",()=>{
 const db=new DatabaseSync(":memory:")
 try{
  db.exec("PRAGMA query_only=ON")
  const tables=tracks[0].lessons.slice(4,8).map(l=>db.prepare("SELECT * FROM ("+l.example.code+"\n) LIMIT 100").all())
  assert.deepEqual(tables.map(t=>t.length),[1,2,2,4])
  assert.equal(tables[0][0].sales,180)
  assert.equal(tables[1][0].dishes,2)
  assert.equal(tables[1][1].dishes,0)
 }finally{db.close()}
})

