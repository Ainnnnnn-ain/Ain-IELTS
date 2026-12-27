const paths={
 timer:'M9 2h6m-3 1v2m6 3 2-2M12 9v5l3 1m5-2a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15',
 game:'M8 6h8c3 0 4 1 5 6s2 9-2 8l-4-4H9l-4 4c-4 1-3-3-2-8s2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2-2h.1',
 book:'M12 6Q7 3 2 5v14q6-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 spark:'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9ZM19 2v6m-3-3h6',
 moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
 sun:'M12 3V1m9 11h2M12 21v2M3 12H1m5-6L4 4m14 2 2-2m-2 14 2 2M6 18l-2 2M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0Z',
 key:'M15 3a6 6 0 1 1-2 12l-3 3H7v3H3v-4l6-6a6 6 0 0 1 6-8ZM16 8h.1',
 right:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 next:'M9 5l7 7-7 7', check:'m4 13 5 5L20 6',
 repeat:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
 edit:'M3 21l5-1L21 7l-4-4L4 16Zm11-15 4 4',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5Zm7 5v2',
 hear:'M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v7H5q-2 0-2-3Zm18 0h-4v7h2q2 0 2-3Z',
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3',
 swap:'M3 7h17l-4-4m4 14H3l4 4',
 link:'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14',
 close:'M5 5l14 14M5 19 19 5',
 flag:'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
 target:'M19 9a8 8 0 1 1-4-4m-1 4a4 4 0 1 0 2 3M12 12l9-9m-4 0v4h4',
 note:'M6 3h14v18H6ZM3 7h5m-5 5h5m-5 5h5m5-10v5m0 4h.1'
}
export const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
export const flame=`<svg viewBox="0 0 42 48" width="38" height="42" aria-hidden="true"><path d="M21 4C23 13 12 15 13 24L8 19C-6 43 27 54 36 35Q41 26 31 14L30 22Q29 12 21 4Z" fill="var(--warm-bg)" stroke="var(--accent-warm)" stroke-width="2"/><path d="M22 23q-12 11-3 15c9 2 11-9 3-15" fill="var(--accent-warm)"/></svg>`
export function island(n,locked,done){
  const motif=['book','spark','flag','target','note'][n%5]
  return `<span class="islet ${locked?'locked':''}"><svg viewBox="0 0 80 80" aria-hidden="true" fill="var(--card)" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
   <circle cx="40" cy="40" r="34" stroke="var(--line)" stroke-width="1.3"/>
   <path d="M40 11 65 26V54L40 69 15 54V26Z" fill="var(--soft)" stroke-opacity=".4"/>
   <path d="${paths[motif]}" transform="translate(25 25) scale(1.25)" fill="none" stroke-width="1.7"/>
   </svg><i>${icon(locked?'lock':done?'check':'right',14)}</i></span>`
}

export function owl(mark=false){
  const face=`<path d="M30 48Q15 31 19 12Q44 13 53 24Q68 20 83 24Q95 13 117 12Q121 31 106 48Q120 85 93 107Q67 125 38 107Q15 88 30 48Z" fill="var(--card)" />
   <path d="M26 29Q65 28 68 58Q72 28 110 29M22 21Q38 21 48 31M114 21Q98 21 88 31" />
   <g fill="var(--soft)"><circle cx="46" cy="57" r="22"/><circle cx="90" cy="57" r="22"/></g>
   <g fill="currentColor"><circle cx="48" cy="58" r="7"/><circle cx="88" cy="58" r="7"/><path d="M63 72l5 7 5-7-5-3Z"/></g>
   <g fill="var(--card)" stroke="none"><circle cx="50" cy="55" r="2.5"/><circle cx="90" cy="55" r="2.5"/></g>
   <path d="M41 87q5 7 10 0m34 0q5 7 10 0M54 96q5 7 10 0m8 0q5 7 10 0"/>`
  return `<svg class="${mark?'logomark':'etch'}" viewBox="${mark?'8 4 120 120':'0 0 300 260'}" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${mark?6:2.6}">
  ${mark?face:`<g stroke-width="1"><circle cx="150" cy="132" r="119" stroke-opacity=".22"/><circle cx="150" cy="132" r="109" stroke-dasharray="1 6" stroke-opacity=".5"/>
  <circle cx="150" cy="132" r="94" fill="var(--card)" stroke="none" opacity=".67"/></g>
  <path d="M77 168q-37-12-50-52m15 27q-16 1-26-14 17 0 26 14Zm18 14q-10-13-4-27 10 13 4 27Zm-9-5q-15 8-28 1 10-9 28-1Zm171 18q32-5 54-43m-37 36q5-15-3-25-7 12 3 25Zm14-10q18 1 29-11-14-2-29 11Zm14-12q-7-13 1-26 6 12-1 26Z" stroke-width="1.7" fill="var(--soft)"/>
  <path d="M50 71v16m-8-8h16m167-31v10m-5-5h10m28 31v21m-9-10h18M92 24v12m-6-6h12" stroke-width="1.7"/>
  <g transform="translate(82 49)">${face}</g>
  <path d="M62 152Q108 142 150 161Q192 142 238 152L229 203Q190 194 150 214Q110 194 71 203Z" fill="var(--soft)"/>
  <path d="M70 143Q112 135 150 157Q188 135 230 143L222 195Q186 189 150 209Q114 189 78 195ZM150 157V209" fill="var(--card)"/>
  <path d="M86 158q25-2 49 10m-47 1q24-2 46 9m-44 2q24-2 35 5m89-27q-25-2-49 10m47 1q-24-2-46 9m44 2q-24-2-35 5" stroke-width="1.4"/>
  <path d="M82 130q-23-2-11 38 19-3 23-20 2-15-12-18Zm136 0q23-2 11 38-19-3-23-20-2-15 12-18Z" fill="var(--card)"/>`}</svg>`
}
