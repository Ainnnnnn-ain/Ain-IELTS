import {wordEvidence} from './rag.js'

// Original connected readings. A group can use a story only when every target
// occurs in its text. For mixed topics we build an extract-matching exercise.
const readings=[
  ['A second chance for a river',
    'During a dry spring, water became scarce in a small farming valley. To conserve what remained, farmers agreed to irrigate at night. A group of residents also set out to restore a strip of reeds along the river. They hoped the roots would limit erosion and provide a habitat for a rare species of frog.\n\nTo measure the impact, a team surveyed two stretches of the river. More frogs appeared near the reeds, but that stretch also had deeper water. The team will adapt its survey next year and compare sites of equal depth. A local school has offered to sustain the project by counting frogs each spring.',
    ['When did farmers agree to water their crops?','At night.'],
    ['Why could the team not attribute the change to the reeds alone?','The planted stretch had deeper water as well.'],
    ['How will the next survey reduce this uncertainty?','It will compare sites of equal depth.'],
    'a local environmental project','Which outdoor place near your home do you enjoy visiting?','Should local people or governments take the lead in protecting wildlife?'],
  ['The price of a spare room',
    'When Mina looked for student accommodation, the college website showed a vacancy beside the library. The room was still available, but the booking page did not mention a deposit. Before making a reservation, she called the office. The fee covered access to the sports facilities, but not the cost of meals.\n\nStudents who needed to cancel had until Friday to request a full refund. On Thursday a more affordable flat appeared in the same neighbourhood. Its kitchen was spacious and the train station was convenient for her daily commute. Mina checked the timetable before giving up the first room.',
    ['What information was missing from the booking page?','The deposit.'],
    ['Which expense did the fee exclude?','Meals.'],
    ['Why did the train timetable matter?','Mina needed to travel to college every day.'],
    'a decision about where to live','What makes a neighbourhood convenient for you?','How could cities make housing more affordable for students?'],
  ['The seminar that moved online',
    'A college decided to offer its weekly seminar online. Students could enrol on a compulsory module even if they lived far from campus. They watched a recorded lecture before each session and worked together on a short assignment. Attendance rose, yet fewer students met the first deadline.\n\nInterviews revealed that some students shared one computer with their family. The college gave them an extension and opened a computer room in the evenings. By the end of the term, most of the group had submitted their work on time. The changes came together, so their separate effects remain uncertain.',
    ['What did students watch before each session?','A recorded lecture.'],
    ['Why did some students need extra time?','They shared a computer with other family members.'],
    ['Could the college isolate the effect of the evening room?','No. The deadline also changed.'],
    'a change in the way someone studied','Do you prefer studying alone or in a group?','What can schools do to give students equal access to learning?'],
  ['Counting bicycles',
    'After a bridge opened, the proportion of residents cycling to work rose from approximately one fifth to one third. The new route reached a morning peak at eight. Counts on two older routes fell by ten and fifteen per cent respectively. A newspaper described this as a steady decline in cycling.\n\nTransport officers disagreed. They pointed out that totals can fluctuate when the weather changes sharply. Moreover, some riders had simply moved to the bridge. A second survey would measure traffic on all three routes at the same time.',
    ['What share cycled to work after the bridge opened?','About one third.'],
    ['What time was busiest on the bridge?','Eight in the morning.'],
    ['What did the newspaper overlook?','Some cyclists had switched routes.'],
    'a change to a familiar journey','How do you get around on weekdays?','How should cities measure the success of new transport links?'],
  ['A lunch that lasted longer',
    'At a training centre, a nurse noticed that several visitors lost their appetite before lunch. A survey of food intake revealed that the morning snacks contained very little fibre. The nurse proposed a meal with whole grains, a source of this nutrient. She also asked whether visitors had enough time to digest breakfast before their first class.\n\nA small trial suggested that a later lunch helped. However, the study could not establish whether anyone had a dietary deficiency. An adequate assessment would require a longer record of meals and information about chronic health conditions.',
    ['What was in short supply in the morning snacks?','Fibre.'],
    ['What change appeared to help?','Serving lunch later.'],
    ['Why was the finding limited?','The trial could not establish whether anyone had a dietary deficiency.'],
    'a change to a daily routine','How do you decide what to eat for lunch?','What makes it difficult to compare diets across different groups?'],
  ['Revisiting a field experiment',
    'A research team found evidence that shade could reduce water loss from soil. To test this hypothesis, volunteers placed identical trays in sunny and shaded parts of a garden. The researchers kept one variable constant by giving every tray the same amount of water. Each volunteer selected a sample of soil from a nearby path.\n\nA reviewer pointed out a possible source of bias. Soil beside a path is often compacted by walkers. To obtain a more reliable result, the team would replicate the experiment using soil from several locations. Until then, it would be risky to infer that every garden would show the same pattern.',
    ['What did the volunteers keep constant?','The amount of water per tray.'],
    ['What was unusual about the soil?','Walkers may have compacted it.'],
    ['How would the team change the experiment?','It would take soil from several locations.'],
    'a time someone tried out an idea','What do you do when you are unsure about a claim?','Why is it useful to repeat a study in a different setting?']
]
// Spelling alone is insufficient (e.g. flat terrain vs a flat to rent).
// Each row lists only senses reviewed against the corresponding story.
const targets=[
  'sustain habitat species scarce conserve erosion restore project farming spring valley team depth impact provide survey',
  'accommodation deposit vacancy facilities reservation cancel refund available convenient affordable spacious student website access cost station office train neighbourhood daily library timetable booking',
  'lecture seminar assignment deadline extension attendance compulsory enrol family computer term offer weekly uncertain campus module',
  'proportion peak decline fluctuate steady sharply approximately respectively route newspaper bridge transport weather moreover traffic',
  'intake nutrient deficiency fibre digest appetite adequate chronic source trial lunch information health assessment food record training nurse require several dietary',
  'evidence hypothesis variable sample bias replicate infer reliable result experiment amount volunteer pattern soil research path reduce identical risky'
].map(s=>new Set(s.split(' ')))

