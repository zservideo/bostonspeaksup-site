// The conversation map. Drawing code comes from the approved prototype; pages, search and panels link to the real site.
{
const $=s=>document.querySelector(s),TAU=Math.PI*2,D=document.documentElement.dataset,root=D.root??'/',tail=D.tail||''
const app=$('.mapapp'),stage=$('.stage'),full=app.classList.contains('full')
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const still=matchMedia('(prefers-reduced-motion:reduce)').matches
let DB,eps=[],revs=[],revBy={},by={},topics=[],topicBy={},questions=[],qBy={}
let st={view:'topics',topic:null,q:null,focus:null,rev:null}
let W=0,H=0,headH=68,dpr=1,hover=null,depth=still?.25:.55,zoom=1,panX=0,panY=0,rush=0,paused=still
const moving=()=>!paused,mobile=()=>W<=820
const url=p=>root+p+tail
const when=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})
const num=e=>/^\d/.test(e.id)?'Episode '+Number(e.id):e.id==='special'?'Solo special':'Crossover episode'
const last=e=>e.names.length>1?e.names.map(n=>n.split(' ').pop()).join(', '):e.names[0].replace('Dr. ','').split(' ').slice(1).join(' ')
const initials=e=>e.names.length>1?String(e.names.length):e.names[0].replace('Dr. ','').split(' ').filter(w=>/^[A-Z]/.test(w)).map(w=>w[0]).filter((c,i,a)=>i===0||i===a.length-1).join('')


function ringSVG(e){let p='';for(let i=0;i<60;i++){const a=i/60*TAU-Math.PI/2,v=.06+e.v[i]/9*.34,c=Math.cos(a),s=Math.sin(a);p+=`M${(c*58).toFixed(1)} ${(s*58).toFixed(1)}L${(c*(58+v*110)).toFixed(1)} ${(s*(58+v*110)).toFixed(1)}`}
 return `<svg class="ring" viewBox="-104 -104 208 208" aria-hidden="true"><path d="${p}" stroke="#00a39a" stroke-width="4"/><circle r="52" fill="#002221"/><text y="17" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="46" fill="#fafaf8">${esc(initials(e))}</text></svg>`}
function sprite(e,bar,disc='#002221'){
 const c=document.createElement('canvas');c.width=c.height=224;const g=c.getContext('2d');g.translate(112,112)
 g.fillStyle=disc;g.beginPath();g.arc(0,0,106,0,TAU);g.fill()
 g.strokeStyle=bar;g.lineWidth=5
 for(let i=0;i<60;i++){const a=i/60*TAU-Math.PI/2,v=5+e.v[i]/9*40;g.beginPath();g.moveTo(Math.cos(a)*60,Math.sin(a)*60);g.lineTo(Math.cos(a)*(60+v),Math.sin(a)*(60+v));g.stroke()}
 return c
}

/* background: one shader, bent by the voice of whoever is in the centre */
const glc=$('#gl'),gl=glc.getContext('webgl',{antialias:false,alpha:false});let U={},voice=new Float32Array(64).fill(.6),phase=0
const frag=`precision highp float;uniform vec2 R,C;uniform float T,D,F;uniform sampler2D V;
const vec3 ink=vec3(0.,.133,.129),teal=vec3(0.,.639,.604),paper=vec3(.98,.98,.973);
void main(){
 float m=min(R.x,R.y);vec2 p=(gl_FragCoord.xy-C)/m;float r=length(p)+.004,a=atan(p.y,p.x);
 float v=texture2D(V,vec2(a/6.28318+.5,.5)).r;
 float l=log(r);
 float bend=D*(1.5*sin(a*3.+l*2.2+T*.11)+.9*sin(a*5.-l*3.1-T*.07));
 float k=mix(11.,17.,D);
 float w=clamp(k/(r*m)*1.3,.05,.5);
 /* stripe weight swells and thins around the ring, the Op Art trick that makes flat lines breathe */
 float swell=.42*sin(a*2.+l*1.6-T*.13)*D;
 float rings=smoothstep(-w,w,sin(k*l+v*mix(2.5,8.,F)+bend-T)-.25+swell);
 /* two cable fans, like the bridge towers; where they cross the rings the colours flip */
 vec2 q1=p-vec2(-.55,-.95),q2=p-vec2(.55,-.95);
 float t1=smoothstep(-.12,.12,sin(atan(q1.y,q1.x)*44.+bend*1.2+T*.2)-.45),t2=smoothstep(-.12,.12,sin(atan(q2.y,q2.x)*44.-bend*1.2-T*.2)-.45);
 float fans=abs(t1-t2)*smoothstep(.15,.7,length(q1))*smoothstep(.15,.7,length(q2));
 /* far end of the dial: fold the plane into twelve mirrored wedges */
 float seg=6.28318/12.;float af=abs(mod(a+T*.03,seg)-seg*.5);
 vec2 kp=r*vec2(cos(af),sin(af));
 float kal=smoothstep(-.12,.12,sin(length(kp-vec2(.42,.1))*mix(26.,44.,D)-T*1.2));
 float deep=smoothstep(.62,1.,D);
 float pat=abs(rings-fans*mix(.35,.9,D));pat=mix(pat,abs(pat-kal),deep);
 vec3 hi=mix(teal,paper,deep*smoothstep(.25,1.1,r)*(.25+.6*rings*fans));
 vec3 c=mix(ink,hi,pat*mix(.10,.80,D*sqrt(D)));
 c=mix(c,ink,smoothstep(.55,.0,r)*.45*(1.-F));
 gl_FragColor=vec4(c,1.);}`
