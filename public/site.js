// Menu, audio player, timestamps and the live episode list. Every page reads fine without it.
document.documentElement.classList.add('js')
{
const $=s=>document.querySelector(s),root=document.documentElement.dataset.root??'/'
const PLAY='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5v15l13-7.5z"/></svg>',PAUSE='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>'
const menu=$('.menu'),nav=$('.site nav')
menu?.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded',false);menu.focus()}})

const bar=document.createElement('section');bar.id='bar';bar.hidden=true;bar.setAttribute('aria-label','Audio player')
bar.innerHTML='<p id="now" role="status"></p><audio controls preload="none"></audio>'
document.body.append(bar)
const A=bar.querySelector('audio'),now=bar.querySelector('p');let cur=null
const key=u=>'bsu:'+u,get=u=>{try{return +localStorage.getItem(key(u))||0}catch{return 0}},put=(u,t)=>{try{t?localStorage.setItem(key(u),Math.floor(t)):localStorage.removeItem(key(u))}catch{}}
const paint=()=>document.querySelectorAll('[data-audio]').forEach(b=>{const on=b.dataset.audio===cur&&!A.paused;b.setAttribute('aria-pressed',on);const i=b.querySelector('i');if(i){i.innerHTML=on?PAUSE:PLAY;b.setAttribute('aria-label',(on?'Pause ':'Play ')+b.dataset.title)}})
// Plays a file, from a given second if there is one, or from where this browser last stopped.
function play(url,title,at){
 if(url===cur&&at===undefined&&!A.paused){A.pause();return}
 if(url!==cur){cur=url;A.src=url;now.textContent=title;bar.hidden=false;document.body.classList.add('playing')
  const t=at??get(url);if(t)A.addEventListener('loadedmetadata',()=>{A.currentTime=t},{once:true})
  if('mediaSession'in navigator)navigator.mediaSession.metadata=new MediaMetadata({title,artist:'Boston Speaks Up',artwork:[{src:root+'cover.jpg',sizes:'1400x1400',type:'image/jpeg'}]})
 }else if(at!==undefined){if(A.readyState)A.currentTime=at;else A.addEventListener('loadedmetadata',()=>{A.currentTime=at},{once:true})}
 now.textContent=title;A.play().catch(e=>{if(e.name==='NotSupportedError')fail()})
}
const fail=()=>{if(cur)now.textContent='The audio would not load here. Try Apple Podcasts or Spotify.'}
for(const v of['play','pause','ended'])A.addEventListener(v,paint)
A.addEventListener('error',fail)
A.addEventListener('ended',()=>put(cur,0));let saved=0
A.addEventListener('timeupdate',()=>{if(Math.abs(A.currentTime-saved)>5){saved=A.currentTime;put(cur,saved)}})
document.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return
 const b=e.target.closest('[data-audio]');if(b){e.preventDefault();play(b.dataset.audio,b.dataset.title);return}
 const t=e.target.closest('a[data-t]'),m=$('[data-audio].main');if(t&&m){if($('.soon'))e.preventDefault();play(m.dataset.audio,m.dataset.title,+t.dataset.t)}
})
// While the transcript is held back, a link to a moment offers to play it.
const at=/^#t-(\d+)/.exec(location.hash),soon=$('.soon')
if(at&&soon&&$('[data-audio].main')){const p=document.createElement('p'),a=document.createElement('a'),n=+at[1],z=x=>String(x).padStart(2,'0');a.className='btn';a.href=location.hash;a.dataset.t=n;a.textContent='Play from '+(n>3599?Math.floor(n/3600)+':'+z(Math.floor(n/60)%60):Math.floor(n/60))+':'+z(n%60);p.append(a);soon.append(p);addEventListener('load',()=>soon.scrollIntoView({block:'center'}))}
paint()

// Newest episodes: the publishing workflow keeps episodes.json up to date from the podcast feed.
const mins=s=>{const[h=0,m=0,x=0]=String(s).split(':').map(Number);return Math.max(1,Math.round(h*60+m+x/60))+' min'}
const day=d=>new Date(d).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'America/New_York'})
const list=$('#latest'),slot=$('#revisit')
if(list||slot)fetch(root+'episodes.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(({episodes=[],featured=[],revisits={}})=>{
 const row=(e,ul)=>{const li=document.createElement('li'),b=document.createElement('button'),d=document.createElement('div'),a=document.createElement('a'),s=document.createElement('small')
  b.type='button';b.className='play';b.dataset.audio=e.audio;b.dataset.title=e.title;b.append(document.createElement('i'))
  a.href=e.link;a.textContent=e.title;s.textContent=day(e.date)+', '+mins(e.length);d.append(a,s)
  if(e.blurb){const p=document.createElement('p');p.textContent=e.blurb;d.append(p)}
  li.append(b,d);ul.append(li)}
 if(list){list.textContent='';episodes.forEach(e=>row(e,list));if(featured.length){$('#featured').hidden=false;featured.forEach(e=>row(e,$('#featured ul')));$('#latest-h').textContent='More episodes'}}
 const r=slot&&(revisits[slot.dataset.id]||featured.find(e=>e.title.includes('(Ep. '+slot.dataset.id+')')))
 if(r){slot.hidden=false;row(r,slot.querySelector('ul'))}
 paint()
}).catch(()=>{})
}
