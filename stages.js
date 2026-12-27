// Five themes revisited at increasing difficulty. Each row gives a chapter title,
// preferred source topics and a short, hand-picked set of core words. These are
// teaching priorities, not claimed exam frequency ranks or individual band scores.
const paths = [
  [
    ['住宿与日常用品','住宿与预订 住房与日常 日常物品','accommodation deposit vacancy facilities reservation rent lease refund cancel available apartment luggage'],
    ['社区与人际关系','生活与街区 家庭与人际 社会与交往','commute convenient routine affordable spacious volunteer household relative restaurant neighbor pharmacy laundry'],
    ['饮食与生活方式','营养与健康 身体与感官','intake nutrient deficiency fibre digest appetite adequate chronic dietary nutrition dairy moderate'],
    ['健康与医疗风险','健康与医疗 状态与处境','diagnosis symptom immunity prevention infection epidemic prescription recovery treatment mortality vaccination healthcare']
  ],
  [
    ['校园课程与时间','校园与课程 时间与安排 教育与学术','lecture seminar assignment deadline enrol attendance classroom course library registration textbook campus'],
    ['文化与传媒','文化与艺术 科技与传媒','heritage tradition museum exhibition audience broadcast headline publication article coverage source journalism'],
    ['教育与学术表达','教育与机会 学术写作 语言与交流','curriculum literacy vocational tuition inequality disadvantaged evidence thesis reference outline assumption premise'],
    ['实验设计与论证','科研与实验','hypothesis variable sample bias replicate infer reliable empirical methodology validity criterion evaluate']
  ],
  [
    ['问路与出行','城市与交通 运动与方向 体育与休闲','station ticket route arrival departure airport timetable passenger journey fare railway terminal'],
    ['自然与生态','环境与生态 动物与生境 自然与农业','sustain habitat species scarce conserve adapt erosion restore wildlife ecosystem extinction climate'],
    ['材料与生产过程','工业与材料 动作与操作 物品与特性','manufacture conversion factory timber fabric engine metal material durable thermal hazardous nuclear'],
    ['地貌变化与灾害','气候与地貌 风险与应对 性质与区别','mitigate earthquake drought rainfall glacier flooding sediment fertile reservoir precaution contamination depletion']
  ],
  [
    ['职业与工作场景','工作与成长 职场与心理','office manager interview telephone career colleague engineer applicant shift workload overtime employment'],
    ['经济与市场','经济与商业','income budget demand supply consumer salary investment purchase debt profit revenue competition'],
    ['决策与协作','规划与决策 行动与实践 情感与态度','collaborate motivation achievement pressure feasible adopt propose approach consequence measure option effective'],
    ['社会治理与法律','治理与公共服务 社会与法律','legislation enforcement justice authority community liability reform equality transparency migration legitimacy restriction']
  ],
  [
    ['数量与人物特征','数量与空间 人物与职业 特征与描述','width length height quarter metre scale total border client writer designer accountant'],
    ['特征与比较','形态与特征 特点与比较','identical distinctive additional equivalent various apparent principal crucial beneficial adverse typical distinct'],
    ['图表与趋势','图表与趋势 变化与发展 程度与频率','proportion peak decline fluctuate steady sharply approximately respectively percentage significant marginal annually'],
    ['推理与观点辨析','思考与认知 评价与观点 描述与说明','objective attribute distinction abstract speculate clarify emphasize illustrate reinforce subtle alternative prevalent']
  ]
]

const wordKey = w => w.word.trim().toLowerCase()
const keyFor = (chapter,level) => chapter+'-'+level

function difficulty(w,part) {
  const word=wordKey(w)
  const endings=/(tion|sion|ence|ance|ity|ment|ous|ism|ive)$/.test(word)
  const skill=({Listening:-.7, Speaking:-.2, Reading:.2, Writing:.5})[w.skill] || 0
  return part*2.4 + word.length*.45 + (endings ? .8 : 0) + skill
}

export function stageChapters(words) {
  const chapters=[], topics=new Map(), cores=new Map()
  const pools=paths.map(()=>[])
  paths.forEach((path,track)=>path.forEach(([title,tags,anchors],part)=>{
    const index=part*paths.length+track
    chapters[index]={number:index+1,stage:part+1,title,levels:[[],[],[],[]],words:[]}
    for(const tag of tags.split(' ')) topics.set(tag,{track,part})
    anchors.split(' ').forEach((key,rank)=>cores.set(key,{index,rank}))
  }))
  // Distribute within each theme. The legacy 'stage' field remains untouched.
  words.forEach((w,i)=>{
    const core=cores.get(wordKey(w))
    if(core) chapters[core.index].words.push(w)
    else {
      const {track,part}=topics.get(w.topic)||{track:i%paths.length,part:0}
      pools[track].push({w,score:difficulty(w,part),i})
    }
  })
  pools.forEach((pool,track)=>{
    pool.sort((a,b)=>a.score-b.score||a.i-b.i)
    const path=paths[track]
    path.forEach((_,part)=>{
      const chapter=chapters[part*paths.length+track]
      chapter.words.sort((a,b)=>cores.get(wordKey(a)).rank-cores.get(wordKey(b)).rank)
      const start=Math.floor(part*pool.length/path.length)
      const end=Math.floor((part+1)*pool.length/path.length)
      for(const {w} of pool.slice(start,end)) chapter.words.push(w)
      chapter.words.forEach((w,i)=>chapter.levels[i%4].push(w))
    })
  })
  return chapters
}