function initGL(){
 if(!gl)return
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o}
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,frag));gl.linkProgram(pr);gl.useProgram(pr)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const l=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0)
 for(const n of 'RCTDFV')U[n]=gl.getUniformLocation(pr,n)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
}
const smoothVoice=e=>{const o=[];for(let i=0;i<64;i++){let s=0,n=0;for(let j=-2;j<=2;j++){const x=(Math.round(i/64*60)+j+60)%60,w=3-Math.abs(j);s+=e.v[x]*w;n+=w}o.push(s/n/9)}return o}
let eye={x:0,y:0,f:0},bytes=new Uint8Array(64)
function drawGL(){
 if(!gl)return
 const target=st.focus?by[st.focus].sv:null
 for(let i=0;i<64;i++){const t=target?target[63-(i+16+32)%64]:.55+.25*Math.sin(i/64*TAU*4);voice[i]+=(t-voice[i])*.05;bytes[i]=Math.max(0,Math.min(255,voice[i]*255))}
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,64,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes)
 const s=glc.width/W;gl.viewport(0,0,glc.width,glc.height)
 gl.uniform2f(U.R,glc.width,glc.height);gl.uniform2f(U.C,eye.x*s,(H-eye.y)*s);gl.uniform1f(U.T,phase);gl.uniform1f(U.D,depth);gl.uniform1f(U.F,eye.f);gl.drawArrays(gl.TRIANGLES,0,3)
}

