// Assemble only our own ES modules and built-in audio. Never embed user materials or credentials.
import {readFileSync,writeFileSync} from 'node:fs'
const raw=file=>readFileSync(new URL(file,import.meta.url))
const text=file=>raw(file).toString()
const data=(file,type)=>'data:'+type+';base64,'+raw(file).toString('base64')
function module(file){
  const input=text(file+'.js')
  const names=[...input.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map(m=>m[1]).join(',')
  const body=input.replace(/^import .*$/gm,'').replace(/^export /gm,'')
  return names?`const {${names}}=(()=>{\n${body}\nreturn {${names}}})();`:body
}
const script=['words','art','zhenjing','trail','plan','continuity','study','calendar','reminders','insights','audio','corpora','rag','wordLab','speakingFeedback','coach','stages','stageQuestions','journey','app'].map(module).join('\n')
  .replaceAll('icon.svg',data('icon.svg','image/svg+xml'))
  .replaceAll('voice-us.mp3',data('voice-us.mp3','audio/mpeg'))
  .replaceAll('voice-gb.mp3',data('voice-gb.mp3','audio/mpeg'))
  .replaceAll('</script','<\\/script')
const css=(text('style.css')+'\n'+text('coach.css')+'\n'+text('plan.css')+'\n'+text('insights.css')+'\n'+text('focus.css')+'\n'+text('journey.css')+'\n'+text('speech.css')+'\n'+text('zhenjing.css')).replaceAll('valley.svg',data('valley.svg','image/svg+xml'))
const records=['synonyms_corpus','band_descriptors','collocations_templates']
const corpora=JSON.stringify(Object.fromEntries(records.map(n=>[n,text('materials/'+n+'.json')]))).replaceAll('<','\\u003c')
const html=text('index.html')
  .replace(/<link rel="icon"[\s\S]*?<\/head>/,()=>`<link rel="icon" href="${data('icon.svg','image/svg+xml')}"><style>${css}</style></head>`)
  .replace(/<script type="module".*?<\/script>/,()=>`<script type="module">window.AIN_MATERIALS=[];window.AIN_CORPORA=${corpora};\n${script}\n</script>`)
writeFileSync(new URL('preview.html',import.meta.url),html)