const replies=[
  ['I often walk down to the river. A strip of reeds there provides a habitat for frogs, and I like listening to them just after sunset.',
   'I read about a project to restore a river bank. Farmers agreed to save water and schoolchildren counted frogs. The team had to rethink its survey because the water was deeper in one area.',
   'Local people can spot a change in a familiar place very quickly. I would ask the government to fund a longer survey so we could see the impact over several years.'],
  ['For me, a short walk to the station matters more than a big kitchen. If I miss one train, I can still get to class on time.',
   'I heard about a student who nearly paid a deposit on a room near her library. She found a more affordable option on Thursday and checked the timetable just before the refund deadline.',
   'Cities could ask colleges to publish the total cost of accommodation, including meals and travel. That would help students compare the real price of living in different neighbourhoods.'],
  ['I prefer to study alone before a seminar. Afterwards I like comparing notes with friends because we often notice different details in the same lecture.',
   'A college I read about moved a compulsory module online. Attendance improved, but some students had to share a computer, so the college opened a room in the evening. That detail stuck with me.',
   'I would ask students what gets in their way. A recorded lecture is useful, but a longer deadline or access to a computer may make a bigger difference for some families.'],
  ['On weekdays I usually cycle across a bridge. I leave before the morning peak because the route gets crowded around eight.',
   'I read about a bridge that changed the way people got to work. A newspaper saw a decline on the old routes. When officials checked the new route as well, a different picture emerged.',
   'I would compare journey times on the whole network. Traffic can fluctuate with the weather, so a single morning count could be misleading.'],
  ['I decide after my morning class. If I have an early breakfast, I tend to bring a packed lunch so I can eat as soon as I feel hungry.',
   'I read about a training centre where visitors had little appetite at lunchtime. The staff tried serving lunch later. It seemed to help, although they still needed a longer record of meals.',
   'People can remember what they ate but forget the size of each portion. Keeping a short diary might give a better estimate of food intake than a single interview.'],
  ['I look for the original evidence. If I see a claim about a new planting method, for example, I check how many gardens were involved.',
   'I heard about an experiment on shade and water loss. Volunteers used the same amount of water in each tray, but the soil came from just one path. I liked the idea of repeating it in another location.',
   'A second team might notice a source of bias the first team missed. If the result holds across several sites, it is easier to decide whether the idea will work elsewhere.']
]

