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
export const flame=`<svg viewBox="0 0 48 52" width="44" height="48" aria-hidden="true"><path d="M23 1C26 16 9 18 12 27q-6-3-5-10C-10 48 25 60 39 43c11-13 1-28-3-30 1 7-3 9-3 9S35 8 23 1" fill="#ff8243"/><path d="M23 22c1 9-9 10-8 18 2 14 22 9 18-3-2-7-8-10-10-15" fill="#ffda61"/></svg>`
export function island(n,locked,done){
  const c=['#56bd86','#85b8ef','#f7bb66','#b09bdf','#79cfc3','#92c878','#e69875','#81b2d5','#74c7ad','#d3a3d9'][n%10]
  const scenes=[
   '<path fill="#197c64" d="M22 51 35 19l13 32Zm31 4 11-25 11 25Z"/><path fill="#2fa470" d="m32 54 16-43 16 43Z"/><path stroke="#714e3f" stroke-width="4" d="M48 52v7M35 48v7m29-6v7"/>',
   '<path fill="#658aca" d="M11 55 35 18l25 37Z"/><path fill="#39609e" d="M32 55 61 9l28 46Z"/><path fill="white" d="m49 28 12-19 12 19-9-3-5 5-4-5Zm-24 6 10-16 10 16-10-4Z"/>',
   '<path d="M50 55V25M36 54V33" stroke="#ae7245" stroke-width="5"/><path fill="#de8036" d="M17 40 36 15l17 25Z"/><circle fill="#ffb42e" cx="55" cy="27" r="19"/><path stroke="#ac633a" stroke-width="4" d="M55 55V30l10-6"/>',
   '<path fill="#7565bc" d="M24 55V24h13v11h21V24h14v31Z"/><path fill="#ff7796" d="m19 25 12-17 11 17Zm34 0L65 8l12 17Z"/><path fill="white" d="M43 55V45a5 5 0 1 1 10 0v10"/>',
   '<path fill="#217e83" d="M16 54q27-18 57-2l10 7H16Z"/><path fill="#f36b54" d="M49 11 26 42h23Z"/><path fill="#fffbee" d="M54 16v26h20Z"/><path fill="#ab693d" d="M21 46h57l-9 9H30Z"/>',
   '<path fill="#488461" d="M48 53Q14 57 18 23q32 0 30 30"/><path fill="#239263" d="M48 52Q40 17 79 12q4 32-31 40"/><path fill="none" stroke="#cdf0a5" stroke-linecap="round" stroke-width="3" d="m29 34 19 18 18-26M48 52v7"/>',
   '<path fill="#fff2c9" d="M28 30h40v27H28z"/><path fill="#bc6043" d="m19 33 29-23 29 23z"/><path fill="#945135" d="M43 56V44a5 5 0 0 1 10 0v12"/><path fill="#69b7c1" d="M31 39h8v8h-8zm26 0h8v8h-8z"/><path fill="#e88956" d="M60 20v-8h6v13z"/>',
   '<path fill="#316487" d="m36 57 9-23h6l9 23h-5l-7-16-7 16z"/><g transform="rotate(-28 48 30)"><rect x="19" y="26" width="56" height="12" rx="3" fill="#446695"/><rect x="39" y="22" width="36" height="19" rx="5" fill="#ffcf74"/><rect x="68" y="20" width="9" height="23" rx="3" fill="#324d78"/></g><circle cx="48" cy="35" r="5" fill="#fff1b7"/>',
   '<path fill="#388f7e" d="M11 56V37h15V23h17v33z"/><path fill="#21766e" d="M40 55V10h19v15h9v30z"/><path fill="#51a995" d="M62 56V33h20v23z"/><path fill="none" stroke="#d5f9e5" stroke-width="4" stroke-dasharray="4 4" d="M33 28v18M48 17v31M56 31v15M71 38v11"/>',
   '<path fill="#8365ad" d="M15 25q14-4 33 3 18-7 33-3v34q-16-4-33 1-18-5-33-1z"/><path fill="#fff8da" d="M20 17q15-2 28 6 15-8 28-6v34q-15-1-28 6-13-7-28-6z"/><path fill="none" stroke="#ceb6ab" stroke-width="2" d="M48 23v34M26 27l16 4m-16 5 16 4m28-13-16 4m16 5-16 4"/><path fill="#ee8557" d="M60 16h8v18l-4-3-4 4z"/>'
  ]
  return `<span class="islet ${locked?'locked':''}"><svg viewBox="0 0 96 86" aria-hidden="true"><ellipse cx="48" cy="74" rx="36" ry="6" fill="#073935" opacity=".085"/><path d="M6 53v9a42 14 0 0 0 84 0v-9" fill="${c}"/><path d="M6 53v9a42 14 0 0 0 84 0v-9" fill="#003437" opacity=".2"/><ellipse cx="48" cy="53" rx="42" ry="14" fill="${c}"/><ellipse cx="48" cy="53" rx="36" ry="11" fill="white" opacity=".23"/>${scenes[n%scenes.length]}</svg><i>${icon(locked?'lock':done?'check':'flag',14)}</i></span>`
}
