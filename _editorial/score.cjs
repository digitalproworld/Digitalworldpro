const assert = require('node:assert/strict')
// Count organic listings only. A listing may meet more than one criterion.
function difficulty(rows) {
  assert(Array.isArray(rows) && rows.length <= 10)
  const keys = ['intent','local','depth','established']
  const urls = new Set()
  for (const r of rows) {
    const u = new URL(r.url)
    assert(/^https?:$/.test(u.protocol) && r.evidence?.trim() && keys.every(k=>typeof r[k]==='boolean'))
    u.hash=''
    urls.add(u.href)
  }
  assert.equal(urls.size,rows.length,'duplicate result')
  if(rows.length<5) return {difficulty:null,reason:'Fewer than five verified results'}
  const counts=keys.map(k=>rows.filter(r=>r[k]).length)
  return {difficulty:Math.round(counts.reduce((v,n,i)=>v+n*[35,25,25,15][i],0)/rows.length),
    counts, sample:rows.length, confidence:rows.length<10?'low':'moderate'}
}
const weights={keyword:10,intent:15,originality:20,metadata:10,headings:5,internal:10,sources:5,image:5,local:10,schema:5,clarity:5}
function quality(scores) {
  for(const [key,max] of Object.entries(weights))
    assert(Number.isInteger(scores[key]) && scores[key]>=0 && scores[key]<=max,key)
  const score=Object.keys(weights).reduce((sum,k)=>sum+scores[k],0)
  return {score,status:score>=90?'review':score>=80?'improve':score>=70?'revise':'rewrite'}
}
module.exports={difficulty,quality,weights}
if(require.main===module){
  const {results,ratings}=JSON.parse(require('fs').readFileSync(0,'utf8'))
  console.log(JSON.stringify({competition:difficulty(results),quality:ratings.map(quality)}))
}
