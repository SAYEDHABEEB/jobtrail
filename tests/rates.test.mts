import test from "node:test"
import assert from "node:assert/strict"
import {plans,services,quote} from "../app/hub/rates"
test("Hopin web benchmarks and sequential discounts",()=>{
 assert.deepEqual([quote(150,false),quote(150,true),quote(500,false),quote(500,true)],[10500,9975,35000,33250])
})
test("all pilot services apply both offers and round half up",()=>{
 assert.equal(plans.length,services.length)
 for(const [base,,,max] of plans)for(const n of [base,max||base]){
  assert.equal(quote(n,false),n*70)
  assert.equal(quote(n,true),Math.floor((n*133+1)/2))
 }
 assert.equal(quote(499,true),33184)
})
