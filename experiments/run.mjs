import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {cases,horizon,simulate} from './pressure.mjs'
import {evaluateRetrieval,pool,rankPairs} from './retrieval.mjs'

function csv(rows){
  const fields=Object.keys(rows[0])
  const escape=v=>/[,"\r\n]/.test(String(v))?'"'+String(v).replaceAll('"','""')+'"':String(v)
  return [fields.join(','),...rows.map(r=>fields.map(k=>escape(r[k])).join(','))].join('\n')+'\n'
}

export async function experiment(){
  const main=cases.flatMap(c=>['A','B'].map(arm=>simulate(c,arm)))
  const summary=main.map(r=>r.summary)
  const daily=main.flatMap(r=>r.daily)
  const diagnostic=cases.map(c=>simulate(c,'H').summary)
  const {slots,paired,totals,effects}=await evaluateRetrieval()
  return {cases,summary,daily,diagnostic,slots,paired,totals,effects}
}

export function artifacts(result){
  return Object.entries(result).map(([name,rows])=>[name+'.csv',csv(rows)])
}

export function checkArtifacts(result){
  for(const [name,expected] of artifacts(result)){
    const actual=readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
    if(expected!==actual)throw Error('Stale experiment output: '+name)
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const mode=process.argv[2]||'--check'
  if(mode==='--blind'){
    const pairs=pool(await rankPairs())
    process.stdout.write(csv(pairs.map(r=>({...r,label:'',reason:''}))))
  }else await run(mode)
}

async function run(mode){
  if(!['--check','--write'].includes(mode))throw Error('Use --check, --write or --blind')
  const result=await experiment()
  if(mode==='--write')for(const [name,text] of artifacts(result))writeFileSync(new URL(name,import.meta.url),text)
  checkArtifacts(result)
  for(const arm of ['A','B','H']){
    const rows=[...result.summary,...result.diagnostic].filter(r=>r.arm===arm)
    const sum=k=>rows.reduce((s,r)=>s+r[k],0)
    console.log(arm,'days',rows.length*horizon,'over',sum('overDays'),'finished',sum('finishedDays'),
      'new',sum('newDone'),'due-word-days',sum('dueWordDays'))
  }
  console.table(result.totals)
  console.table(result.effects)
  console.log('Verified',artifacts(result).length,'CSV files')
}