/* layouts */
const cv=$('#map'),g=cv.getContext('2d');let hubs=[],labels=[]
function area(){
 const m=mobile(),open=$('#panel').classList.contains('open')
 if(m)return open?{x:6,y:8,w:W-12,h:Math.max(150,Math.min(H,innerHeight*.48-headH)-14)}:{x:6,y:116,w:W-12,h:H-124}
 return{x:20,y:80,w:W-40-(open?400:0),h:H-94}
}
const timeline=()=>[...eps,...revs].sort((a,b)=>a.d.localeCompare(b.d))
function setT(e,x,y,r,a=1,lab=0){e.tx=x;e.ty=y;e.tr=r;e.ta=a;e.lab=lab}
function ringPos(n,A,rad,inner){ /* n items on one or two ellipses filling the area */
 const out=[],cx=A.x+A.w/2,cy=A.y+A.h/2
 const two=n>9,n1=two?Math.max(4,Math.round(n*.36)):n,n2=n-n1
 const rx=A.w/2-rad-(mobile()?8:44),ry=A.h/2-rad-(mobile()?14:24)
 for(let i=0;i<n1;i++){const a=i/n1*TAU-Math.PI/2+(two?.3:0),f=two?inner:.82;out.push([cx+Math.cos(a)*rx*f,cy+Math.sin(a)*ry*f])}
 for(let i=0;i<n2;i++){const a=i/n2*TAU-Math.PI/2;out.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}
 return out
}
function dust(list,t){ /* everyone else drifts out to a far spiral, still visible */
 const A=area(),cx=A.x+A.w/2,cy=A.y+A.h/2,R=Math.hypot(A.w,A.h)/2
 list.forEach((e,i)=>{const a=i*2.39996+t*.02,f=.5+.5*((i*.618)%1);setT(e,cx+Math.cos(a)*R*f*1.05,cy+Math.sin(a)*R*f*.95,mobile()?4:6,.32)})
}
function layout(t){
 const A=area(),m=mobile(),cx=A.x+A.w/2,cy=A.y+A.h/2;hubs=[];labels=[]
 eye.tx=cx;eye.ty=cy;eye.tf=st.focus?1:0
 for(const e of revs){const b=e.base;setT(e,b.tx??cx,b.ty??cy,4,0)} /* Revisits show in the timeline only */
 if(st.focus){
  const f=by[st.focus],rel=f.rel.map(r=>by[r[0]]),R=m?Math.min(A.h*.135,48):Math.min(A.h*.17,112)
  dust(eps.filter(e=>e!==f&&!rel.includes(e)),t);setT(f,cx,cy,R,1,0)
  const rr=m?17:36,rx=A.w/2-rr-(m?14:70),ry=A.h/2-rr-(m?22:38)
  rel.forEach((e,i)=>{const a=[-.9,0,.9,Math.PI-.9,Math.PI,Math.PI+.9][i]+Math.sin(t*.12)*.04;setT(e,cx+Math.cos(a)*Math.min(rx,m?999:430),cy+Math.sin(a)*Math.min(ry,m?999:320),rr,1,2)})
  return
 }
 if(st.view==='topics'&&!st.topic){
  const wide=A.w>A.h*1.05,rows=wide?[4,5,4]:[2,3,3,3,2],cw=A.w/(wide?5:3),chh=A.h/rows.length
  const order=['media','founders','investors','arts','access','ecosystem','ai','leadership','civic','youth','health','consumer','host'];let k=0
  const S=Math.min(cw/2/122,chh/2/118,1.15)
  rows.forEach((n,ri)=>{for(let c=0;c<n;c++){
   const tp=topicBy[order[k++]],x=A.x+A.w/2+(c-(n-1)/2)*cw,y=A.y+chh*(ri+.5),mem=tp.primary
   hubs.push({id:tp.id,x,y,r:112*S,label:tp.short,n:tp.all.length,s:S})
   const two=mem.length>7,n1=two?Math.round(mem.length*.36):0,n2=mem.length-n1,spin=(ri%2?-1:1)*t*.03
   mem.forEach((e,i)=>{const o=i<n1,a=(o?(i+.5)/n1:(i-n1)/n2)*TAU+spin,q=(two?(o?60:98):82)*S;setT(e,x+Math.cos(a)*q,y+Math.sin(a)*q,(two?13:17)*S)})
  }})
  return
 }
 if(st.view==='topics'||(st.view==='questions'&&st.q)){
  const isQ=st.view==='questions',mem=isQ?[...new Set(qBy[st.q].a.map(a=>by[a[0]]))]:topicBy[st.topic].all
  const rad=m?(mem.length>14?12:18):mem.length>24?24:mem.length>14?29:36
  const P=ringPos(mem.length,A,rad,m?.7:isQ?.66:.56);dust(eps.filter(e=>!mem.includes(e)),t)
  mem.forEach((e,i)=>setT(e,P[i][0]+Math.sin(t*.4+i)*2,P[i][1]+Math.cos(t*.35+i*2)*2,rad,1,m&&mem.length>12?0:2))
  labels.push({x:cx,y:cy,w:Math.min(A.w*(isQ?.46:.42),m?140:380),t:isQ?qBy[st.q].q:topicBy[st.topic].name,s:m?18:isQ?38:42})
  hubs.push({id:null,x:cx,y:cy,r:0,s:1});return
 }
 if(st.view==='questions'){
  const wide=A.w>A.h*1.05,cols=wide?4:2,rows=8/cols,cw=A.w/cols,chh=A.h/rows,S=Math.min(cw/2/120,chh/2/120,1.35),used=new Set()
  questions.forEach((q,i)=>{const x=A.x+cw*(i%cols+.5),y=A.y+chh*(Math.floor(i/cols)+.5);hubs.push({id:q.id,q:1,x,y,r:112*S,label:m?q.k:q.q,n:q.a.length,s:S})
   const mem=q.a.map(a=>by[a[0]]).filter(e=>e.home===q.id);mem.forEach((e,j)=>{used.add(e);const a=j/mem.length*TAU+(i%2?-1:1)*t*.04;setT(e,x+Math.cos(a)*96*S,y+Math.sin(a)*96*S,12*S)})})
  dust(eps.filter(e=>!used.has(e)),t);return
 }
 /* time: one spiral, oldest in the centre. Revisits count as episodes of the year they came out. */
 const turns=m?4.6:3.7,rx=A.w/2-(m?16:46),ry=A.h/2-(m?18:34),P=[];let len=0
 for(let i=0;i<=900;i++){const f=.16+.84*i/900,a=f*turns*TAU+t*.012,x=cx+Math.cos(a)*rx*f,y=cy+Math.sin(a)*ry*f;if(i)len+=Math.hypot(x-P[i-1][0],y-P[i-1][1]);P.push([x,y,len])}
 const all=timeline(),step=len/(all.length-1);let j=0,yr=''
 all.forEach((e,i)=>{while(j<900&&P[j][2]<step*i)j++;const [x,y]=P[j];setT(e,x,y,Math.min(19,step*.31));if(e.d.slice(0,4)!==yr){yr=e.d.slice(0,4);const L=Math.hypot(x-cx,y-cy)||1,o=m?22:34;labels.push({x:x-(x-cx)/L*o,y:y-(y-cy)/L*o*.9,t:yr,s:m?13:18,w:80,year:1})}})
}