const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const pattern=term=>new RegExp('(?<![A-Za-z0-9])'+escapeRE(term).replaceAll("'", "['’]")+'(?![A-Za-z0-9])','i')
const hasTerm=(text,key)=>pattern(key).test(text)
export function termRuns(text,terms){
  const parts=terms.filter(Boolean).sort((a,b)=>b.length-a.length).map(escapeRE)
  if(!parts.length)return [text]
  const matcher=new RegExp("(?<![A-Za-z0-9])("+parts.join('|').replaceAll("'","['’]")+")(?![A-Za-z0-9])",'ig')
  return text.split(matcher)
}

export async function labCards(terms,deck){
  const byId=new Map(deck.map(w=>[w.word.toLowerCase(),w]))
  return Promise.all(terms.map(async key=>{
    const card=byId.get(key)
    const hit=(await wordEvidence(key).catch(()=>[])).find(r=>r.headword.toLowerCase()===key)
    const example=[hit?.ielts_context,card?.example].find(s=>s&&hasTerm(s,key))
    return {key,example:example||'',zh:card?.zh||'',coll:card?.coll||'',
      alias:hit?.synonyms?.[0]||card?.syn?.[0]||'',ref:hit?.id||'',source:hit?.source||(card?.stage!=null?'Ain IELTS · 词库练习句':'个人词卡'),url:hit?.url||''}
  }))
}

function extracts(cards,turn){
  const ordered=cards.slice(turn%cards.length).concat(cards.slice(0,turn%cards.length))
  const sections=ordered.map(({key,example,zh,coll})=>example||
    (hasTerm(coll,key)?'The editor highlighted the phrase “'+coll+'” in the draft.':
    'A learner entered “'+key+'” in a personal glossary'+(zh?' with the note “'+zh+'”':'')+'.'))
  const first=ordered[0], last=ordered.at(-1)
  const gap=(s,w)=>s.replace(pattern(w),'______')
  const line=i=>String.fromCharCode(65+i)
  const quoted=sections.map((s,i)=>line(i)+'   '+s).join('\n\n')
  const second=ordered[1]?.key
  const matches=second?sections.flatMap((s,i)=>hasTerm(s,second)?[line(i)+' · '+s]:[]):[]
  const reading=[
    {q:'Complete the first extract with the original expression. '+gap(sections[0],first.key),a:first.key+' · '+sections[0]},
    last.alias?{q:'Which expression in extract '+line(sections.length-1)+' is closest in meaning to “'+last.alias+'”?',a:last.key+' · '+sections.at(-1)}:
      {q:'Which expression was recorded in the final extract?',a:last.key+' · '+sections.at(-1)},
    second?{q:'Which extracts use “'+second+'”? Find every occurrence.',a:matches.join(' / ')}:
      {q:'What does “'+first.key+'” mean in this context?',a:first.zh||first.alias||sections[0]}
  ]
  if(turn%2 && ordered.length===1){
    reading[0]={q:'Which word or phrase did the editor highlight?',a:first.key}
    reading[1]={q:'Complete the missing part of the phrase. '+gap(first.coll||sections[0],first.key),a:first.coll||sections[0]}
    reading[2]={q:'Read the sentence aloud. Can you repeat it without looking?',a:sections[0]}
  }
  return {title:ordered.length===1?'A closer look at '+first.key:'From the editor’s notebook',
    text:'An editor is checking short extracts for an English-language bulletin. Read each one independently. Pay attention to the precise meaning of the highlighted language.\n\n'+quoted,
    questions:reading,extracts:true}
}

