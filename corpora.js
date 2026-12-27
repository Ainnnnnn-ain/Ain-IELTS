// Static study sources only. Never fetch a path from an imported backup.
const cache=new Map()
const allowed=['synonyms_corpus','band_descriptors','collocations_templates']
export async function loadCorpus(name){
  if(!allowed.includes(name))throw Error('未知语料')
  if(!cache.has(name)){
    const task=(async()=>{
      if(globalThis.AIN_CORPORA)return JSON.parse(globalThis.AIN_CORPORA[name])
      const url=new URL('./materials/'+name+'.json',import.meta.url)
      const response=await fetch(url)
      if(!response.ok)throw Error('语料不可用')
      return response.json()
    })()
    cache.set(name,task)
    task.catch(()=>cache.delete(name))
  }
  return cache.get(name)
}
