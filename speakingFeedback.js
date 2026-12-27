// Keep the exact UTF-16 offsets used by the provider validation layer.
// Each answer has its own sentence boundaries, even when the recogniser
// returned no punctuation. No transcripts are saved in this module.
const changes=[
  [/^(?:(?:local|many|some|most|young|older) )?people is\b/i,m=>m.slice(0,-2)+'are','GRA','people 在这里作复数主语，搭配 are。'],
  [/\b(he|she|it) don['’]t\b/i,"$1 doesn't",'GRA','第三人称单数的否定式用 doesn’t。'],
  [/\bmore better\b/i,'better','GRA','better 已经是比较级。'],
  [/\bdiscuss about\b/i,'discuss','GRA','discuss 后直接接讨论的对象。'],
  [/\b(some|any|this|more) informations\b/i,'$1 information','GRA','information 通常不可数。'],
  [/\bin my opinion,?\s+i (think|believe)\b/i,'I think','FC','保留一个表达立场的开头，尽快说出观点。'],
  [/^I think(?= (?:that|we|I|you|it|the|they|my|people|our|this|schools|children)\b)/i,'I’d say','FC','用较短的开头，自然地引出判断。'],
  [/^I (?:very much |really )?like (?=(?:(?:the|my|this|our|a|an) |[a-z]+ing\b|music\b|books\b|sports\b))/i,'I’m fond of ','LR','接名词或动名词时，可以用 be fond of 表达喜爱。'],
  [/^I usually(?= (?:walk|spend|play|eat|drink|read|go|take|get|travel|cycle|meet|try|visit|watch|listen|stay|work|study|use|cook|leave|run|buy|bring|start|finish|choose|prefer|wake|have|see|talk|find|sit|drive|look|write)\b)/i,'I tend to','LR','描述习惯时可用 tend to 加动词原形。'],
  [/^I (?:really )?enjoy(?= (?:[a-z]+ing\b|the |my |this |music\b|books\b)) /i,'I take pleasure in ','LR','用 take pleasure in 表达乐趣，后接名词或动名词。'],
  [/\bvery good at\b/i,'particularly good at','LR','描述擅长的事时，可以用 particularly 突出一项特长。'],
  [/^I want to\b/i,'I’d like to','LR','在表达愿望或请求时，would like to 更委婉。'],
  [/^There are a lot of\b/i,'There are plenty of','LR','强调数量充足时可以用 plenty of。'],
  [/^One of the reasons is that\b/i,'One reason is that','FC','直接给出一条原因，方便衔接下文。'],
  [/^As far as I am concerned,?\s*/i,'In my view, ','FC','说出自己的立场后尽快进入论据。'],
  [/^In my free time\b/i,'In my spare time','LR','spare time 也可以表示空闲时间。'],
  [/\bvery tired\b/i,'exhausted','LR','确实筋疲力尽时，可以用 exhausted。'],
  [/\bvery important\b/i,'crucial','LR','表示对结果至关重要时，用具体的形容词。'],
  [/\ba lot of time\b/i,'quite a bit of time','LR','quite a bit of time 可以自然地表示花了不少时间。'],
  [/\bfor example\b/i,'for instance','FC','切入具体例子时，可以换一个引导语。'],
  [/\bbecause of\b/i,'as a result of','FC','后接名词短语时可以这样引出原因。'],
  [/\b(we|they|you) are(?= [a-z])/i,'$1’re','GRA','主语和 are 连读，适合自然叙述。'],
  [/\b(it|that) is(?= [a-z])/i,'$1’s','GRA','在不强调 is 时可用缩略式。'],
  [/\bI am(?= [a-z])/,'I’m','GRA','非重读时使用缩略形式，注意连读。'],
  [/\bI have (been|seen|done|tried|visited|had|learned|learnt)\b/,'I’ve $1','GRA','现在完成时口语中常把 I have 连读。'],
  [/\b(do not|cannot|will not)\b/i,m=>({'do not':'don’t',cannot:'can’t','will not':'won’t'})[m.toLowerCase()],'GRA','不需要刻意强调否定时，试试缩略形式。']
]

function suggest(line){
  for(const [pattern,replacement,criterion,why] of changes){
    if(!pattern.test(line))continue
    const revised=line.replace(pattern,replacement)
    return {revised:/^[A-Z]/.test(line)?revised[0].toUpperCase()+revised.slice(1):revised,criterion,why}
  }
  // Leave the original statement intact. This is an optional exercise in
  // connecting ideas, not a claim that the student made a language error.
  const question=/\?$/.test(line)
  const example=question?'One possible answer is …':'A good example of this is …'
  return {criterion:'FC',revised:line+(/[.?!…]$/.test(line)?' ':'. ')+example,
    why:question?'保留这个问题，试着给出一种解释。省略处请自己补充。':'原句可保留。试着用后半句补一个亲身经历，省略处由你自己填。',frame:true}
}

function splitAnswer(text){
  if(typeof Intl.Segmenter==='function')return [...new Intl.Segmenter('en',{granularity:'sentence'}).segment(text)]
  return [...text.matchAll(/[^.!?\n]+[.!?]*|[.!?]+/g)].map(m=>({segment:m[0],index:m.index}))
}

export function lineFeedback(rounds,edits=[],descriptors=[]){
  const results=[]
  let base=0
  for(const [round,{answer}] of rounds.entries()){
    for(const {segment,index} of splitAnswer(answer)){
      const original=segment.trim()
      if(!original||!/[a-z]/i.test(original))continue
      const start=base+index+segment.indexOf(original), end=start+original.length
      const applied=edits.filter(e=>e.start>=start&&e.end<=end&&e.from===original.slice(e.start-start,e.end-start)&&
        descriptors.some(d=>d.id===e.descriptorId&&d.criterion!=='P'))
      let revised=original
      for(const e of [...applied].sort((a,b)=>b.start-a.start)){
        revised=revised.slice(0,e.start-start)+e.to+revised.slice(e.end-start)
      }
      const local=applied.length?null:suggest(original)
      const notes=applied.length?applied.map(e=>({why:e.why,ref:e.descriptorId,change:e.from+" → "+e.to})):
        [{why:local.why,ref:descriptors.find(d=>d.criterion===local.criterion)?.id}]
      results.push({round:round+1,original,revised:local?.revised??revised,notes,
        type:applied.length?'AI 改写':local.frame?'延展练习':'本地替换'})
    }
    base+=answer.length+1
  }
  return results
}