function rotate(pool,size,attempts) {
  const n=Math.min(size,pool.length)
  const offset=attempts*(n===pool.length?1:n)
  return Array.from({length:n},(_,i)=>pool[(offset+i)%pool.length])
}

// Exposure and mastery are separate. A fuzzy answer still counts as seen,
// and is selected for the Boss by the weakness rules below.
export function stageUnseen(chapter,state) {
  const seen=new Set((state.history||[]).map(entry=>entry.word))
  return chapter.words.filter(w=>{
    const key=wordKey(w)
    return !state.cards?.[key]&&!state.errors?.[key]&&!seen.has(key)
  })
}

function bossDeck(chapter,state,size,attempts) {
  const missed=new Set()
  for(let level=1;level<=5;level++){
    const result=state.trail?.results?.[keyFor(chapter.number,level)]
    for(const key of result?.misses||[]) missed.add(key.trim().toLowerCase())
  }
  const weak=[], core=[], rest=[]
  chapter.words.forEach((w,i)=>{
    const key=wordKey(w), card=state.cards?.[key]
    if(missed.has(key)||state.errors?.[key]>0||card?.rating===2||card?.rating===3) weak.push(w)
    else if(i<12) core.push(w)
    else rest.push(w)
  })
  // Include every weak word even when this means exceeding the chosen size.
  // Leave room for fresh core words and rotate other examples on later visits.
  const coreCount=Math.min(core.length,Math.max(Math.ceil(size/4),size-weak.length-rest.length))
  const regular=rotate(core,coreCount,attempts)
  const unseen=new Set(stageUnseen(chapter,state))
  const fresh=rest.filter(w=>unseen.has(w))
  const familiar=rest.filter(w=>!unseen.has(w))
  const remaining=()=>Math.max(0,size-weak.length-regular.length)
  regular.push(...rotate(fresh,remaining(),attempts))
  regular.push(...rotate(familiar,remaining(),attempts))
  const review=rotate(weak,weak.length,attempts)
  const mixed=[], total=review.length+regular.length
  let r=0, c=0
  for(let i=1;i<=total;i++){
    mixed.push(r*total<i*review.length?review[r++]:regular[c++])
  }
  return mixed
}

export function stageDeck(chapter,level,s={},quantity=s.trail?.quantity) {
  if(!Number.isInteger(level)||level<1||level>5) return []
  const size=[15,25,40].includes(quantity)?quantity:25
  const tries=s.trail?.results?.[keyFor(chapter.number,level)]?.attempts
  let attempts=Number.isSafeInteger(tries)&&tries>0?tries:0
  const pool=level===5?chapter.words:chapter.levels[level-1]
  if(s.trail?.mode==='free' && s.history?.length && pool.length){
    // Free practice never writes a challenge result. Use local exposures to
    // rotate its questions without recording a challenge attempt or unlocking levels.
    const ids=new Set(pool.map(wordKey))
    let seen=0
    for(const entry of s.history) if(ids.has(entry.word)) seen++
    attempts=Math.floor(seen/Math.min(pool.length,size))
  }
  if(level===5) return bossDeck(chapter,s,size,attempts)
  const deck=rotate(pool,size,attempts)
  if(deck.length<size){
    // 3,080 / 80 leaves 38 or 39 assigned words per level. For a 40-word
    // round draw the remaining review words from the same chapter only.
    const own=new Set(pool.map(wordKey))
    const extra=chapter.words.filter(w=>!own.has(wordKey(w)))
    deck.push(...rotate(extra,size-deck.length,attempts+level-1))
  }
  return deck
}

export function stageScore(correct,total,boss=false) {
  if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(correct)||correct<0||correct>total)
    return {percent:0,stars:0,passed:false}
  // A near miss cannot round up into a pass in the UI or the saved progress.
  const percent=Math.floor(correct*100/total)
  const stars=percent>=95?3:percent>=85?2:percent>=70?1:0
  return {percent,stars,passed:percent>=(boss?85:70)}
}

export function stageOpen(trail,chapterNumber,level) {
  if(!Number.isInteger(chapterNumber)||chapterNumber<1||chapterNumber>20||
     !Number.isInteger(level)||level<1||level>5) return false
  if(trail?.mode==='free') return true
  const target=(chapterNumber-1)*5+level-1
  for(let i=trail?.skipped===true?25:0;i<target;i++){
    if(!trail?.results?.[keyFor(Math.floor(i/5)+1,i%5+1)]?.passed) return false
  }
  return true
}
