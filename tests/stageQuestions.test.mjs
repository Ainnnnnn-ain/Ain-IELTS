import test from 'node:test'
import assert from 'node:assert/strict'
import {checkStageAnswer,stageQuestion} from '../stageQuestions.js'
import {words} from '../words.js'

const get=term=>words.find(w=>w.word===term)
const make=(stage,term,index=0,context=null)=>stageQuestion(stage,get(term),index,words,context)
const types=[
  ['listen','complete'], ['synonym','distinguish'],
  ['cloze','collocation'], ['dictate','rewrite']
]

test('all 3,080 cards support eight exercises and every option set has one accepted answer',()=>{
  const before=JSON.stringify(words)
  for(const [chapter,kinds] of types.entries()) for(const [offset,kind] of kinds.entries()) {
    const slots=new Set()
    for (const [i,w] of words.entries()) {
      const q=stageQuestion(chapter+1,w,(i%20)*2+offset,words)
      const ref=kind+' '+w.word
      assert.equal(q.kind,kind,ref)
      for(const key of ['prompt','hint','title','answer','explanation']) {
        assert.ok(typeof q[key]==='string' && q[key].trim(),ref+' '+key)
      }
      assert.equal(q.audio,['listen','dictate'].includes(kind))
      assert.equal(q.mode,q.audio?'listen':['complete','rewrite'].includes(kind)?'write':'read')
      assert.ok(checkStageAnswer(q,q.answer).correct,ref)
      assert.equal(checkStageAnswer(q,'').correct,false,ref)
      if(['complete','dictate','rewrite'].includes(kind)) {
        assert.deepEqual(q.options,[],ref)
        assert.ok(!new RegExp('\\b'+w.word+'\\b','i').test(q.prompt),ref)
      } else {
        assert.equal(q.options.length,4,ref)
        assert.equal(new Set(q.options.map(s=>s.trim().toLowerCase())).size,4,ref)
        assert.deepEqual(q.options.filter(x=>checkStageAnswer(q,x).correct),[q.answer],ref)
        slots.add(q.options.indexOf(q.answer))
      }
      if(kind==='cloze') assert.equal(q.prompt.replace('______',w.word).toLowerCase(),w.example.toLowerCase(),ref)
      if(kind==='collocation') assert.equal(q.prompt.replace('______',q.answer).toLowerCase(),w.coll.toLowerCase(),ref)
      if(kind==='rewrite') assert.ok(checkStageAnswer(q,w.example).correct,ref)
    }
    if (slots.size) assert.equal(slots.size,4,kind)
  }
  assert.equal(JSON.stringify(words),before)
})

test('re-entering a challenge retains the same distractors and explanations',()=>{
  for(let i=0;i<10;i++){
    const q=make(2,'adapt',i)
    assert.deepEqual(make(2,'adapt',i),q)
    if(i%2){
      assert.ok(q.options.includes('adopt'))
      assert.match(q.explanation,/adopt/)
    }else{
      assert.equal(q.answer,'adjust')
      assert.ok(!q.options.includes('acclimatise'))
    }
  }
  assert.throws(()=>make(5,'adapt'))
})

test('word boundaries and a single exact occurrence are required to adopt a corpus example',()=>{
  const context={
    word:'sustain',synonyms:['maintain'],exam_trap:'注意持续时间。',
    ielts_context:'Higher fees could sustain this programme.'
  }
  const q=make(3,'sustain',0,context)
  assert.equal(q.prompt,'Higher fees could ______ this programme.')
  assert.match(q.explanation,/注意持续时间/)
  for(const invalid of [{word:'sustainability'},{ielts_context:'The project is sustainable.'},
      {ielts_context:'We sustain growth and sustain jobs.'}]) {
    assert.deepEqual(make(3,'sustain',0,{...context,...invalid}),make(3,'sustain'))
  }
})

test('character feedback isolates missing, extra, exchanged and substituted letters',()=>{
  const q=make(1,'sustain',1)
  const wrong=input=>checkStageAnswer(q,input).letters.filter(x=>x.wrong).map(x=>x.char).join('')
  assert.equal(wrong('susain'),'t')
  assert.equal(wrong('susxtain'),'x')
  assert.equal(wrong('susatin'),'ta')
  assert.equal(wrong('susdain'),'t')
  assert.equal(wrong(''),'sustain')
  assert.equal(wrong('  SUSTAIN '),'')
  assert.ok(checkStageAnswer(q,'  ＳＵＳＴＡＩＮ ').correct)
  assert.ok(!checkStageAnswer(q,'sustain!').correct)
  assert.ok(!checkStageAnswer(q,'x'.repeat(100000)).correct)
})

test('dictation accepts equivalent spellings, and rewrite accepts only the target or the completed sentence',()=>{
  assert.ok(checkStageAnswer(make(4,'behaviour'),'behavior').correct)
  const q=make(4,'sustain',1)
  assert.ok(checkStageAnswer(q,'SUSTAIN').correct)
  assert.ok(checkStageAnswer(q,get('sustain').example.replace(/\.$/,'').replaceAll(' ','   ')).correct)
  assert.ok(!checkStageAnswer(q,'maintain').correct)
  assert.ok(!checkStageAnswer(q,'sustain everything').correct)
})
