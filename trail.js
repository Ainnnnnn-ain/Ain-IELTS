import {words} from './words.js'

const vocabulary=new Set(words.map(w=>w.word.toLowerCase()))
export const freshTrail=()=>({mode:'challenge',quantity:25,timed:false,skipped:false,results:{},run:null})

// Keep the original question seed through multiple retries. The local index
// in the shorter retry queue still drives its progress bar and answer log.
export function retryPositions(run){
  return run.misses.map(word=>{
    const i=run.ids.indexOf(word)
    return run.positions?.[i]??i
  })
}

export function challengeResult(run,prior,score){
  // Old partial retry saves had only total. A full-length retry (every
  // item missed) is now identifiable by its explicit position list.
  const retry=!!run.positions||run.ids.length<run.total
  return {
    attempts:prior?prior.attempts+(retry?0:1):1,
    stars:Math.max(prior?.stars||0,score.stars),
    percent:Math.max(prior?.percent||0,score.percent),
    passed:score.passed||!!prior?.passed,
    misses:run.misses
  }
}

export function restoreTrail(value){
  const result=freshTrail()
  if(value==null)return result
  const check=ok=>{if(!ok)throw Error('挑战进度损坏，请检查备份')}
  const number=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
  const list=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(k=>vocabulary.has(k))&&new Set(a).size===a.length
  const text=x=>typeof x==='string'&&x.length<=800
  const {mode,quantity,timed,skipped,results,run}=value
  check(['free','challenge'].includes(mode)&&[15,25,40].includes(quantity))
  check(typeof timed==='boolean'&&typeof skipped==='boolean'&&results&&typeof results==='object'&&!Array.isArray(results))
  Object.assign(result,{mode,quantity,timed,skipped})
  for(const [key,r] of Object.entries(results)){
    check(/^(?:[1-9]|1\d|20)-[1-5]$/.test(key)&&r)
    const {stars,percent,passed,attempts,misses}=r
    check(number(stars,0,3)&&Number.isFinite(percent)&&percent>=0&&percent<=100&&typeof passed==='boolean'&&number(attempts,1,1e8)&&list(misses,200))
    result.results[key]={stars,percent,passed,attempts,misses}
  }
  if(run!=null){
    const {chapter,level,kind,ids,i,total,misses,typed,answer,deadline}=run
    check(number(chapter,1,20)&&number(level,1,5)&&['challenge','free','placement','supplement'].includes(kind))
    check(list(ids,200)&&number(i,0,ids.length-1)&&number(total,ids.length,200))
    check(list(misses,i)&&misses.every(k=>ids.indexOf(k)>=0&&ids.indexOf(k)<i))
    if(run.positions!==undefined){
      const positions=run.positions
      check(kind!=='placement'&&Array.isArray(positions)&&positions.length===ids.length&&
        positions.every((n,j)=>number(n,0,total-1)&&(j===0||n>positions[j-1])))
    }
    check(text(typed)&&Number.isSafeInteger(deadline)&&deadline>=0)
    check(answer===null||answer&&text(answer.input)&&typeof answer.timeout==='boolean'&&typeof answer.correct==='boolean')
    result.run={chapter,level,kind,ids,i,total,misses,typed,deadline,answer:answer&&{input:answer.input,timeout:answer.timeout,correct:answer.correct}}
    if(run.positions)result.run.positions=run.positions.slice()
  }
  return result
}