function questionSet(cards,story,turn){
  const ordered=cards.slice(turn%cards.length).concat(cards.slice(0,turn%cards.length))
  const groups=Array.from({length:3},(_,i)=>ordered.filter((c,j)=>j%3===i))
  const focus=ordered[0].key
  const prompts=story?[story[6],'Describe '+story[5]+'. You can use a story you have heard. Explain what happened, who was involved and what changed.',story[7]]:[
    'Where might you come across the expression “'+focus+'” in daily life?',
    'Describe a time you came across a new idea in a report or conversation. Say what you learnt, how you checked it and why it mattered.',
    'How can teachers help people use unfamiliar vocabulary accurately outside the classroom?'
  ]
  const sample=story?[...replies[readings.indexOf(story)]]:[
    'I came across “'+focus+'” while reading in English. I wrote down the whole sentence because the words around it helped me remember the meaning.',
    'Last week I was comparing two articles for a class. I copied a line from the first one into my notes. I then looked for another example and explained the idea to a classmate in my own words.',
    'I would give students a real audience. For instance, they could explain a short news item to a friend, then check whether the friend understood the key expression.'
  ]
  // Reuse an attested sentence instead of guessing the part of speech of an
  // arbitrary imported word. Keep quotation and personal response distinct.
  const missing=ordered.find(c=>!sample.some(a=>hasTerm(a,c.key)))
  if(missing){
    const line=story?story[1].split(/(?<=[.!?])\s+/).find(s=>hasTerm(s,missing.key)):missing.example
    sample[1]+=line?' One line I remember is “'+line+'”':' The expression I wrote down was “'+missing.key+'”.'
  }
  if(turn%2){
    prompts[0]='When was the last time you learnt the meaning of a word such as “'+focus+'”?'
    sample[0]='I looked up “'+focus+'” last week. I found it easier to remember after I used it in a conversation.'
    prompts[2]='Why might two people draw different conclusions from the same example?'
    sample[2]='Past experience shapes what people notice. I would ask each person to point to the detail that changed their mind, then compare their explanations.'
  }
  return prompts.map((q,i)=>{
    const subset=groups[i].length?groups[i]:[ordered[i%ordered.length]]
    return {q,a:sample[i],cue:subset.map(c=>c.key).join(' · '),example:subset[0].example}
  })
}

export function localLab(cards,type,turn=0){
  if(!cards.length)throw Error('Choose at least one term')
  const story=readings.find(([,body],i)=>cards.every(c=>targets[i].has(c.key)&&hasTerm(body,c.key)))
  const passage=story?{title:story[0],text:story[1],questions:story.slice(2,5).map(([q,a])=>({q,a}))}:extracts(cards,turn)
  if(story && turn%2){
    const focus=cards[turn%cards.length].key
    const line=story[1].split(/(?<=[.!?])\s+/).find(t=>hasTerm(t,focus))
    passage.questions=[passage.questions[1],{q:'Complete the sentence from memory. '+line.replace(pattern(focus),'______'),a:focus+' · '+line},passage.questions[2]]
  }
  if(type==='speaking'){
    return {...passage,questions:questionSet(cards,story,turn)}
  }
  return passage
}

export function validLab(result,type,terms){
  if(!terms.length)return false
  const clean=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&/[a-z]/i.test(v)&&
    !/(?:<[^>]*>|https?:\/\/|javascript:|[\u0000-\u0008])/i.test(v)
  const {title,text,questions}=result||{}
  if(!clean(title,150)||!clean(text,3200)||!Array.isArray(questions)||questions.length!==3||
    questions.some(q=>!clean(q?.q,620)||!clean(q?.a,1200))||
    new Set(questions.map(q=>q.q.trim().toLowerCase())).size!==3)return false
  const count=(text.match(/[A-Za-z]+/g)||[]).length
  if(type==='reading'&&(count<70||count>260||!/[.?!]/.test(text)))return false
  if(type==='speaking'&&questions.some((q,i)=>!new RegExp('^Part\\s*'+(i+1)+'\\b','i').test(q.q)))return false
  const body=type==='reading'?text:[text,...questions.flatMap(o=>[o.q,o.a])].join('\n')
  // Ignore lists in any order when verifying coverage. A label or a
  // paragraph of comma-separated headwords is not a contextual use.
  const keys=terms.map(escapeRE).join('|').replaceAll("'", "['’]")
  const token='["“]?(?:'+keys+')["”]?'
  const list=new RegExp('(?<![a-z0-9])'+token+'(?:\\s*[,·|/]\\s*'+token+'){2,}(?![a-z0-9])','ig')
  const sentences=body.split(/(?<=[.!?])\s+|\n+/).filter(s=>
    !/^(?:target (?:terms?|words?)|words?|vocabulary|keywords?)\s*[:：]/i.test(s.trim())&&
    (s.match(/[a-z]+/ig)||[]).length>=4)
  const context=sentences.join(' ').replace(list,' ')
  return terms.every(w=>hasTerm(context,w))
}