/* drawing */
function wrap(t,w){const o=[];let l='';for(const x of t.split(' ')){const n=l?l+' '+x:x;if(g.measureText(n).width>w&&l){o.push(l);l=x}else l=n}o.push(l);return o}
function textBlock(t,x,y,size,w,col='#fafaf8'){g.font=`${size}px Anton, Impact, sans-serif`;g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';const L=wrap(t.toUpperCase(),w);L.forEach((s,i)=>g.fillText(s,x,y+(i-(L.length-1)/2)*size*1.14));return L.length}
function plate(x,y,r,a){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(0,34,33,${a})`);q.addColorStop(.72,`rgba(0,34,33,${a*.86})`);q.addColorStop(1,'rgba(0,34,33,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function big(e,k,t){ /* the guest in the centre is drawn live, bars breathing slightly */
 g.save();g.translate(e.x,e.y);g.fillStyle='#002221';g.beginPath();g.arc(0,0,k*1.8,0,TAU);g.fill();g.strokeStyle='#fafaf8';g.lineWidth=k*.06
 for(let i=0;i<60;i++){const a=i/60*TAU-Math.PI/2,v=k*(.08+e.v[i]/9*.66*(moving()?1+.08*Math.sin(t*1.4+i*.5):1));g.beginPath();g.moveTo(Math.cos(a)*k*1.04,Math.sin(a)*k*1.04);g.lineTo(Math.cos(a)*(k*1.04+v),Math.sin(a)*(k*1.04+v));g.stroke()}
 g.font=`${k*.86}px Anton, Impact, sans-serif`;g.fillStyle='#fafaf8';g.textAlign='center';g.textBaseline='middle';g.fillText(initials(e),0,k*.06);g.restore()}
let boxes=[]
function name(e){
 const m=mobile(),s=m?13:14,t=(m?last(e):e.names.length>1?last(e):e.n)+(e.rev?', Revisit':'');g.font=`600 ${s}px Inter, sans-serif`;g.textAlign='center';g.textBaseline='top'
 const L=wrap(t,m?96:130).slice(0,2),w=Math.max(...L.map(x=>g.measureText(x).width));let y=e.y+e.r+3,x=Math.max(w/2+6,Math.min(e.x,W-w/2-6));const h=L.length*(s+3)
 const b=[x-w/2-4,y-1,x+w/2+4,y+h];if(e!==hover&&boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))return
 boxes.push(b);g.fillStyle='rgba(0,34,33,.86)';g.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);g.fillStyle='#fafaf8';L.forEach((q,i)=>g.fillText(q,x,y+1+i*(s+3)))
}
function draw(t){
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);g.translate(panX,panY);g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-W/2,-H/2);boxes=[]
 for(const h of hubs)if(h.id)plate(h.x,h.y,h.r*1.28,.93)
 if(st.focus){const f=by[st.focus];plate(f.x,f.y,f.r*1.7,.95)
  g.lineWidth=1.5;f.rel.forEach(r=>{const e=by[r[0]];cables(f,e,e.r)})}
 const title=labels.find(l=>!l.year);if(title)plate(title.x,title.y,title.w*.92,.96)
 for(const h of hubs)if(h.id&&!h.q){g.strokeStyle='rgba(0,163,154,.5)';g.lineWidth=1;g.beginPath();for(const e of topicBy[h.id].primary){g.moveTo(h.x,h.y);g.lineTo(e.x,e.y)}g.stroke();g.fillStyle='#002221';g.beginPath();g.arc(h.x,h.y,38*h.s,0,TAU);g.fill()}
 if(hover&&!st.focus&&st.view==='topics'&&!st.topic)for(const tp of hover.t.slice(1)){const h=hubs.find(x=>x.id===tp);if(h)cables(hover,h,40*h.s)}
 const order=[...eps,...revs].filter(e=>e.a>.02).sort((a,b)=>a.a-b.a||a.r-b.r)
 for(const e of order){
  const on=e===hover,k=e.r*(on?1.25:1),s=k/60*112;g.globalAlpha=e.a
  if(e.id===st.focus)big(e,k,t)
  else if(e.a>.6){g.save();g.translate(e.x,e.y);g.drawImage(on?e.hot:e.cool,-s*.96,-s*.96,s*1.92,s*1.92);g.restore()
   if(k>7.5){g.font=`${k*.82}px Anton, Impact, sans-serif`;g.fillStyle='#fafaf8';g.textAlign='center';g.textBaseline='middle';g.fillText(initials(e),e.x,e.y+k*.06)}
  }else{g.fillStyle='#00a39a';g.beginPath();g.arc(e.x,e.y,Math.max(2,k*.55),0,TAU);g.fill()}
  g.globalAlpha=1}
 for(const h of hubs){if(!h.id)continue
  if(h.q){const s=Math.max(13,17*h.s);textBlock(h.label,h.x,h.y,s,140*h.s)}
  else{const s=Math.max(12,(h.label.length>7?15:19)*h.s);g.font=`${s}px Anton, Impact, sans-serif`;const w=g.measureText(h.label.toUpperCase()).width;textBlock(h.label,h.x,h.y,s,w>80*h.s?60*h.s:200)}}
 for(const l of labels){if(l.year){g.font=`${l.s}px Anton`;const w=g.measureText(l.t).width;g.fillStyle='#fafaf8';g.fillRect(l.x-w/2-6,l.y-l.s*.7,w+12,l.s*1.4);textBlock(l.t,l.x,l.y+1,l.s,l.w,'#002221')}else textBlock(l.t,l.x,l.y,l.s,l.w)}
 if(hover)name(hover)
 for(const e of eps)if(e.lab&&e!==hover&&e.a>.8)name(e)
}
function cables(a,b,br){const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;g.strokeStyle='rgba(250,250,248,.75)';g.lineWidth=1;g.beginPath();for(let i=-3;i<=3;i++){const o=i/3*(a.r||br)*.8,p=i/3*br*.25;g.moveTo(a.x+nx*o,a.y+ny*o);g.lineTo(b.x+nx*p,b.y+ny*p)}g.stroke()}


let lastT=0,clock=0,until=0,seen=true
const wake=(ms=2500)=>{until=performance.now()+ms}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-lastT)/1000||.016);lastT=now
 if(!seen||document.hidden||paused&&now>until)return
 if(!paused){clock+=dt;rush*=Math.pow(.25,dt);phase+=dt*(.55+rush*5)}
 layout(clock);const k=still?1:1-Math.pow(.02,dt)
 for(const e of[...eps,...revs]){e.x+=(e.tx-e.x)*k;e.y+=(e.ty-e.y)*k;e.r+=(e.tr-e.r)*k;e.a+=(e.ta-e.a)*k}
 eye.x+=(eye.tx-eye.x)*k;eye.y+=(eye.ty-eye.y)*k;eye.f+=(eye.tf-eye.f)*k
 drawGL();draw(clock)
}
function resize(){const b=stage.getBoundingClientRect();W=b.width;H=b.height;headH=stage.offsetTop+app.offsetTop;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;const s=Math.min(1.25,dpr);glc.width=W*s;glc.height=H*s;wake()}

/* side panel */
const link=(e,sub)=>`<li><a href="#guest-${e.id}">${ringSVG(e)}<span><b>${esc(e.n)}</b><small>${esc(sub)}</small></span></a></li>`
const answersOf=e=>questions.flatMap(q=>q.a.filter(a=>a[0]===e.id).map(a=>({q,ts:a[1],x:a[2]})))
const stamp=t=>t.replace(/^00:0?/,'')
function panel(){
 const p=$('#panel');let h=''
 const v=st.focus&&revBy[st.focus],vPlay=(main)=>`<button type="button" class="btn${main?'':' alt'}" data-audio="${esc(v.audio)}" data-title="${esc(v.title)}">Play the Revisit</button>`
 if(st.focus&&st.rev&&v){const e=by[st.focus]
  h=`<button class="x" type="button" data-close>Back to map</button><p class="num">Revisit, ${when(v.d)}</p><h2 tabindex="-1">${esc(e.n)}</h2><p>A shorter cut of ${/^\d/.test(e.id)?num(e):'this conversation'}, from ${when(e.d)}, with a new introduction from Zach.</p>${v.blurb?`<p>${esc(v.blurb)}</p>`:''}
  <div class="btns">${vPlay(true)}<a class="btn alt" href="#guest-${e.id}">The original conversation</a></div>
  <h3>Closest conversations</h3><ul class="list">${e.rel.map(r=>link(by[r[0]],r[1]+(r[2]?'. '+r[2]:''))).join('')}</ul>`
 }else if(st.focus){const e=by[st.focus],an=answersOf(e)
  h=`<button class="x" type="button" data-close>Back to map</button><p class="num">${num(e)}, ${when(e.d)}</p><h2 tabindex="-1">${esc(e.n)}</h2><p><b>${esc(e.o)}</b></p><p>${esc(e.s)}</p>
  <div class="btns">${e.u?`<button type="button" class="btn" data-audio="${esc(e.u)}" data-title="${esc(e.n)}">Play</button>`:''}<a class="btn alt" href="${url('episodes/'+e.g+'/')}">Read and listen</a>${v?vPlay():''}</div>
  ${an.length?`<h3>What they said</h3>${an.map(a=>`<p><a href="#question-${a.q.id}">${esc(a.q.q)}</a><br>${esc(a.x)} <span class="num">at ${stamp(a.ts)}</span></p>`).join('')}`:''}
  <h3>Closest conversations</h3><ul class="list">${e.rel.map(r=>link(by[r[0]],r[1]+(r[2]?'. '+r[2]:''))).join('')}</ul>
  <h3>Topics</h3><div class="chips">${e.t.map(t=>`<a href="#topic-${t}">${esc(topicBy[t].name)}</a>`).join('')}</div>`
 }else if(st.view==='topics'&&st.topic){const t=topicBy[st.topic]
  h=`<button class="x" type="button" data-close>All topics</button><p class="num">${t.all.length} conversations</p><h2 tabindex="-1">${esc(t.name)}</h2><div class="btns"><a class="btn" href="${url('topics/'+t.g+'/')}">Read the topic page</a></div><ul class="list">${t.all.map(e=>link(e,e.o+', '+e.d.slice(0,4))).join('')}</ul>`
 }else if(st.view==='questions'&&st.q){const q=qBy[st.q]
  h=`<button class="x" type="button" data-close>All questions</button><p class="num">${q.a.length} answers, in short</p><h2 tabindex="-1">${esc(q.q)}</h2><div class="btns"><a class="btn" href="${url('questions/'+q.g+'/')}">Read every answer</a></div><ul class="list">${q.a.map(a=>link(by[a[0]],a[2])).join('')}</ul>`}
 const was=p.classList.contains('open')
 p.innerHTML=h;p.classList.toggle('open',!!h);p.scrollTop=0;app.classList.toggle('reading',!!h)
 if(h){if(mobile())scrollTo({top:0});p.querySelector('h2').focus({preventScroll:true})}else if(was)cv.focus?.({preventScroll:true})
}

/* the address bar holds the state, so Back works and any view can be shared */
function route(first){
 const m=location.hash.slice(1).match(/^(topics|questions|time|guest|revisit|topic|question)(?:-(.+))?$/);if(!m&&location.hash.length>1)return
 const[,k='topics',v]=m||[],n={...st}
 n.rev=k==='revisit'||null
 if((k==='guest'||k==='revisit')&&by[v])n.focus=v
 else if(k==='topic'&&topicBy[v]){n.view='topics';n.topic=v;n.focus=null}
 else if(k==='question'&&qBy[v]){n.view='questions';n.q=v;n.focus=null}
 else{n.view=['time','questions'].includes(k)?k:'topics';n.topic=n.q=n.focus=null}
 if(n.focus!==st.focus||n.topic!==st.topic||n.q!==st.q)rush=1
 st=n;hover=null;zoom=1;panX=panY=0;$('#hits').hidden=true;wake(4000)
 document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.view))
 if(first!==true||m)panel()
}
// Moves the map without jumping the page to an element that shares the name.
const go=h=>{if(location.hash!=='#'+h){history.pushState(null,'','#'+h);route()}}
function up(){if(st.focus){st.view==='topics'&&st.topic?go('topic-'+st.topic):st.q&&st.view==='questions'?go('question-'+st.q):go(st.view)}else if(st.topic||st.q)go(st.view)}

/* pointer, wheel, keys */
const at=ev=>{const b=cv.getBoundingClientRect();return[ev.clientX-b.left,ev.clientY-b.top]}
const world=ev=>{const[x,y]=at(ev);return[(x-panX-W/2)/zoom+W/2,(y-panY-H/2)/zoom+H/2]}
function pick(ev,touch){const[x,y]=world(ev);let best=null,bd=1e9;for(const e of st.view==='time'&&!st.focus?timeline():eps){const d=Math.hypot(e.x-x,e.y-y),lim=Math.max(e.r*1.6,touch?(st.view==='time'?18:e.a<.6?0:22):10);if(d<lim&&d<bd){bd=d;best=e}}return best}
const pickHub=ev=>{const[x,y]=world(ev);return hubs.find(h=>h.id&&Math.hypot(h.x-x,h.y-y)<h.r*1.05)}
let ptr=new Map(),moved=0,pinch=0
cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0})
cv.addEventListener('pointermove',e=>{wake()
 if(!ptr.size){hover=pick(e);cv.style.cursor=hover||pickHub(e)?'pointer':'grab';return}
 const o=ptr.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy)
 if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom=Math.max(.7,Math.min(5,zoom*d/pinch));pinch=d}
 else if(moved>6&&(full||e.pointerType!=='touch')){panX+=dx;panY+=dy}})
cv.addEventListener('pointerleave',()=>{if(!ptr.size&&hover){hover=null;wake()}})
const end=e=>{const one=ptr.size===1;ptr.delete(e.pointerId);pinch=0;if(!one||moved>6||e.type!=='pointerup')return
 const small=mobile()&&hubs.some(h=>h.id)&&zoom<1.6&&!st.focus,h=pickHub(e),n=small&&h?null:pick(e,e.pointerType==='touch')
 if(n?.rev)go('revisit-'+n.base.id);else if(n)n.id===st.focus?location.assign(url('episodes/'+n.g+'/')):go('guest-'+n.id);else if(h)go((h.q?'question-':'topic-')+h.id)}
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end)
// On the home page the wheel scrolls the page; on the full map it zooms.
cv.addEventListener('wheel',e=>{if(!full&&!e.ctrlKey)return;e.preventDefault();wake();const[x,y]=at(e),z=Math.max(.7,Math.min(5,zoom*Math.exp(-e.deltaY*.0015))),r=z/zoom;panX=(x-W/2)*(1-r)+panX*r;panY=(y-H/2)*(1-r)+panY*r;zoom=z},{passive:false})
app.addEventListener('click',e=>{if(e.target.closest('[data-close]'))up();const b=e.target.closest('.modes button');if(b)go(b.dataset.v)
 const a=e.target.closest('a[href^="#"]');if(a&&!e.ctrlKey&&!e.metaKey){e.preventDefault();go(a.getAttribute('href').slice(1))}})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#hits').hidden)$('#hits').hidden=true;else up()}})
$('#any').onclick=()=>go('guest-'+eps[Math.floor(Math.random()*eps.length)].id)
$('#depth').oninput=e=>{depth=e.target.value/100;wake()}
const pb=$('#pause'),label=()=>{pb.textContent=paused?'Play motion':'Pause motion'};label();pb.onclick=()=>{paused=!paused;label();wake()}

/* search covers names, roles, summaries and, once loaded, every chapter */
let S=null;const q=$('#q');q.onfocus=()=>{S??=fetch(root+'search.json').then(r=>r.json()).then(j=>{S=j;q.oninput()}).catch(()=>{S=null})&&{}}
q.oninput=()=>{const t=q.value.trim().toLowerCase(),box=$('#hits');if(t.length<2){box.hidden=true;return}
 const ch=x=>S?.[x.id]?.find(c=>c[1].toLowerCase().includes(t))
 const score=x=>x.n.toLowerCase().includes(t)?3:x.o.toLowerCase().includes(t)?2:x.s.toLowerCase().includes(t)||ch(x)?1:0
 const r=eps.map(x=>[score(x),x]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).slice(0,12)
 box.innerHTML=r.length?r.map(([s,x])=>{const c=s===1&&ch(x);return `<a href="#guest-${x.id}">${esc(x.n)}<small>${esc(c?c[0]+' '+c[1].slice(0,90):x.o)}</small></a>`}).join(''):`<a class="out" href="${url('episodes/')}">No match. See the full guest list</a>`;box.hidden=false}
q.onkeydown=e=>{if(e.key==='Enter'){const a=$('#hits a');if(a&&!$('#hits').hidden){a.click();q.blur()}}}
document.addEventListener('click',e=>{if(!e.target.closest('.find'))$('#hits').hidden=true})
addEventListener('hashchange',route);addEventListener('popstate',route)

// Revisits join the timeline by themselves: the publishing workflow adds each new one to episodes.json from the podcast feed.
async function loadRevisits(){try{
 const{revisits={}}=await(await fetch(root+'episodes.json',{cache:'no-cache'})).json()
 for(const[id,x]of Object.entries(revisits)){const b=by[id];if(!b)continue
  const v={...b,id:'revisit-'+id,rev:1,base:b,d:new Date(x.date).toLocaleDateString('en-CA',{timeZone:'America/New_York'}),x:b.x,y:b.y,r:2,a:0,cool:sprite(b,'#fafaf8','#00a39a'),hot:sprite(b,'#002221','#00a39a')}
  revs.push(v);revBy[id]={...x,d:v.d}}
 if(st.focus&&revBy[st.focus])panel();wake(4000)
}catch(e){console.error(e)}}

async function start(){
 const r=await fetch(root+'map.json');if(!r.ok)throw Error(r.status)
 DB=await r.json();eps=DB.eps;topics=DB.topics;questions=DB.questions
 for(const q of questions)qBy[q.id]=q
 for(const e of eps){by[e.id]=e;e.sv=smoothVoice(e);e.cool=sprite(e,'#00a39a');e.hot=sprite(e,'#fafaf8');e.r=2;e.a=0;e.home=null}
 for(const q of[...questions].sort((a,b)=>a.a.length-b.a.length))for(const a of q.a)by[a[0]].home??=q.id
 for(const t of topics){topicBy[t.id]=t;t.all=eps.filter(e=>e.t.includes(t.id));t.primary=eps.filter(e=>e.t[0]===t.id)}
 resize();for(const e of eps){e.x=W/2;e.y=H/2}eye.x=W/2;eye.y=H/2;initGL()
 try{await Promise.race([Promise.all([document.fonts.load('20px Anton'),document.fonts.load('600 14px Inter')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 new ResizeObserver(resize).observe(stage);new IntersectionObserver(([x])=>{seen=x.isIntersecting}).observe(stage)
 route(true);requestAnimationFrame(frame);loadRevisits()
}
start().catch(e=>{console.error(e);app.classList.add('failed')})
}
