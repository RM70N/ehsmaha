/* ألعاب الجمعات الثلاث الجديدة — محكمة الأشياء، القصة بالعكس، من كتب السيناريو؟ (صفحات مستقلة معزولة عن الموقع، العودة إلى /party) */

'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=a=>a[Math.random()*a.length|0];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('ehs-party-'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('ehs-party-'+k,JSON.stringify(v))}catch(e){}}};
const CFG=Object.assign({sfx:.7,music:.25,motion:!matchMedia('(prefers-reduced-motion:reduce)').matches},store.get('cfg',{}));
/* pick n items not seen recently */
function fresh(key,list,n=1){let seen=store.get('seen-'+key,[]);let pool=list.map((_,i)=>i).filter(i=>!seen.includes(i));if(pool.length<n){seen=[];pool=list.map((_,i)=>i)}const got=shuffle(pool).slice(0,n);store.set('seen-'+key,seen.concat(got));return got}

/* every timer / stage registers here so leaving a screen kills it */
const Life={list:[],add(f){this.list.push(f)},clear(){this.list.splice(0).forEach(f=>f())}};
function view(html,cls){Life.clear();const a=$('#app');a.className=cls||'';a.innerHTML=html;window.scrollTo(0,0);return a}
function on(sel,fn,root=$('#app')){$$(sel,root).forEach(e=>e.onclick=ev=>{Snd.unlock();fn(e,ev)})}
function countdown(el,sec,done){let left=sec,paused=false;const draw=()=>{if(el){el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');el.classList.toggle('low',left<=5)}};draw();
 const t=setInterval(()=>{if(paused)return;if(left>0){left--;draw();if(left<=3&&left>0)Snd.fx('tick');if(!left){Snd.fx('buzz');done&&done()}}},1000);
 Life.add(()=>clearInterval(t));return{pause(v){paused=v},add(s){left+=s;draw()},stop(){clearInterval(t)}}}

const Snd={ac:null,mt:null,
 unlock(){if(!this.ac){try{this.ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}}if(this.ac.state==='suspended')this.ac.resume()},
 tone(f,d,type='sine',v=.3,when=0,f2,bus='sfx'){const a=this.ac;if(!a||!CFG[bus])return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+when;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v*CFG[bus],t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)},
 noise(d,v=.3,freq=1200,when=0){const a=this.ac;if(!a||!CFG.sfx)return;const b=a.createBuffer(1,a.sampleRate*d,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;g.gain.value=v*CFG.sfx;s.connect(f).connect(g).connect(a.destination);s.start(a.currentTime+when)},
 fx(n){const T=this.tone.bind(this),N=this.noise.bind(this);({
  gavel(){[0,.22].forEach(w=>{T(140,.18,'square',.35,w,60);N(.08,.5,900,w)})},
  stamp(){T(90,.25,'sine',.6,0,45);N(.12,.6,500)},
  objection(){[220,277,330].forEach(f=>T(f,.5,'sawtooth',.18));N(.3,.4,2000);T(880,.35,'square',.15,.12,440)},
  rewind(){T(1200,.6,'sawtooth',.12,0,180);for(let i=0;i<8;i++)N(.03,.25,3000,i*.07)},
  clap(){N(.06,.8,2500);N(.05,.5,900,.02)},
  pop(){T(420,.1,'sine',.3,0,820)},
  whoosh(){N(.35,.25,700)},
  boing(){T(180,.35,'triangle',.4,0,520)},
  tada(){[523,659,784,1047].forEach((f,i)=>T(f,.45,'triangle',.22,i*.09))},
  sad(){[392,370,349,294].forEach((f,i)=>T(f,.3,'sawtooth',.1,i*.22))},
  tick(){T(1000,.04,'square',.12)},
  buzz(){T(150,.4,'sawtooth',.25)},
  ding(){T(1320,.6,'sine',.2);T(1760,.5,'sine',.1,.05)},
  step(){N(.04,.12,300)},
  shutter(){N(.03,.6,4000);N(.05,.4,1500,.07)},
  drum(){for(let i=0;i<12;i++)N(.05,.15+i*.03,200,i*.07)}
 })[n]?.()},
 music(mood){this.stopMusic();const M={court:[[147,175,220,175],520],time:[[220,262,330,294,262,247],330],studio:[[262,330,392,330,294,370,440,370],280],epic:[[110,110,131,98],600],party:[[392,440,523,440,494,587],200]}[mood];if(!M)return;let i=0;this.mt=setInterval(()=>{if(document.hidden)return;const f=M[0][i++%M[0].length];this.tone(f,M[1]/1000*1.6,'triangle',.12,0,0,'music');if(i%4===1)this.tone(f/2,M[1]/1000*2.5,'sine',.18,0,0,'music')},M[1])},
 stopMusic(){clearInterval(this.mt)}
};

/* shared setup widgets (each game lays them out in its own way) */
const Setup={
 names(box,key,min,max,label){let list=store.get('names-'+key,null)||Array(min).fill('');
  const draw=()=>{box.innerHTML=list.map((n,i)=>`<span class="nm"><input value="${esc(n)}" maxlength="16" placeholder="${label} ${i+1}" aria-label="${label} ${i+1}">${list.length>min?`<button data-x="${i}" aria-label="حذف">×</button>`:''}</span>`).join('')+(list.length<max?'<button class="add">+ إضافة</button>':'');
   $$('input',box).forEach((e,i)=>e.oninput=()=>{list[i]=e.value;store.set('names-'+key,list)});
   $$('[data-x]',box).forEach(e=>e.onclick=()=>{list.splice(+e.dataset.x,1);store.set('names-'+key,list);draw()});
   const a=$('.add',box);if(a)a.onclick=()=>{list.push('');store.set('names-'+key,list);draw();$$('input',box).pop().focus()}};
  draw();return()=>list.map((n,i)=>n.trim()||`${label} ${i+1}`)},
 seg(label,id,opts,val){return`<fieldset class="seg" id="${id}" data-v="${val}"><legend>${label}</legend>${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v==val}">${t}</button>`).join('')}</fieldset>`},
 wire(root){$$('.seg',root).forEach(s=>$$('button',s).forEach(b=>b.onclick=()=>{s.dataset.v=b.dataset.v;$$('button',s).forEach(x=>x.setAttribute('aria-pressed',x===b));Snd.unlock();Snd.fx('tick');s.dispatchEvent(new Event('pick'))}))},
 av(){return`<div class="av"><label>المؤثرات<input type="range" min="0" max="1" step=".05" value="${CFG.sfx}" data-c="sfx"></label><label>الموسيقى<input type="range" min="0" max="1" step=".05" value="${CFG.music}" data-c="music"></label><label class="chk"><input type="checkbox" data-c="motion" ${CFG.motion?'checked':''}> حركة كاملة</label></div>`},
 wireAv(root){$$('[data-c]',root).forEach(e=>e.oninput=()=>{CFG[e.dataset.c]=e.type==='checkbox'?e.checked:+e.value;store.set('cfg',CFG);document.body.classList.toggle('calm',!CFG.motion)})}
};
const appBar=(title)=>`<header class="bar"><a href="/party" class="home">ألعاب الجمعات</a><b>${title}</b><button class="mute" aria-label="كتم الصوت">${CFG.sfx||CFG.music?'الصوت يعمل':'صامت'}</button></header>`;
function wireTop(){on('.mute',b=>{const off=!!(CFG.sfx||CFG.music);CFG.sfx=off?0:.7;CFG.music=off?0:.25;store.set('cfg',CFG);b.textContent=off?'صامت':'الصوت يعمل'})}
/* one device: hide a choice from the others */
function pass(name,what,next){view(`<div class="pass"><p>مرّر الجهاز إلى</p><h2>${esc(name)}</h2><p>${what}</p><button class="btn main">أنا ${esc(name)}، اعرض</button></div>`,'passing');on('.btn',next)}
/* sequential ballot on one device: options [{t,owner}] */
function ballot(voters,title,options,done,cls){const tally=options.map(()=>0);let i=0;const step=()=>{if(i>=voters.length)return done(tally);const v=voters[i];
 const ok=options.map((o,k)=>[o,k]).filter(([o])=>![].concat(o.owner??[]).includes(v));if(!ok.length){i++;return step()}
 view(`<div class="ballot"><p>صوت ${esc(v)}</p><h2>${title}</h2>${ok.map(([o,k])=>`<button class="opt" data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`,cls);
 on('.opt',e=>{tally[+e.dataset.k]++;Snd.fx('pop');i++;step()})};step()}

/* ---------- characters: name|species|skin|top|bottom|hair colour|head item|extra|intro ---------- */
const CHARS=`مدير الشركة الرسمي|h|#e8b48c|#2c3154|#1d2039|#3a2a20|short|tie,glasses|bow
موظف الاستقبال المرتبك|h|#f0c29a|#3f8f8c|#2b3140|#6b3f22|curl|tie|look
الطالب المتأخر|h|#c98d65|#ff9568|#35508c|#1c1512|spiky|bag|run
السائح صاحب الخريطة|h|#f3caa8|#e3b66d|#7a6a4a|#c28a3a|cap|map|puzzled
الطباخ المتحمس|h|#d9a077|#f4efe6|#41414f|#241a14|chef|apron,mustache|celebrate
العالم غريب الأطوار|h|#f1c9a5|#eef2f4|#4d5a6a|#d8d8de|wild|glasses|think
المصور الذي يلتقط كل شيء|h|#b97a52|#6854d9|#2a2a35|#181210|cap|camera|wave
روبوت التوصيل|r|#9fb4c7|#ff9568|#5f7185|#65c8c6|none|box|react
المحقق الجاد|h|#e5ae86|#7b6248|#3b3128|#2b211a|fedora|mustache,glasses|think
صاحب الحقيبة الصغيرة|h|#a86b45|#3a3550|#25222f|#140f0d|short|tie,case|bow
البطريق الموظف|p|#23283a|#f4f1ea|#f2a13b|#23283a|none|tie,case|wave
القط المثقف|c|#e59b52|#6854d9|#4b3f86|#b86e2c|none|glasses|look
دب المكتب|b|#9a6a45|#d9e3ee|#4a4f63|#6e4a2f|none|tie|talk
بائع الورود|h|#d69c74|#5c9b6a|#3a3f33|#30231a|curl|flowers,apron|give
سائق الحافلة المتحمس|h|#8e5a3b|#3d6ab5|#232a3f|#0f0b09|driver|mustache|wave
الجدة القوية|h|#f0c7a6|#a4527f|#5e3b58|#e8e4ea|bun|glasses|celebrate
الحارس النعسان|h|#c68a60|#31405c|#1f2738|#20160f|police||puzzled
مهندسة البرمجيات|h|#e9b790|#444a63|#2b2e3d|#2a1a14|long|glasses,laptop|think
رائد الفضاء التائه|h|#dca27a|#e8ecf2|#c9d0da|#3a2c22|astro||look
المذيعة المتحمسة|h|#b57a55|#d8507a|#392b46|#1b120e|long|mic|talk
المزارع الحكيم|h|#c0855c|#7a9a4c|#5a4632|#d9d2c5|straw|mustache|think
الفنان الحالم|h|#f2cbaa|#e26b5d|#394a6d|#8c4a2a|beret|brush|wave
لاعب الرياضة الواثق|h|#9c6544|#d9483b|#222733|#100c0a|band||run
الطبيبة المستعجلة|h|#ecbc96|#f2f6f8|#4c8fa0|#4a2d1c|bun|steth|run
أمين المكتبة الهامس|h|#f0c5a0|#7d5a8c|#3e3550|#7b7b86|short|glasses,book|look
البنّاء المبتسم|h|#b87c54|#f0a63a|#48526b|#1f1610|helmet|mustache|celebrate
المدربة الصارمة|h|#d29a72|#2f9e8f|#24313c|#2e1c12|tail|whistle|talk
الشاب صاحب السماعات|h|#e6b08a|#8a6ae0|#2c2c3a|#1a1210|phones||react
الأمير المبالغ|h|#efc29c|#8b2f6b|#2d2350|#5a3318|crown||bow
ساعي البريد|h|#c78e66|#3b77a8|#2d3550|#20160f|cap|bag,mustache|give
الساحر الهاوي|h|#eabb96|#2e2560|#1c1740|#d9d9e2|wizard||surprise
العامل في المقهى|h|#a9714b|#40352f|#26201d|#120d0a|spiky|apron,cup|give
المعلمة الصبورة|h|#edbd98|#c9713e|#4a3a52|#3b2316|scarf|book,glasses|talk
رجل الأمن السيبراني|h|#8a5638|#20242f|#14161f|#0c0a09|hood|laptop|look
الطفل العبقري|k|#f1c6a2|#65c8c6|#4560a0|#5b351d|spiky|glasses|celebrate
القط المشاغب|c|#6d6f80|#d9483b|#3a3b48|#4c4e5c|none||react
الدب الطباخ|b|#c9955e|#f4efe6|#a34a3a|#96693f|chef|apron|celebrate
الروبوت الخبير|r|#c7b9e8|#6854d9|#453a80|#e3b66d|none|glasses|think
البطريق السائح|p|#2b2f45|#ff9568|#f2a13b|#2b2f45|straw|camera|look
منظّم الحفلات|h|#d8a37b|#e3b66d|#4a2e5c|#2a190f|tail|mic,tie|celebrate`.split('\n').map(l=>{const[name,sp,skin,top,bot,hair,hat,ex,intro]=l.split('|');return{name,sp,skin,top,bot,hair,hat,ex:ex?ex.split(','):[],intro}});

const R=(x,y,w,h,f,r=0,a='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${a}/>`;
const C=(x,y,r,f,a='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
const E=(x,y,rx,ry,f,a='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${a}/>`;
const P=(d,f='none',s='',w=4,a='')=>`<path d="${d}" fill="${f}" ${s?`stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`:''} ${a}/>`;

/* head items, head centre is 0,0 r=34 */
const HATS={
 none:()=>'',short:h=>P('M-34 -6 Q-36 -42 2 -40 Q36 -40 34 -6 Q20 -26 -6 -24 Q-24 -22 -34 -6Z',h),
 curl:h=>[-26,-12,4,20,30].map((x,i)=>C(x,-28+(i%2)*-6,13,h)).join(''),
 spiky:h=>P('M-34 -8 L-30 -40 L-16 -28 L-6 -50 L4 -30 L20 -46 L20 -28 L36 -32 L34 -6 Q0 -34 -34 -8Z',h),
 wild:h=>[[-34,-10],[-30,-30],[-10,-40],[14,-40],[32,-28],[36,-8]].map(([x,y])=>C(x,y,14,h)).join(''),
 long:h=>P('M-36 30 Q-48 -42 0 -42 Q48 -42 36 30 L26 26 Q34 -22 0 -24 Q-34 -22 -26 26Z',h),
 bun:h=>C(0,-42,14,h)+HATS.short(h),tail:h=>P('M28 -26 Q60 -20 46 22 Q42 -2 26 -10Z',h)+HATS.short(h),
 scarf:()=>P('M-38 24 Q-46 -44 0 -44 Q46 -44 38 24 L22 34 Q34 -20 0 -22 Q-34 -20 -22 34Z','#4f9d8f'),
 hood:()=>P('M-40 30 Q-48 -46 0 -48 Q48 -46 40 30 Q30 -24 0 -26 Q-30 -24 -40 30Z','#2b3040'),
 cap:()=>P('M-34 -16 Q-32 -46 0 -46 Q32 -46 34 -16Z','#d9483b')+R(8,-20,38,7,'#b7352a',3),
 driver:()=>P('M-34 -18 Q-32 -44 0 -44 Q32 -44 34 -18Z','#1f3f78')+R(-34,-22,68,8,'#15294f',3)+C(0,-32,5,'#e3b66d'),
 police:()=>P('M-36 -22 Q0 -62 36 -22Z','#22304d')+R(-36,-24,72,8,'#111a2e',3)+C(0,-34,6,'#e3b66d'),
 chef:()=>C(-18,-52,17,'#fff')+C(0,-60,19,'#fff')+C(18,-52,17,'#fff')+R(-24,-46,48,22,'#fff',3),
 helmet:()=>P('M-36 -14 Q-34 -50 0 -50 Q34 -50 36 -14Z','#f3c33c')+R(-42,-18,84,8,'#d9a921',4),
 fedora:()=>R(-24,-52,48,30,'#5c4632',8)+E(0,-22,46,8,'#4a3728'),
 straw:()=>E(0,-24,50,10,'#d9b45c')+P('M-24 -26 Q-20 -52 0 -52 Q20 -52 24 -26Z','#e8c66d'),
 beret:()=>E(-4,-32,34,13,'#8b2f4f')+C(-4,-45,4,'#8b2f4f'),
 band:h=>HATS.short(h)+R(-34,-22,68,7,'#f4efe6',3),
 phones:h=>HATS.short(h)+P('M-37 0 Q-40 -46 0 -46 Q40 -46 37 0','none','#e3b66d',6)+R(-44,-6,12,24,'#e3b66d',5)+R(32,-6,12,24,'#e3b66d',5),
 crown:h=>HATS.short(h)+P('M-22 -34 L-24 -60 L-10 -48 L0 -66 L10 -48 L24 -60 L22 -34Z','#e3b66d'),
 wizard:()=>P('M-34 -24 L4 -92 L34 -24Z','#3b2f7a')+E(0,-24,46,8,'#2e2560')+C(2,-56,5,'#e3b66d'),
 astro:()=>C(0,-2,46,'#bfe6ff','opacity=".25" stroke="#e8ecf2" stroke-width="6"')
};
const HELD={case:R(-18,4,36,26,'#6b4a2f',4)+P('M-8 4 v-7 h16 v7','none','#6b4a2f',4),map:P('M-30 -14 L-10 -20 L10 -12 L30 -18 L30 20 L10 26 L-10 18 L-30 24Z','#f1e3bd','#b99b5c',3),camera:R(-18,-10,36,24,'#22232e',5)+C(0,2,9,'#7fd8ff','stroke="#111" stroke-width="3"'),
 box:R(-22,-18,44,36,'#c9955e',3)+R(-4,-18,8,36,'#e8c58e'),flowers:[[-10,-16,'#ff6b8a'],[6,-22,'#ffd166'],[14,-8,'#ff9568']].map(([x,y,c])=>P(`M0 10 L${x} ${y}`,'none','#3f7d4c',3)+C(x,y,7,c)).join(''),
 laptop:R(-24,-12,48,28,'#3b4155',3)+R(-19,-8,38,20,'#65c8c6',2),mic:R(-4,-4,8,26,'#333',3)+C(0,-10,10,'#aab'),brush:R(-3,-20,6,36,'#8a5a32',2)+P('M-6 -20 Q0 -38 6 -20Z','#6854d9'),
 book:R(-18,-14,36,28,'#8b3f5f',3)+R(-12,-8,24,3,'#f4efe6'),cup:P('M-10 -12 h20 l-3 24 h-14Z','#f4efe6')+R(-11,-15,22,5,'#a05a35',2),
 bag:R(-16,0,32,30,'#b5533c',9)};

function charSVG(c){const eyeY=-6;const dark='#1b1420';
 const ears=c.sp==='c'?P('M-32 -16 L-30 -50 L-8 -32Z',c.skin)+P('M32 -16 L30 -50 L8 -32Z',c.skin):c.sp==='b'?C(-27,-27,14,c.skin)+C(27,-27,14,c.skin)+C(-27,-27,6,c.hair)+C(27,-27,6,c.hair):c.sp==='r'?R(-3,-52,6,20,c.bot)+C(0,-54,7,c.hair):'';
 const headShape=c.sp==='r'?R(-36,-34,72,66,c.skin,14):C(0,0,34,c.skin);
 const face=c.sp==='p'?E(0,6,25,25,'#f4f1ea')+P('M-11 8 L0 24 L11 8Z','#f2a13b'):c.sp==='c'?P('M-4 8 L4 8 L0 13Z','#7a3b3b')+P('M-12 12 L-42 8 M-12 17 L-40 22 M12 12 L42 8 M12 17 L40 22','none',c.hair,2):c.sp==='b'?E(0,13,18,14,'#e7c49b')+E(0,8,7,5,dark):c.sp==='r'?R(-29,-19,58,30,'#171b2b',9):'';
 const eye=c.sp==='r'?'#7ff0ee':dark;
 const hand=c.sp==='p'?c.skin:c.sp==='r'?'#5f7185':c.skin;
 const limb=(cls,x)=>`<g class="${cls}" data-x="${x}">${R(-9,-2,18,44,c.sp==='p'?c.skin:c.top,9)}${C(0,46,10,hand)}<g class="hold" transform="translate(0 52)"></g></g>`;
 const leg=(cls,x)=>`<g class="${cls}" data-x="${x}">${R(-10,0,20,64,c.bot,8)}${E(5,66,17,9,c.sp==='p'?'#f2a13b':'#17121f')}</g>`;
 const x=c.ex;
 return`<ellipse class="shadow" cx="0" cy="2" rx="48" ry="9" fill="#000" opacity=".3"/><g class="rig">${leg('ll',-16)}${leg('lr',16)}<g class="upper">${limb('al',-34)}
 ${x.includes('bag')?R(-44,-138,26,50,'#b5533c',10):''}${c.sp==='r'?R(-35,-148,70,82,c.top,12)+C(0,-108,11,c.hair):R(-33,-148,66,84,c.sp==='p'?c.skin:c.top,24)}
 ${c.sp==='p'?E(0,-101,22,40,'#f4f1ea'):''}${x.includes('tie')?P('M-13 -146 L0 -130 L13 -146Z','#f4efe6')+P('M-5 -134 L5 -134 L8 -98 L0 -86 L-8 -98Z','#c0394b'):''}
 ${x.includes('apron')?R(-22,-120,44,62,'#f4efe6',6,'opacity=".92"')+P('M-22 -116 L-8 -146 M22 -116 L8 -146','none','#d9d2c5',4):''}
 ${x.includes('steth')?P('M-16 -146 Q-18 -104 2 -104 Q18 -108 16 -146','none','#333a4d',4)+C(2,-102,7,'#8892a8'):''}
 ${x.includes('whistle')?P('M-14 -146 L0 -116 L14 -146','none','#e3b66d',3)+C(0,-114,6,'#e3b66d'):''}
 <g class="head">${ears}${headShape}${face}<g class="eyes">${E(-12,eyeY,5.5,7,eye,'class="e"')}${E(12,eyeY,5.5,7,eye,'class="e"')}</g>
 <path class="brows" fill="none" stroke="${c.sp==='r'?'#7ff0ee':dark}" stroke-width="3.5" stroke-linecap="round"/>${c.sp==='p'?'':`<path class="mouth" stroke="${c.sp==='r'?'#7ff0ee':'#5a2230'}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`}
 ${x.includes('mustache')?P('M-16 12 Q-6 6 0 12 Q6 6 16 12','none',c.hair==='#d9d2c5'?'#d9d2c5':'#2a1c14',5):''}${x.includes('glasses')?C(-13,-6,11,'none','stroke="#e3b66d" stroke-width="3"')+C(13,-6,11,'none','stroke="#e3b66d" stroke-width="3"')+P('M-2 -7 h4','none','#e3b66d',3):''}
 ${(HATS[c.hat]||HATS.none)(c.hair)}</g>${limb('ar',34)}</g></g>`}

const FACES={neutral:['M-9 16 Q0 20 9 16','M-19 -19 h13 M6 -19 h13',1],happy:['M-13 13 Q0 30 13 13','M-19 -20 q7 -5 13 0 M6 -20 q7 -5 13 0',1],shock:['M-7 18 a7 10 0 1 0 14 0 a7 10 0 1 0 -14 0','M-19 -27 q7 -5 13 0 M6 -27 q7 -5 13 0',1.35],
 sad:['M-11 22 Q0 10 11 22','M-19 -16 l13 -6 M19 -16 l-13 -6',.9],angry:['M-10 19 h20','M-19 -23 l13 7 M19 -23 l-13 7',.9],confused:['M-10 19 q5 -6 10 0 t10 0','M-19 -18 h13 M6 -25 l13 -3',1],smug:['M-10 17 Q4 24 14 11','M-19 -18 h13 M6 -23 q7 -4 13 0',.65]};

/* pose(action,t): arm angles, leg angles, body offset, head tilt, eye shift */
function pose(a,t){const s=Math.sin,p={al:8,ar:-8,ll:0,lr:0,y:s(t*2.2)*1.5,r:0,h:0,ex:0};
 if(a==='walk'){const w=s(t*9);Object.assign(p,{ll:w*28,lr:-w*28,al:-w*25,ar:w*25,y:-Math.abs(s(t*9))*5})}
 else if(a==='run'){const w=s(t*16);Object.assign(p,{ll:w*52,lr:-w*52,al:-w*70+30,ar:w*70-30,y:-Math.abs(w)*14,r:9})}
 else if(a==='sit')Object.assign(p,{ll:-78,lr:-78,y:34,al:-22,ar:22})
 else if(a==='think')Object.assign(p,{ar:-150+s(t*3)*4,h:11,ex:4})
 else if(a==='puzzled')Object.assign(p,{al:75,ar:-75,h:s(t*3)*13})
 else if(a==='surprise')Object.assign(p,{al:140,ar:-140,y:-Math.max(0,s(Math.min(t*7,3.14)))*26,r:-5})
 else if(a==='wave')Object.assign(p,{ar:-145+s(t*11)*22})
 else if(a==='bow')Object.assign(p,{r:Math.max(0,s(Math.min(t*2.2,3.14)))*20,al:-10,ar:10})
 else if(a==='look'){p.ex=s(t*2.6)*6;p.h=s(t*2.6)*9}
 else if(a==='carry')Object.assign(p,{al:-70,ar:70})
 else if(a==='give')Object.assign(p,{ar:-88,r:5})
 else if(a==='talk')Object.assign(p,{al:25+s(t*7)*18,ar:-35-s(t*5)*28,h:s(t*6)*4})
 else if(a==='react')Object.assign(p,{al:60+s(t*18)*12,ar:-60-s(t*18)*12,h:s(t*14)*8,y:-Math.abs(s(t*9))*6})
 else if(a==='celebrate')Object.assign(p,{al:150+s(t*10)*15,ar:-150-s(t*10)*15,y:-Math.abs(s(t*6))*30})
 else if(a==='sad')Object.assign(p,{h:14,al:2,ar:-2,y:6});
 return p}

/* ---------- object characters for the court (drawn around 0,0 ≈ 140px) ---------- */
const face=(x,y,s=1)=>`<g class="oface" transform="translate(${x} ${y}) scale(${s})"><g class="eyes">${C(-16,0,11,'#fff')}${C(16,0,11,'#fff')}${C(-15,1,5,'#1b1420')}${C(17,1,5,'#1b1420')}</g><path class="mouth" d="M-10 19 Q0 27 10 19" fill="none" stroke="#1b1420" stroke-width="4" stroke-linecap="round"/></g>`;
const OBJ={
 'المنبه':C(-40,-58,18,'#e3b66d')+C(40,-58,18,'#e3b66d')+P('M-36 52 l-14 16 M36 52 l14 16','none','#8b2f4f',9)+C(0,0,62,'#d9483b')+C(0,0,49,'#fff4e0')+face(0,-6),
 'الشاحن':P('M0 40 C0 80 60 40 62 74','none','#e8ecf2',8)+R(-42,-40,84,84,'#eef2f6',16)+R(-24,-66,10,28,'#98a2b3',3)+R(14,-66,10,28,'#98a2b3',3)+face(0,-4),
 'الثلاجة':R(-45,-76,90,148,'#cfe6ee',12)+P('M-45 -20 h90','none','#8fb3c2',5)+R(24,-60,7,28,'#6d8f9e',3)+R(24,-6,7,40,'#6d8f9e',3)+face(-6,-48,.9),
 'الكنبة':R(-74,-36,148,60,'#6854d9',20)+R(-82,-8,34,58,'#5443b8',14)+R(48,-8,34,58,'#5443b8',14)+R(-52,14,104,34,'#7d6ae6',10)+face(0,-10),
 'المكيف':R(-78,-46,156,66,'#f4f6f8',16)+P('M-60 4 h120','none','#9aa8b8',5)+P('M-40 34 q10 14 0 28 M0 34 q10 14 0 28 M40 34 q10 14 0 28','none','#7fd8ff',5)+face(0,-24,.85),
 'القلم':`<g transform="rotate(18)">${R(-20,-64,40,108,'#f3c33c',4)}${P('M-20 44 L0 78 L20 44Z','#e8c59a')}${P('M-6 68 L0 78 L6 68Z','#222')}${R(-20,-80,40,18,'#e26b8a',5)}</g>`+face(0,-22,.75),
 'الطابعة':R(-38,-70,76,44,'#fff',3)+R(-70,-34,140,76,'#4b516b',14)+R(-46,28,92,34,'#fff',3)+C(52,-18,5,'#65c8c6')+face(0,-8),
 'المظلة':P('M0 -10 V58 q0 18 -18 14','none','#8a5a32',8)+P('M-78 -6 Q-70 -78 0 -78 Q70 -78 78 -6 Q58 -24 39 -6 Q20 -24 0 -6 Q-20 -24 -39 -6 Q-58 -24 -78 -6Z','#d9483b')+face(0,-46,.85),
 'الكرسي':R(-38,-76,76,78,'#a0633a',12)+R(-48,0,96,22,'#b9774a',6)+P('M-40 22 v50 M40 22 v50','none','#7c4a29',10)+face(0,-44),
 'المصعد':R(-58,-76,116,148,'#8b93a7',6)+R(-48,-52,47,124,'#c7ccda')+R(1,-52,47,124,'#b9bfd0')+R(-20,-72,40,16,'#1b1420',4)+P('M-6 -60 l6 -8 6 8Z','#65c8c6')+face(0,-8),
 'الجورب':P('M-30 -72 h50 v66 q0 20 22 30 q28 14 10 36 q-16 16 -46 2 q-36 -18 -36 -50Z','#65c8c6')+R(-30,-72,50,16,'#f4efe6')+face(-5,-24,.85),
 'جهاز التحكم':R(-32,-76,64,150,'#2b2f42',20)+C(0,42,8,'#d9483b')+[-14,14].map(x=>C(x,18,7,'#e3b66d')).join('')+face(0,-34,.85),
 'الجوال':R(-40,-74,80,146,'#1f2233',16)+R(-33,-62,66,118,'#65c8c6',6)+face(0,-18,.85),
 'الغسالة':R(-60,-70,120,140,'#eef1f5',12)+C(0,16,42,'#9fc7e8','stroke="#8b93a7" stroke-width="8"')+P('M-30 20 q15 -14 30 0 t30 0','none','#fff',5)+face(0,-48,.65),
 'الميكرويف':R(-78,-46,156,92,'#d5d9e2',10)+R(-66,-34,98,68,'#33384d',6)+C(56,-20,8,'#d9483b')+C(56,6,8,'#6b7280')+face(-17,-8,.9),
 'الباب':R(-44,-78,88,154,'#9c6238',6)+R(-32,-66,64,56,'#b0744a',4)+R(-32,6,64,56,'#b0744a',4)+C(30,0,7,'#e3b66d')+face(0,-42,.85),
 'المرآة':E(0,-12,52,66,'#bfe6ff','stroke="#e3b66d" stroke-width="10"')+P('M-24 -48 l-12 20','none','#fff',6)+R(-8,54,16,20,'#e3b66d')+face(0,-10),
 'الوسادة':P('M-70 -44 Q0 -62 70 -44 Q56 0 70 46 Q0 64 -70 46 Q-56 0 -70 -44Z','#f4efe6','#d6c9ef',5)+face(0,-6),
 'الحذاء':P('M-60 -40 h44 q4 34 46 40 q40 6 38 34 v14 h-128Z','#b5533c')+R(-60,40,128,12,'#f4efe6',5)+face(-22,0,.75),
 'المفتاح':C(0,-38,38,'#e3b66d')+C(0,-58,8,'#7a5a22')+R(-9,-6,18,78,'#e3b66d',4)+R(8,44,22,10,'#e3b66d')+R(8,62,16,10,'#e3b66d')+face(0,-36,.75),
 'النظارة':C(-38,0,34,'#bfe6ff','stroke="#2b2f42" stroke-width="9"')+C(38,0,34,'#bfe6ff','stroke="#2b2f42" stroke-width="9"')+P('M-6 -6 q6 -8 12 0','none','#2b2f42',8)+`<g>${face(0,-2,1)}</g>`,
 'الساعة':R(-22,-78,44,156,'#8b2f4f',12)+C(0,0,46,'#e3b66d')+C(0,0,36,'#fff4e0')+face(0,-8,.8),
 'كوب القهوة':P('M-44 -46 h88 l-10 108 q-34 14 -68 0Z','#f4efe6')+P('M42 -26 q40 4 0 46','none','#f4efe6',10)+E(0,-46,44,9,'#6b3f22')+P('M-14 -62 q-10 -12 0 -22 M14 -62 q-10 -12 0 -22','none','#fff',4)+face(0,-4),
 'الثلج':R(-52,-52,104,104,'#bfeaff',18,'opacity=".9"')+P('M-36 -36 l20 0 M-36 -36 l0 20','none','#fff',6)+face(0,-6),
 'الراوتر':P('M-44 -10 l-10 -62 M44 -10 l10 -62','none','#2b2f42',8)+R(-72,-12,144,50,'#3a4058',12)+[-42,-26,-10].map(x=>C(x,24,4,'#65c8c6')).join('')+face(18,2,.7),
 'التلفزيون':R(-80,-58,160,108,'#1f2233',10)+R(-70,-48,140,88,'#6854d9',4)+P('M-30 66 l12 -16 h36 l12 16','none','#3a4058',8)+face(0,-10),
 'المكنسة':R(-6,-80,12,100,'#8a5a32',4)+P('M-40 14 h80 l18 60 h-116Z','#e8c66d')+R(-40,14,80,14,'#d9483b')+face(0,42,.75),
 'الخلاط':P('M-38 -62 h76 l-12 92 h-52Z','#cdeeff')+R(-44,30,88,44,'#d9483b',8)+R(-40,-74,80,14,'#2b2f42',5)+face(0,-22,.85),
 'الغلاية':P('M-44 66 L-34 -30 Q0 -56 34 -30 L44 66Z','#c7ccda')+P('M36 -16 L70 -36 L40 8','#c7ccda')+P('M-24 -48 q24 -28 48 0','none','#2b2f42',9)+face(0,4),
 'السيارة':P('M-78 26 v-28 q4 -12 22 -14 l20 -30 h62 l28 32 q26 4 28 20 v20Z','#d9483b')+P('M-26 -18 l14 -20 h20 v20Z M18 -38 h12 l18 20 h-30Z','#bfe6ff')+C(-44,30,20,'#1b1420')+C(46,30,20,'#1b1420')+face(0,0,.75),
 'عربة التسوق':P('M-72 -52 h22 l20 80 h70 l24 -62 h-96','none','#c7ccda',9)+C(-20,52,12,'#1b1420')+C(32,52,12,'#1b1420')+face(10,-8,.85),
 'الحقيبة':P('M-22 -44 v-22 h44 v22','none','#2b2f42',9)+R(-62,-46,124,110,'#3f8f8c',18)+R(-62,-6,124,10,'#2f6e6b')+face(0,-24,.85),
 'السماعة':P('M-48 20 Q-56 -70 0 -70 Q56 -70 48 20','none','#2b2f42',14)+R(-70,0,42,62,'#6854d9',18)+R(28,0,42,62,'#6854d9',18)+face(0,-40,.7),
 'المروحة':R(-6,20,12,52,'#8b93a7')+E(0,72,40,9,'#8b93a7')+C(0,-16,58,'#e8ecf2','stroke="#8b93a7" stroke-width="6"')+[0,120,240].map(a=>E(0,-50,15,30,'#9fc7e8',`transform="rotate(${a} 0 -16)"`)).join('')+face(0,-18,.7),
 'المصباح':P('M-30 74 h60 M0 74 V8','none','#8a5a32',9)+P('M-30 -64 h60 l22 74 h-104Z','#f3c33c')+face(0,-34,.75),
 'فرشة الأسنان':R(-14,-30,28,106,'#65c8c6',12)+R(-24,-80,48,50,'#eef1f5',8)+P('M-16 -80 v-10 M-5 -80 v-10 M6 -80 v-10 M17 -80 v-10','none','#fff',6)+face(0,8,.7),
 'المقص':P('M-30 40 L40 -72 M30 40 L-40 -72','none','#c7ccda',13)+C(-38,52,22,'none','stroke="#d9483b" stroke-width="11"')+C(38,52,22,'none','stroke="#d9483b" stroke-width="11"')+face(0,-16,.6),
 'دفتر الملاحظات':R(-52,-72,104,144,'#e3b66d',8)+R(-40,-60,80,120,'#fff8e8',3)+P('M-28 30 h56 M-28 46 h40','none','#b9a783',4)+face(0,-20),
 'الفاتورة':P('M-44 -74 h88 v140 l-15 -10 -14 10 -15 -10 -15 10 -14 -10 -15 10Z','#fff')+P('M-28 22 h56 M-28 38 h56','none','#98a2b3',4)+face(0,-26),
 'الكعكة':R(-62,-4,124,70,'#f2a7b8',12)+P('M-62 8 q16 22 31 0 t31 0 t31 0 t31 0 v-12 h-124Z','#fff4e0')+R(-5,-50,10,44,'#65c8c6')+P('M0 -74 q14 16 0 24 q-14 -8 0 -24','#ff9568')+face(0,30,.75),
 'البيتزا':P('M-70 -46 Q0 -80 70 -46 L0 76Z','#f3c96b')+P('M-70 -46 Q0 -80 70 -46','none','#b9774a',16)+C(-22,-34,9,'#c0394b')+C(26,-36,9,'#c0394b')+C(6,30,8,'#c0394b')+face(0,-8,.8),
 'التمرة':E(0,0,44,66,'#7a3f22')+P('M-18 -40 q-10 20 -4 44','none','#a4603a',6)+R(-6,-76,12,14,'#c9a25a')+face(0,-6,.85),
 'الدلة':P('M-30 72 L-22 26 Q-52 -4 -18 -30 L-10 -52 h20 l8 22 Q52 -4 22 26 L30 72Z','#e3b66d')+P('M-20 -20 L-66 -52 L-30 2','#e3b66d')+P('M22 -18 q40 0 8 46','none','#e3b66d',9)+C(0,-60,9,'#e3b66d')+face(0,0,.75),
 'المبخرة':P('M-40 -10 h80 l-18 46 h-44Z','#9c6238')+R(-12,36,24,20,'#7c4a29')+R(-34,56,68,16,'#9c6238',4)+P('M-14 -20 q-14 -20 2 -34 t0 -30 M18 -20 q14 -18 0 -34','none','#cfd3e6',6)+face(0,6,.7),
 'النعال':E(-32,0,28,70,'#2b2f42')+E(32,0,28,70,'#2b2f42')+P('M-52 -6 L-32 -40 L-12 -6 M12 -6 L32 -40 L52 -6','none','#e3b66d',9)+face(0,26,.85),
 'الغترة':P('M-60 66 L-46 -30 Q0 -82 46 -30 L60 66 L26 40 Q34 -20 0 -22 Q-34 -20 -26 40Z','#f4efe6')+E(0,-44,40,9,'none','stroke="#1b1420" stroke-width="10"')+face(0,0,.9),
 'القفل':P('M-30 -12 v-28 q0 -34 30 -34 t30 34 v28','none','#c7ccda',13)+R(-52,-14,104,86,'#e3b66d',14)+face(0,14),
 'الميزان':R(-62,-20,124,90,'#e8ecf2',16)+C(0,-22,34,'#fff','stroke="#8b93a7" stroke-width="6"')+P('M0 -22 L18 -42','none','#d9483b',5)+face(0,28,.8),
 'البطانية':P('M-72 -40 Q-30 -66 0 -40 Q34 -64 72 -40 L64 62 Q30 44 0 64 Q-34 44 -64 62Z','#8b5fc7')+P('M-66 26 Q0 10 66 26','none','#e3b66d',7)+face(0,-12),
 'الفيش':P('M0 40 q0 36 44 36','none','#2b2f42',10)+R(-44,-30,88,74,'#3a4058',20)+R(-24,-64,12,36,'#c7ccda',4)+R(12,-64,12,36,'#c7ccda',4)+face(0,4),
 'السلم':P('M-40 76 L-24 -76 M40 76 L24 -76','none','#c9955e',11)+[-52,-22,8,38].map(y=>P(`M-32 ${y} h64`,'none','#c9955e',9)).join('')+face(0,-36,.85)
};
const objSVG=(name,extra='')=>`<svg viewBox="-100 -100 200 200" class="obj" aria-label="${name}" ${extra}><ellipse cx="0" cy="84" rx="60" ry="9" fill="#000" opacity=".3"/><g class="bob">${OBJ[name]||OBJ['الوسادة']}</g></svg>`;

/* ---------- environments: name|tag(in/out)|wall|floor|accent|far|mid|front|flags ---------- */
const ENVS=`المطار|in|#35406b|#6a6f86|#65c8c6|win plane win|board gate|bags|device
المطعم|in|#7a3b46|#c99a6b|#e3b66d|menu kitchen menu|counter table|chairs|food
المدرسة|in|#4f7f74|#b98a5a|#ff9568|window board window|desk desk|bags|
قاعة الاجتماعات|in|#3b4264|#4b4f66|#6854d9|window screen window|longtable|chairs|device
السوبرماركت|in|#3f6f8a|#c9ccd6|#ff9568|shelf shelf shelf|cart register|boxes|food
الفندق|in|#6a4a63|#8f6a55|#e3b66d|lift lamp lift|reception|plant plant|
مدينة الملاهي|out|#2a2559|#4d5a6a|#ff9568|wheel tent coaster|booth balloons|fence|
محطة القطار|out|#7c93b8|#6b6f7d|#e3b66d|city train city|board bench|bags|
الصحراء|out|#f0a86a|#d9a35f|#8b3f5f|dune sun dune|tent cactus|rocks|
محطة فضائية|in|#141a35|#4b5575|#65c8c6|porthole screen porthole|console door|pipes|device
استوديو تلفزيوني|in|#1d1b33|#3a3850|#6854d9|spot screen spot|podium camera|camera|device
معرض سيارات|in|#4a5570|#d5d9e2|#d9483b|window window window|car car|rope|
المكتبة|in|#5a3f35|#8c6a4f|#e3b66d|bookshelf bookshelf bookshelf|table lamp|books|
غرفة المعيشة|in|#5b5f8f|#a67c5b|#ff9568|window tv frame|sofa|plant boxes|device
الحفل الرسمي|in|#2e1f4f|#7b2f45|#e3b66d|curtain stage curtain|balloons table|rope|food
المكتب|in|#54708a|#8a8f9f|#65c8c6|window frame window|desk desk|plant|device
المطبخ|in|#b9ccc4|#8a6a50|#d9483b|kitchen window kitchen|counter fridge|table|food
المستشفى|in|#cfe4e6|#9fb2bd|#3f8f8c|window frame door|bed reception|plant|device
الحديقة|out|#8fd0e8|#6da55a|#e3b66d|tree sun tree|bench tree|flowers|
الشاطئ|out|#86d6ee|#efd59a|#ff9568|sea sun sea|umbrella palm|rocks|
النادي الرياضي|in|#3a3f52|#515668|#ff9568|window frame window|treadmill weights|weights|
المقهى|in|#5b4036|#9b7a5a|#e3b66d|menu window shelf|counter table|chairs|food
ملعب الحي|out|#9ed0ee|#5f9a57|#f4efe6|city goal city|bench|fence|
المتحف|in|#8c8596|#c9b89a|#8b2f4f|frame frame frame|pillar podium|rope|
قاعة أفراح|in|#6a3a6e|#c6a15f|#f4efe6|curtain lamp curtain|stage table|flowers|food
ورشة السيارات|in|#475063|#6f6a66|#f3c33c|shelf door shelf|car console|boxes|
السطح ليلاً|out|#141a3a|#565064|#ff9568|city moon city|bench lamp|fence|
المخيم البري|out|#2b2f63|#7a5a45|#ff9568|mountain moon mountain|tent fire|rocks|
البنك|in|#33546b|#b8b2a7|#e3b66d|window frame window|register rope|plant|device
صالون الحلاقة|in|#3f5f63|#d9d0c3|#d9483b|mirror mirror mirror|chairs counter|plant|`.split('\n').map(l=>{const[name,tag,wall,floor,accent,far,mid,front,fl]=l.split('|');return{name,tag:[tag,fl].filter(Boolean),wall,floor,accent,far:far.split(' '),mid:mid.split(' '),front:front.split(' ')}});

/* props are drawn standing on y=0, centred on x=0 */
const win=a=>R(-70,-270,140,150,'#bfe0ff',6)+P('M0 -270v150 M-70 -195h140','none','#eef3fa',7)+R(-78,-122,156,12,a,3);
const PROPS={
 window:win,win,
 board:a=>R(-90,-260,180,110,'#1f3b36',6,`stroke="${a}" stroke-width="7"`)+P('M-66 -232h90 M-66 -206h130 M-66 -182h60','none','#eef3fa',5),
 screen:a=>R(-100,-275,200,120,'#10162c',8,`stroke="#8b93a7" stroke-width="6"`)+P('M-70 -185l35 -35 30 18 45 -50 40 24','none',a,7),
 frame:a=>R(-52,-260,104,90,'#f4efe6',4,`stroke="${a}" stroke-width="9"`)+P('M-40 -185l28 -34 20 20 16 -14 16 28Z','#5c9b6a'),
 menu:a=>R(-62,-262,124,96,'#2a1f22',8)+R(-44,-244,88,10,a)+P('M-44 -218h70 M-44 -198h88 M-44 -180h54','none','#f4efe6',5),
 kitchen:a=>R(-90,-150,180,150,'#d9dde5',4)+R(-90,-275,180,80,'#eceff4',4)+P('M0 -275v80 M-30 -150v150 M30 -150v150','none','#aab1c0',4)+C(-60,-160,12,a),
 shelf:a=>[-70,-135,-200].map((y,k)=>R(-85,y,170,9,'#e8ecf2')+[0,1,2,3,4].map(i=>R(-78+i*33,y-38-(i+k)%2*8,24,38+(i+k)%2*8,[a,'#e3b66d','#65c8c6','#6854d9','#5c9b6a'][(i+k)%5],4)).join('')).join('')+R(-90,-260,8,260,'#8b93a7')+R(82,-260,8,260,'#8b93a7'),
 bookshelf:a=>R(-90,-290,180,290,'#4a2f24',4)+[-240,-170,-100,-30].map((y,k)=>[0,1,2,3,4,5,6,7,8].map(i=>R(-82+i*19,y-44+(i*k%3)*5,15,52-(i*k%3)*5,[a,'#8b3f5f','#3f8f8c','#6854d9','#c9713e'][(i+k*2)%5],2)).join('')+R(-90,y+8,180,8,'#2f1c15')).join(''),
 plane:()=>P('M-110 -200h150 q50 4 62 26 q-10 16 -60 14h-152 l-20 -52h18Z','#eef2f6')+P('M-20 -170l-46 52h30l70 -52Z','#aab6c8')+[-60,-30,0,30].map(x=>C(x,-184,6,'#3a4a72')).join(''),
 gate:a=>R(-50,-200,12,200,'#c7ccda')+R(38,-200,12,200,'#c7ccda')+R(-60,-226,120,36,a,6)+P('M-20 -208h40 M8 -218l12 10 -12 10','none','#10162c',5),
 counter:a=>R(-100,-90,200,90,a,6)+R(-108,-100,216,16,'#f4efe6',4)+P('M-50 -76v62 M0 -76v62 M50 -76v62','none','#00000033',5),
 register:a=>PROPS.counter(a)+R(-30,-140,60,40,'#3a4058',5)+R(-22,-134,44,18,'#65c8c6'),
 reception:a=>PROPS.counter('#6a4a3a')+R(-70,-62,140,16,a,4)+P('M50 -100q0 -18 16 -18t16 18Z','#e3b66d'),
 table:a=>E(0,-74,64,14,a)+R(-7,-74,14,72,'#5c3b28')+E(0,-2,34,6,'#3b251a'),
 longtable:()=>R(-160,-78,320,18,'#8a5a32',8)+P('M-140 -60v60 M140 -60v60','none','#5c3b28',12)+[-100,-20,60].map(x=>R(x,-90,44,12,'#f4efe6',2)).join(''),
 desk:a=>R(-64,-72,128,12,'#b9774a',3)+P('M-54 -60v58 M54 -60v58','none','#7c4a29',9)+R(-24,-92,40,20,a,3),
 chairs:a=>[-42,42].map(x=>R(x-22,-108,44,56,a,8)+R(x-26,-56,52,12,a,4)+P(`M${x-20} -46v44 M${x+20} -46v44`,'none','#2b2f42',7)).join(''),
 cart:()=>P('M-58 -96h18l16 56h64l18 -44h-86','none','#d5d9e2',7)+C(-18,-12,10,'#1b1420')+C(32,-12,10,'#1b1420')+R(-14,-106,28,22,'#ff9568')+R(16,-100,22,16,'#65c8c6'),
 boxes:()=>R(-50,-52,52,52,'#c9955e',3)+R(4,-40,42,40,'#b07f4b',3)+R(-30,-90,44,38,'#d9a86f',3),
 bags:a=>R(-46,-58,46,58,a,8)+R(8,-44,42,44,'#6854d9',8)+P('M-32 -58v-14h18v14 M20 -44v-12h18v12','none','#2b2f42',5),
 lift:a=>R(-64,-230,128,230,'#8b93a7',4)+R(-54,-218,53,218,'#c7ccda')+R(1,-218,53,218,'#b9bfd0')+C(0,-248,9,a),
 lamp:a=>P('M0 0v-130','none','#8b7a5a',7)+P('M-30 -130l12 -46h36l12 46Z','#f3d58a')+E(0,-110,60,30,'#ffe9a8','opacity=".18"'),
 plant:()=>R(-22,-40,44,40,'#b5533c',6)+[[-24,-70],[0,-92],[24,-68],[-6,-62]].map(([x,y])=>E(x,y,18,30,'#4f9a62')).join(''),
 wheel:a=>P('M0 -160L-60 0 M0 -160L60 0','none','#aab1c0',9)+C(0,-160,110,'none',`stroke="${a}" stroke-width="8"`)+`<g class="spin">${[0,45,90,135,180,225,270,315].map(d=>{const x=Math.cos(d*Math.PI/180)*110,y=Math.sin(d*Math.PI/180)*110-160;return P(`M0 -160L${x} ${y}`,'none','#aab1c0',3)+C(x,y,14,d%90?'#65c8c6':'#e3b66d')}).join('')}</g>`,
 tent:a=>P('M-90 0L0 -150L90 0Z',a)+P('M-30 0L0 -100L30 0Z','#2a1c2e')+P('M0 -150v-28l30 10 -30 10','#e3b66d','#e3b66d',3),
 coaster:a=>P('M-120 -60q60 -200 120 -80t120 -110','none',a,9)+P('M-80 -130V0 M0 -140V0 M70 -150V0','none','#8b93a7',6),
 booth:a=>R(-60,-90,120,90,'#f4efe6',4)+P('M-70 -90h140l-14 -40h-112Z',a)+[-42,-14,14,42].map(x=>C(x,-90,14,x%28?a:'#f4efe6')).join(''),
 balloons:()=>[[-30,-190,'#ff9568'],[6,-222,'#65c8c6'],[34,-180,'#e3b66d']].map(([x,y,c])=>P(`M0 0Q${x/2} ${y/2} ${x} ${y+24}`,'none','#cfd3e6',2)+E(x,y,22,28,c)).join(''),
 fence:()=>[-90,-60,-30,0,30,60,90].map(x=>R(x-5,-56,10,56,'#d9c9a8',4)).join('')+R(-100,-44,200,8,'#c9b48a'),
 city:a=>[[-100,150],[-60,210],[-10,120],[34,190],[78,140]].map(([x,h],i)=>R(x,-h,40,h,i%2?'#38406a':'#2c3358',3)+[0,1,2,3].map(k=>R(x+9,-h+14+k*26,8,11,'#ffe9a8')+R(x+24,-h+14+k*26,8,11,i%2?a:'#ffe9a8')).join('')).join(''),
 train:a=>R(-190,-150,380,110,a,26)+[-150,-90,-30,30,90].map(x=>R(x,-132,44,40,'#bfe0ff',6)).join('')+[-130,-60,60,130].map(x=>C(x,-34,18,'#1b1420')).join('')+R(-200,-16,400,8,'#444a5a'),
 bench:()=>R(-80,-56,160,12,'#a0633a',4)+R(-80,-96,160,14,'#a0633a',4)+P('M-64 -44v44 M64 -44v44 M-64 -96v50 M64 -96v50','none','#3a3f52',8),
 dune:()=>P('M-260 0Q-80 -150 120 -60T300 0Z','#c9894a'),
 sun:()=>C(0,-300,46,'#ffe28a'),moon:()=>C(0,-310,34,'#f4efe6')+C(14,-320,28,'#2b2f63','opacity=".65"'),
 cactus:()=>R(-13,-130,26,130,'#4f8f55',13)+P('M-12 -60h-20v-40 M12 -80h20v-34','none','#4f8f55',16),
 rocks:()=>E(-34,-14,38,22,'#8a7a70')+E(20,-10,30,16,'#a39287'),
 porthole:a=>C(0,-200,62,'#070a1a',`stroke="#8b93a7" stroke-width="12"`)+[[-20,-215],[18,-180],[4,-230],[-30,-180]].map(([x,y])=>C(x,y,3,'#fff')).join('')+C(16,-206,14,a),
 console:a=>P('M-80 0l14 -88h132l14 88Z','#2b3150')+[0,1,2,3,4,5].map(i=>C(-50+i*20,-66,6,[a,'#ff9568','#e3b66d'][i%3],'class="blink"')).join('')+R(-44,-44,88,24,'#10162c',4),
 door:a=>R(-54,-200,108,200,'#5a6488',8)+R(-42,-188,84,188,'#414a70',6)+C(24,-96,8,a),
 pipes:()=>P('M-200 -30h400 M-160 -30v-50 M140 -30v-70','none','#6b7698',18),
 spot:a=>P('M-20 -340h40l80 340h-200Z',a,'',0,'opacity=".12"')+R(-22,-352,44,26,'#222638',6),
 podium:a=>P('M-42 0l10 -92h64l10 92Z',a)+R(-48,-104,96,14,'#f4efe6',4)+P('M0 -104v-24','none','#2b2f42',5)+C(0,-132,8,'#2b2f42'),
 camera:()=>P('M0 -90L-34 0 M0 -90L34 0 M0 -90V0','none','#4a5066',8)+R(-40,-138,70,48,'#232838',8)+C(38,-114,20,'#10162c','stroke="#8b93a7" stroke-width="5"')+C(-22,-150,16,'#232838')+C(12,-150,16,'#232838'),
 car:a=>P('M-130 -30v-40q6 -16 36 -20l34 -44h100l46 48q44 6 46 32v24Z',a)+P('M-48 -96l22 -28h34v28Z M20 -124h18l30 28H20Z','#bfe0ff')+C(-76,-28,28,'#1b1420')+C(78,-28,28,'#1b1420')+C(-76,-28,11,'#c7ccda')+C(78,-28,11,'#c7ccda'),
 rope:()=>[-90,0,90].map(x=>R(x-5,-70,10,70,'#e3b66d',4)+C(x,-76,9,'#e3b66d')).join('')+P('M-90 -66q45 30 90 0q45 30 90 0','none','#a8324f',8),
 books:()=>['#8b3f5f','#3f8f8c','#e3b66d','#6854d9'].map((c,i)=>R(-40+i*3,-16-i*15,76-i*6,14,c,3)).join(''),
 sofa:a=>R(-130,-128,260,82,a,26)+R(-148,-96,50,86,'#4b3a9a',14)+R(98,-96,50,86,'#4b3a9a',14)+R(-102,-62,204,44,a,12),
 tv:a=>R(-90,-230,180,110,'#161a2c',8)+R(-80,-220,160,90,a,4)+R(-70,-70,140,70,'#6a4a3a',6),
 curtain:a=>[-60,-20,20,60].map((x,i)=>P(`M${x-22} -460h44q-12 230 8 460h-56q18 -230 4 -460Z`,i%2?'#8b2f4f':'#a53a5c')).join(''),
 stage:a=>R(-150,-30,300,30,'#4a2235',4)+R(-150,-38,300,10,a,3),
 fridge:()=>R(-46,-200,92,200,'#e8eef4',10)+P('M-46 -120h92 M28 -170v34 M28 -96v50','none','#8b93a7',6),
 bed:()=>R(-100,-60,200,30,'#f4efe6',8)+R(-100,-100,28,70,'#8b93a7',8)+R(-62,-76,50,20,'#bfe0ff',8)+P('M-90 -30v30 M90 -30v30','none','#5a6070',9),
 tree:()=>R(-14,-130,28,130,'#7c4a29',6)+C(0,-170,66,'#4f9a55')+C(-46,-136,40,'#468a4c')+C(46,-136,40,'#58a862'),
 flowers:()=>[-60,-36,-12,12,36,60].map((x,i)=>P(`M${x} 0v-30`,'none','#3f7d4c',4)+C(x,-34,10,['#ff6b8a','#e3b66d','#f4efe6'][i%3])).join(''),
 sea:()=>R(-200,-110,400,110,'#2f8fb5')+P('M-190 -84q20 -12 40 0t40 0t40 0 M20 -52q20 -12 40 0t40 0','none','#d9f3ff',5),
 umbrella:a=>P('M0 0v-170','none','#f4efe6',7)+P('M-90 -150q10 -80 90 -80t90 80Z',a)+P('M-30 -150q0 -60 30 -80q30 20 30 80Z','#f4efe6'),
 palm:()=>P('M0 0q22 -90 4 -190','none','#8a5a32',18)+['M4 -190q-60 -40 -90 10','M4 -190q60 -40 90 10','M4 -190q-30 -70 -80 -54','M4 -190q30 -70 80 -54'].map(d=>P(d,'none','#3f9a5f',13)).join(''),
 treadmill:a=>R(-80,-26,150,18,'#232838',8)+P('M50 -26l20 -110h-34','none','#aab1c0',9)+R(20,-158,44,26,a,6),
 weights:()=>P('M-46 -18h92','none','#c7ccda',8)+[-50,50].map(x=>R(x-10,-38,20,40,'#232838',6)).join(''),
 goal:()=>P('M-110 0v-150h220v150','none','#f4efe6',9)+P('M-80 -150v150 M-40 -150v150 M0 -150v150 M40 -150v150 M80 -150v150 M-110 -100h220 M-110 -50h220','none','#f4efe6',2),
 pillar:()=>R(-26,-330,52,330,'#e8e2d6',4)+R(-38,-344,76,22,'#d5ccba',4)+R(-38,-18,76,18,'#d5ccba',4)+P('M-10 -316v290 M10 -316v290','none','#c9bfa8',4),
 mountain:()=>P('M-220 0L-70 -190L0 -100L70 -230L230 0Z','#3b3a68')+P('M42 -184L70 -230L102 -180L84 -190L70 -176L58 -192Z','#e8ecf2'),
 fire:()=>P('M-34 -4l68 -10 M-34 -14l68 10','none','#6b3f22',9)+`<g class="flick">${P('M-22 -14q-8 -34 20 -62q0 24 16 26q18 20 4 36Z','#ff9568')+P('M-8 -14q-6 -22 10 -36q16 20 4 36Z','#ffe28a')}</g>`,
 mirror:a=>R(-48,-260,96,130,'#bfe0ff',40,`stroke="${a}" stroke-width="8"`)+P('M-24 -232l-12 26','none','#fff',5)+R(-60,-112,120,12,'#8a5a32')
};
function envLayers(e){const floorY=470;const lay=(cls,list,y,scale,spread)=>`<g class="${cls}">${list.map((p,i)=>{const n=list.length,x=n===1?500:500+(i-(n-1)/2)*spread;return`<g transform="translate(${x} ${y}) scale(${scale})">${(PROPS[p]||(()=>''))(e.accent)}</g>`}).join('')}</g>`;
 const out=e.tag.includes('out');
 return`<rect x="-200" y="-100" width="1400" height="760" fill="${e.wall}"/>${lay('far',e.far,out?430:440,1,290)}
 <g class="ground"><rect x="-200" y="${out?430:440}" width="1400" height="260" fill="${e.floor}"/><rect x="-200" y="${out?430:440}" width="1400" height="8" fill="#000" opacity=".18"/></g>
 ${lay('mid',e.mid,floorY-18,1,e.mid.length>1?480:0)}<g class="actors"></g>${lay('front',e.front,585,1.1,660)}
 <rect class="shade" x="-200" y="-100" width="1400" height="760" fill="url(#vg)" pointer-events="none"/>`}
const envThumb=(e)=>`<svg viewBox="150 80 700 460" preserveAspectRatio="xMidYMid slice">${DEFS}${envLayers(e)}</svg>`;
const DEFS='<defs><radialGradient id="vg" cx=".5" cy=".55" r=".65"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#05030c" stop-opacity=".55"/></radialGradient></defs>';
const charThumb=c=>`<svg viewBox="-70 -250 140 265">${charSVG(c).replace(/<g class="al" data-x="-34">/,'<g class="al" transform="translate(-34 -136) rotate(8)">').replace(/<g class="ar" data-x="34">/,'<g class="ar" transform="translate(34 -136) rotate(-8)">').replace(/<g class="ll" data-x="-16">/,'<g transform="translate(-16 -68)">').replace(/<g class="lr" data-x="16">/,'<g transform="translate(16 -68)">').replace('<g class="head">','<g transform="translate(0 -180)">').replace('class="brows" ','d="M-19 -19 h13 M6 -19 h13" ').replace('class="mouth" ','d="M-9 16 Q0 20 9 16" ')}</svg>`;

/* ---------- stage: env + actors + camera + clock ---------- */
class Stage{
 constructor(host,env){this.host=host;this.t=0;this.actors=[];this.props=[];this.tweens=[];this.waits=[];this.paused=false;this.dead=false;this.speed=1;this.cam={x:500,y:281,z:1};
  host.classList.add('stage');host.innerHTML=`<svg viewBox="0 0 1000 562" preserveAspectRatio="xMidYMid slice">${DEFS}<g class="world"></g></svg><div class="bubbles"></div><div class="overlay"></div>`;
  this.svg=$('svg',host);this.world=$('.world',host);this.bub=$('.bubbles',host);this.ov=$('.overlay',host);
  if(env)this.setEnv(env);let last=performance.now();
  const loop=now=>{if(this.dead)return;const dt=Math.min(.05,(now-last)/1000)*this.speed;last=now;if(!this.paused&&!document.hidden)this.step(dt);this.raf=requestAnimationFrame(loop)};this.raf=requestAnimationFrame(loop);
  Life.add(()=>this.destroy())}
 destroy(){this.dead=true;cancelAnimationFrame(this.raf)}
 setEnv(env,raw){if(typeof env==="string")raw=env;this.env=env;this.world.innerHTML=raw||envLayers(env);this.layer=$('.actors',this.world)||this.world;this.actors=[];this.props=[];this.far=$('.far',this.world);this.mid=$('.mid',this.world);this.front=$('.front',this.world)}
 step(dt){this.t+=dt;
  this.tweens=this.tweens.filter(w=>{const k=Math.min(1,(this.t-w.t0)/w.d),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;w.fn(e);if(k>=1){w.done&&w.done();return false}return true});
  this.waits=this.waits.filter(w=>{if(this.t>=w[0]){w[1]();return false}return true});
  this.actors.forEach(a=>a.draw(this.t));
  this.props.forEach(p=>p.follow&&p.place(p.follow.x+p.dx*p.follow.face,p.follow.y+p.dy));
  const c=this.cam,m=CFG.motion?1:0;this.world.setAttribute('transform',`translate(500 281) scale(${c.z}) translate(${-c.x} ${-c.y})`);
  if(this.far){const d=(c.x-500)*m;this.far.setAttribute('transform',`translate(${d*.45} 0)`);this.mid.setAttribute('transform',`translate(${d*.18} 0)`);this.front.setAttribute('transform',`translate(${-d*.35} 0)`)}
  this.actors.forEach(a=>a.bubble&&this.placeBubble(a))}
 tween(d,fn){return new Promise(res=>this.tweens.push({t0:this.t,d:Math.max(.01,d),fn,done:res}))}
 wait(s){return new Promise(res=>this.waits.push([this.t+s,res]))}
 camera(x,z=1,d=1){const a={...this.cam},y=281+(z-1)*170;if(!CFG.motion)d=.01;return this.tween(d,k=>{this.cam={x:a.x+(x-a.x)*k,y:a.y+(y-a.y)*k,z:a.z+(z-a.z)*k}})}
 shake(){if(CFG.motion){this.host.classList.remove('shake');void this.host.offsetWidth;this.host.classList.add('shake')}}
 flash(){this.host.classList.remove('flash');void this.host.offsetWidth;this.host.classList.add('flash')}
 actor(c,x,o={}){const a=new Actor(this,c,x,o);this.actors.push(a);return a}
 prop(svg,x,y,s=1){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=svg;this.layer.appendChild(g);const p={g,x,y,s,dx:0,dy:0,follow:null,place(nx,ny){this.x=nx;this.y=ny;g.setAttribute('transform',`translate(${nx} ${ny}) scale(${this.s})`)},remove:()=>{g.remove();this.props=this.props.filter(q=>q!==p)}};p.place(x,y);this.props.push(p);return p}
 drop(svg,x,y,s=1){const p=this.prop(svg,x,-80,s);return this.tween(.55,k=>p.place(x,-80+(y+80)*k)).then(()=>{Snd.fx('pop');return p})}
 move(p,x,y,d=.6){const x0=p.x,y0=p.y;p.follow=null;return this.tween(d,k=>p.place(x0+(x-x0)*k,y0+(y-y0)*k-Math.sin(k*Math.PI)*60))}
 placeBubble(a){const r=this.svg.getBoundingClientRect(),m=this.world.getScreenCTM();if(!m)return;const px=a.x*m.a+m.e-r.left,py=(a.y-250*a.s)*m.d+m.f-r.top;const w=a.bubble.offsetWidth/2+6;
  a.bubble.style.left=Math.max(w,Math.min(r.width-w,px))+'px';a.bubble.style.top=Math.max(a.bubble.offsetHeight+6,py)+'px'}
 title(html,cls=''){this.ov.innerHTML=html?`<div class="card ${cls}">${html}</div>`:''}
}
class Actor{
 constructor(st,c,x,o){this.st=st;this.c=c;this.x=x;this.y=o.y??476;this.s=o.s??1;this.face=o.face??1;this.act='idle';this.t0=st.t;this.mood='neutral';this.hold=null;
  const g=this.g=document.createElementNS('http://www.w3.org/2000/svg','g');g.innerHTML=charSVG(c);st.layer.appendChild(g);
  const q=s=>g.querySelector(s);this.p={al:q('.al'),ar:q('.ar'),ll:q('.ll'),lr:q('.lr'),up:q('.upper'),head:q('.head'),eyes:q('.eyes'),brows:q('.brows'),mouth:q('.mouth'),rig:q('.rig'),hand:q('.ar .hold')};
  this.emote('neutral');this.do(c.ex.includes('case')?'idle':'idle');if(c.ex.includes('case'))this.holding('case');this.draw(st.t)}
 do(a){this.act=a;this.t0=this.st.t;return this}
 emote(m){this.mood=m;const[mouth,brow,eye]=FACES[m]||FACES.neutral;this.p.mouth?.setAttribute('d',mouth);this.p.brows.setAttribute('d',brow);this.eyeS=eye;this.p.mouth?.setAttribute('fill',m==='shock'?'#5a2230':'none');return this}
 holding(k){this.p.hand.innerHTML=k?HELD[k]||k:'';return this}
 draw(t){const k=t-this.t0,p=pose(this.act,k),n=(e,v)=>e.setAttribute('transform',v);
  n(this.g,`translate(${this.x} ${this.y}) scale(${this.s*this.face} ${this.s})`);
  n(this.p.rig,`translate(0 ${p.y}) rotate(${p.r} 0 -70)`);
  n(this.p.al,`translate(-32 -134) rotate(${p.al})`);n(this.p.ar,`translate(32 -134) rotate(${p.ar})`);
  n(this.p.ll,`translate(-16 -68) rotate(${p.ll})`);n(this.p.lr,`translate(16 -68) rotate(${p.lr})`);
  n(this.p.head,`translate(0 -180) rotate(${p.h})`);
  const blink=(t+this.x*.01)%3.4<.12?.1:1;n(this.p.eyes,`translate(${p.ex} ${-6*(1-blink*this.eyeS)}) scale(1 ${blink*this.eyeS})`);
  if(this.p.mouth&&this.talking)this.p.mouth.setAttribute('d',Math.sin(t*18)>0?FACES.shock[0]:FACES.neutral[0])}
 async go(x,act='walk',speed){const x0=this.x,v=speed||(act==='run'?420:190),d=Math.abs(x-x0)/v;if(Math.abs(x-x0)<2)return;this.face=x>x0?1:-1;this.do(act);let n=0;
  await this.st.tween(d,k=>{this.x=x0+(x-x0)*k;const s=k*d*3|0;if(s!==n){n=s;Snd.fx('step')}});this.do('idle')}
 turn(x){this.face=x>this.x?1:-1;return this}
 async say(text,dur){this.bubble?.remove();const b=this.bubble=document.createElement('div');b.className='bubble';b.textContent=text;this.st.bub.appendChild(b);this.st.placeBubble(this);const was=this.act;if(was==='idle')this.do('talk');this.talking=true;Snd.fx('pop');
  await this.st.wait(dur??Math.max(1.6,Math.min(4.5,text.length*.07)));this.talking=false;this.emote(this.mood);if(this.act==='talk')this.do('idle');if(this.bubble===b){b.remove();this.bubble=null}}
}

/* object|charge|exhibit|chat a~chat b|witness|testimony|twist|guilty verdict|innocent verdict */
const CASES=`المنبه|التسبب في تأخر صاحبه عن الدوام|سجل يثبت أنه رن في السادسة تماماً|صاحبه: ليش ما صحيتني؟~المنبه: صحيتك سبع مرات، وفي الثامنة ناديتني باسم أمك|الوسادة|شفت يده تطلع من تحت البطانية وتضغط الغفوة مرة ورا مرة|زر الغفوة عليه بصمات صاحبه فقط، وعددها أربع عشرة|إرسال المنبه لدورة في إدارة الوقت|يُمنح المنبه حق الرنين بصوت ديك لمدة أسبوع
المنبه|الرنين الساعة خمس الفجر في يوم الإجازة|لقطة لشاشته وكلمة السبت واضحة فيها|صاحبه: اليوم إجازة!~المنبه: أنت قلت كل يوم، وأنا رجل ألتزم|الجوال|صاحبه اختار تكرار يومي وهو نص نايم|اتضح أن صاحبه ضبطه بنفسه عشان مباراة ثم نسيها|يتعلم المنبه التقويم من جديد|يحصل المنبه على وسام الانضباط
الشاحن|الاختفاء عندما تصل البطارية إلى 1%|صورة له مختبئاً خلف الكنبة قبل الحادثة بساعة|صاحبه: وينك؟~الشاحن: وين ما رميتني أمس|الكنبة|دخل عندي من ثلاثة أيام ولا أحد سأل عنه|أخو صاحب الجوال استعاره بدون إذن|إلزام الشاحن بالبقاء بجانب الجوال|يُصرف للشاحن طوق تتبع على حساب الأخ
الشاحن|العمل فقط إذا انحنى بزاوية مستحيلة|تسجيل لصاحبه وهو ثابت كالتمثال ساعة كاملة|صاحبه: ليش ما تشحن؟~الشاحن: ارفعني شوي.. يمين.. لا يسار|النعال|دعست عليه بنفسي أكثر من أربعين مرة|منفذ الجوال مليان وبر من الجيب|يدخل الشاحن علاج طبيعي لمدة أسبوعين|يعتذر صاحبه للسلك ويلفه بلطف
الثلاجة|تشجيع صاحبها على فتحها كل خمس دقائق|عداد يثبت أنها فتحت 63 مرة في ليلة واحدة|صاحبها: فيه شي جديد؟~الثلاجة: من خمس دقايق؟ لا والله|كوب القهوة|كان يفتحها ويقف يتأمل كأنه في متحف|نورها الداخلي كان يغمز له من تحت الباب|تُلزم الثلاجة بإطفاء نورها بعد المغرب|يُفرض على صاحبها كتابة ما يبحث عنه قبل الفتح
الثلاجة|إخفاء العصير خلف علبة المخلل|صورة للعصير محاصراً بين ثلاث علب|صاحبها: خلص العصير؟~الثلاجة: دور زين|المكنسة|سمعت المخلل يقول أنا ما أتحرك من مكاني|العصير اختبأ بإرادته لأنه خايف ينشرب|تعيد الثلاجة ترتيب رفوفها أمام الجميع|يُمنح العصير برنامج حماية الشهود
الكنبة|ابتلاع جهاز التحكم|أشعة تظهر ريموت وثلاث عملات وملعقة داخلها|صاحبها: أنتِ أخذتيه؟~الكنبة: أنا ما آخذ، الناس تعطيني|جهاز التحكم|دخلت بين المخدتين باختياري، كنت تعبان|وجدوا داخلها ريموت تلفزيون بيع من خمس سنين|يقيم جهاز التحكم فوق الطاولة إلى الأبد|تحصل الكنبة على لقب أمينة المفقودات
الكنبة|إجبار الضيوف على النوم بعد الغداء|صورة لأربعة ضيوف نائمين في وقت واحد|ضيف: كنت بس بريح ظهري~الكنبة: وأنا وش سويت؟ حضنتك|الوسادة|هي تنعّم نفسها أكثر كل ما شافت ضيف|أحد ما ضبط المكيف على وضع التنويم|توضع الكنبة على كرسي خشب عبرة لغيرها|تُعتمد الكنبة رسمياً عيادة قيلولة
المكيف|تحويل الغرفة إلى القطب الشمالي|صورة لبطريق يقدم طلب إقامة في الغرفة|صاحبه: برد!~المكيف: أنت كتبت 16، أنا بس موظف|البطانية|صار لي ثلاث ليالي وأنا أشتغل دبل|أبو البيت يعتقد أن الرقم الأقل يبرد أسرع|منح المكيف إجازة حتى يعود لدرجة طبيعية|يُسحب الريموت من الأب أمام العائلة
المكيف|تنقيط الماء على رأس نائم بدقة قناص|تسجيل لقطرة تصيب الجبين في كل مرة|صاحبه: ليه على وجهي بالذات؟~المكيف: السرير أنت اللي حركته|الميزان|القطرة الواحدة كانت ثقيلة كأنها رسالة شخصية|خرطوم التصريف سده عش صغير|يشترك المكيف في دورة سباكة|يُنقل السرير ويعتذر النائم
القلم|التوقف عن الكتابة وقت الاختبار|ورقة اختبار تنتهي بخط باهت عند السؤال الثاني|طالب: الحين؟!~القلم: أنا قلت لك من أمس أني تعبان|دفتر الملاحظات|كان يرسم فيه طول الحصة لين جف|الطالب مضغ غطاءه فدخل الهواء|يُلزم القلم بحمل أخ احتياطي|يُمنع صاحبه من الرسم أثناء الشرح
القلم|تسريب الحبر في جيب ثوب العيد|الثوب وعليه بقعة على شكل خريطة|صاحبه: اليوم العيد!~القلم: وأنا من فرحتي ما تمالكت نفسي|الغترة|شفت البقعة تكبر وما أحد صدقني|القلم قضى الليلة كاملة بدون غطاء|يدفع القلم تكاليف الغسيل بحبره|يُكرّم القلم كفنان تشكيلي
الطابعة|التعطل عند الحاجة إليها|سجل يثبت أنها تعمل فقط حين لا يحتاجها أحد|موظف: اطبعي، الاجتماع بعد دقيقة~الطابعة: لا أستطيع العمل تحت الضغط|الراوتر|سمعتها تقول: خله يترجاني شوي|كان فيها ورقة محشورة من رمضان الماضي|تُلزم الطابعة بالاستجابة من أول ضغطة|يُفرض على الموظفين التحدث معها بلطف
الطابعة|رفض الطباعة بالأسود لأن الأزرق خلص|رسالة الخطأ وحبر أسود ممتلئ بجانبها|صاحبها: أبي أسود بس!~الطابعة: إما الجميع أو لا أحد|دفتر الملاحظات|طلبوا مني أكتب التقرير بيدي بسببها|الشركة المصنعة علمتها هذا الطبع من صغرها|دورة في استقلالية الألوان|يصرف لها حبر أزرق على نفقة المدعي
المظلة|الانقلاب عند أول هبة هواء|صورة لها مقلوبة وصاحبها مبلول بالكامل|صاحبها: وقت شغلك!~المظلة: أنا للشمس، ما قلت للعواصف|الحذاء|غرقت وهي تسوي حركات بهلوانية|كانت مظلة ديكور من حفلة|إرسالها لمعهد الثبات الانفعالي|تُمنح رخصة طبق استقبال
المظلة|الاختفاء في يوم المطر الوحيد بالسنة|تقويم يثبت أنها ظهرت في 364 يوماً مشمساً|صاحبها: وينك؟~المظلة: في السيارة من فبراير، ناديتك كثير|السيارة|هي في الشنطة من سنتين تحت الجحة|صاحبها أعارها وقال رجعها متى ما تبي|تقف المظلة عند الباب في وضع استعداد دائم|يكتب صاحبها اسم المستعير على يده
الكرسي|إصدار صوت محرج أثناء اجتماع|تسجيل صوتي سمعه ثلاثون موظفاً|الموظف: الناس تحسبني أنا!~الكرسي: عمري خمس عشرة سنة، ظهري يعورني|المكيف|وقفت عن الشغل عشان أتأكد إنه الكرسي|برغي واحد ناقص أخذه زميل لمكتبه|يعيد الكرسي الصوت أمام الجميع لإثبات البراءة|زيت تشحيم فاخر وشهادة تبرئة
الكرسي|الدوران بصاحبه أثناء مقابلة وظيفية|لقطة للمتقدم وظهره للجنة|المتقدم: ثبتني!~الكرسي: أنت متوتر وأنا أحس فيك|الباب|دخل المتقدم ولف ثلاث لفات وقال السلام عليكم للجدار|المتقدم كان يهز رجله بقوة|تُزال عجلات الكرسي مؤقتاً|يُقبل الكرسي في الوظيفة بدلاً منه
المصعد|التوقف في جميع الطوابق رغم استعجال الراكب|لوحة أزرار مضاءة من الأرضي للسطح|راكب: أنا مستعجل!~المصعد: وأنا أحب أسلم على الجيران|السلم|شفت ولد صغير يضغط كل الأزرار ويهرب|المصعد يتوقف ليسمع آخر أخبار العمارة|يُلزم المصعد بالصمت الإداري|يأخذ الولد جولة إلزامية على السلم
المصعد|إغلاق بابه في وجه شخص يركض|كاميرا تظهر الباب ينتظر حتى يقترب ثم يقفل|الرجل: كنت شايفني!~المصعد: شايفك، بس كنت داخل الجو|المرآة|كان فيه راكب يضغط زر الإغلاق ويبتسم|الحساس مغطى بملصق إعلان مندي|يفتح المصعد للجميع ويقول تفضل طال عمرك|يُدان الإعلان وتُصادر ملصقاته
الجورب|الاختفاء بعد كل عملية غسيل|سلة فيها إحدى عشرة فردة بلا شريك|الفردة الباقية: متى ترجع؟~الجورب: لا تنتظرني، لقيت نفسي|الغسالة|أنا ما آكل جوارب.. غالباً|كان ملتصقاً داخل كم ثوب من شهرين|يُربط الزوجان بمشبك قبل الغسيل|يُمنح الجورب حق السفر المنفرد
الجورب|إحراج صاحبه بثقب ظهر في بيت ناس|صورة لإصبع يطل على المجلس|صاحبه: خذلتني~الجورب: من شهر وأنا أقول قص أظافرك|المقص|ما طلبني أحد من ثلاثة أسابيع|صاحبه اختاره وهو يعرف الثقب لأن الباقي ما انغسل|تقاعد مبكر للجورب وتحويله خرقة|يُلزم صاحبه بقص أظافره تحت إشرافنا
جهاز التحكم|التوقف عن العمل إلا بعد الضرب|تسجيل لخمس صفعات متتالية ثم اشتغل|صاحبه: اشتغل!~جهاز التحكم: اطلب بأدب أول|التلفزيون|كل ما غيرت القناة أسمع صوت كف|البطاريات مقلوبة وواحدة منها من ساعة الحائط|دورة إسعافات أولية لأهل البيت|يُمنع ضربه ويُعين له محامٍ دائم
جهاز التحكم|رفع الصوت فجأة والناس نايمة|تسجيل لإعلان بأعلى صوت الساعة ثلاث الفجر|الأم: من رفع الصوت؟!~جهاز التحكم: واحد نايم فوقي|الكنبة|الولد انقلب وهو نايم على زر الصوت|الإعلانات نفسها أعلى صوتاً من المسلسل|يبيت جهاز التحكم خارج الغرفة|تُحال الإعلانات للنيابة
الجوال|السقوط على وجه صاحبه في السرير|كدمة على الأنف وشاشة سليمة تماماً|صاحبه: ليش طحت؟~الجوال: الساعة أربع وأنت للحين ماسكني|الوسادة|سمعت الطاخ ثم سمعت واحد يكلم نفسه|يده كانت نايمة قبله بعشر دقايق|يُلزم الجوال بالمبيت في الصالة|يُمنح الجوال إجازة نوم قبل منتصف الليل
الجوال|التصحيح التلقائي الذي أرسل للمدير كلمة غريبة|رسالة تقول: تسلم يا عمري.. للمدير|المدير: نعم؟!~الموظف: الجوال والله العظيم|دفتر الملاحظات|هو يكتبها لأهله ميتين مرة باليوم|الجوال تعلم الكلمة من محادثاته نفسها|يُعاد ضبط قاموسه أمام المحكمة|يحصل الموظف على ترقية لأنه أسعد المدير
الغسالة|المشي في المطبخ أثناء العصر|صورة لها وقد وصلت إلى باب الصالة|صاحبتها: ارجعي مكانك~الغسالة: أبي أغير جو|الثلاجة|مرت من جنبي وهي ترقص وقالت باي|حطوا فيها سجادة المجلس كاملة|تُربط بحزام وزن مثالي|تُسجل في نادي الإيقاع الشعبي
الغسالة|تحويل كل الملابس البيضاء إلى وردي|فريق كرة كامل بزي وردي|الأب: وش ذا؟!~الغسالة: أنا بس خلطت اللي عطيتوني|الجورب|دخلت معهم وأنا أحمر وما أحد منعني|الولد رمى الجورب الأحمر عمداً ليعفى من الغسيل|تعتمد الغسالة نظام فرز عند الباب|يغسل الولد بيده شهراً كاملاً
الميكرويف|تسخين الصحن وترك الأكل بارداً|ترمومتر: الصحن ٩٠ والأكل ٤|صاحبه: يدي احترقت والرز ثلج~الميكرويف: الصحن هو اللي طلب|الثلاجة|طلع من عندي بارد ورجع لي بارد وزعلان|الصحن من ذهب العيد المطلي|دورة تدريبية في التسخين من الداخل|يُمنع الصحن من دخوله مدى الحياة
الميكرويف|إصدار صافرة عالية في منتصف الليل|خمس صافرات سمعها الجيران|صاحبه: ليش تفضحني؟~الميكرويف: أنت قلت دقيقتين، وأنا ألتزم|الباب|سمعت خطوات على أطراف الأصابع ثم تيت تيت تيت|كان يسخن كبسة أمه المخصصة للغداء|يتعلم الميكرويف وضع الهمس|يُحكم على الآكل باعتراف علني لأمه
الباب|إصدار صرير فقط حين يتسلل أحد ليلاً|تسجيل صرير طوله أربع عشرة ثانية|الولد: بس اسكت هالمرة~الباب: أنا أمين، ما أخون البيت|السلم|دعس على الدرجة الثالثة ثم سمعت الباب يغني|الأم دهنت كل الأبواب إلا هذا عمداً|يُدهن الباب بزيت ويعتزل المراقبة|يُمنح وسام حارس البيت
الباب|الإقفال على صاحبه والمفتاح داخل|صورة لرجل بملابس النوم في الممر|صاحبه: افتح~الباب: ودي، بس القوانين قوانين|المفتاح|كنت على الطاولة أناديه وهو طالع|هبة هواء دفعته والشباك مفتوح|يتعلم الباب مراجعة الجيوب قبل الإقفال|يحمل صاحبه المفتاح في رقبته أسبوعاً
المرآة|إظهار صاحبها أجمل في البيت منها في الصور|صورتان للشخص نفسه لا تتشابهان|صاحبها: أنتِ تجاملين؟~المرآة: أنا أعكس اللي تبي تشوفه|الجوال|كل ما طلع من عندها بثقة صدمته أنا|إضاءة الحمام صفراء ومتعاطفة|تُلزم المرآة بالصراحة يومين بالأسبوع|تحصل على لقب الصديقة الوفية
المرآة|التسبب في تأخير العائلة ساعة عن العزيمة|طابور من خمسة أشخاص أمامها|الأب: يلا!~الأخت: دقيقة، المرآة ما خلصت|فرشة الأسنان|شفتهم يبدلون ثلاث مرات ويرجعون للأول|المرآة أمدحت كل محاولة فلا أحد يعرف الأفضل|تُغطى المرآة قبل أي مناسبة بساعة|يشترى لها خمس أخوات
الوسادة|خطف صاحبها من صلاة الجمعة بنومة عميقة|خط المخدة مطبوع على خده حتى العصر|صاحبها: قلت خمس دقايق~الوسادة: وأنا قلت تفضل|المنبه|صرخت حتى انقطع صوتي وهي تغطي أذنه|سهر لثلاث الفجر يشوف مقاطع|تُعرض للشمس حتى تفقد نعومتها|تُدان المقاطع وتُبرأ الوسادة
الوسادة|كونها حارة من الجهتين|قياس حراري من الوجهين في ليلة صيف|صاحبها: عطيني الجهة الباردة~الوسادة: استهلكتها من ساعة|المروحة|درت لين دخت وهي مصرة على الحرارة|كانت بجانب شاحن يغلي تحتها|تقضي الوسادة نصف ساعة في الثلاجة|يُصنع لها وجه ثالث
الحذاء|دعس العلكة عمداً يوم المقابلة|أثر علكة ممتد من الموقف إلى المكتب|صاحبه: ما شفتها؟~الحذاء: شفتها، وكنت محتاج صديق|السيارة|دخل عندي وهو لاصق في دواسة البنزين|صاحبه كان يمشي ويكلم أمه بدون ما يطالع|يمشي الحذاء بحذر أمام المحكمة|يعاد تأهيله ويُسمى سفير العلك
الحذاء|الضيق فجأة بعد الشراء بيوم|فاتورة المحل وقدم حمراء|صاحبه: كنت مريح في المحل~الحذاء: كنت أمثل عشان تشتريني|المقص|طلبوا مني أفتحه من قدام|صاحبه اشترى مقاساً أصغر لأنه عليه تخفيض|يتوسع الحذاء بالمجان|يُلزم المشتري بقياس الفردتين
المفتاح|الاختباء في الجيب الثالث بعد تفتيش الأول والثاني|تسجيل لرجل يطبطب على نفسه دقيقتين|صاحبه: وينك؟~المفتاح: كنت أسمعك وأضحك|الحقيبة|هو يحب لعبة الغميضة، قالها لي|الثوب له جيب سري ما يعرف عنه حتى الخياط|يُعلق في ميدالية بحجم كف|يُكرّم بلقب بطل الغميضة
المفتاح|رفض الدخول في القفل ليلاً|صورة لعشر محاولات بالمقلوب|صاحبه: ادخل!~المفتاح: مو أنا، ذا مفتاح الاستراحة|القفل|ما أعرف هالشخص، ثاني مرة يجي|صاحبه كان واقف عند باب الجيران|يُلون المفتاح بلون فاقع|يقدم صاحبه القهوة للجيران اعتذاراً
النظارة|الاختفاء وهي فوق رأس صاحبها|صورة له يبحث عنها وهي تلمع على رأسه|صاحبها: شفتوا نظارتي؟~النظارة: أنا فوق، أشوف كل شي|المرآة|مر من قدامي ثلاث مرات ولا طالع|العائلة كانت تشوفها وساكتة للتسلية|تُربط بسلسلة جدّات|تُدان العائلة بالتستر
النظارة|التغبش لحظة دخول المطعم|صورة لرجل يسلم على عمود|صاحبها: ما أشوف~النظارة: الفرق في الحرارة مو ذنبي|المكيف|كنت على ستة عشر وهو داخل من خمسين|صاحبها ينفخ في الشوربة وهو لابسها|تحمل منديلها معها دائماً|تُرفع قضية على الصيف
الساعة|التقدم عشر دقائق من باب الحرص|مقارنة بينها وبين ساعة المسجد|صاحبها: خوفتيني~الساعة: لولاي ما طلعت بدري ولا مرة|المنبه|اتفقنا ما أعلمه، كان لمصلحته|صاحبها قدمها بنفسه ثم صار يطرح العشر في باله|تعود للتوقيت الرسمي علناً|تُعين مستشارة انضباط
الساعة|التوقف أثناء المحاضرة المملة|طلاب يقسمون أن العقرب لا يتحرك من ساعة|طالب: تحركي~الساعة: أنا أمشي، أنتم اللي واقفين|الكرسي|صريت من كثر ما تقلب علي|الدكتور فعلاً زاد المحاضرة وما قال|تسرّع الساعة عقربها في الملل|تُحال المحاضرة للاختصار
كوب القهوة|الانسكاب على لابتوب فيه المشروع|كيبورد تفوح منه رائحة هيل|صاحبه: المشروع!~الكوب: أنت حطيتني على الطرف|المقص|شفته يتكلم بيديه بحماس زايد|المشروع ما انحفظ من ثلاثة أيام أصلاً|يُستبدل الكوب بكوب أطفال بغطاء|يُدان زر الحفظ المهجور
كوب القهوة|إدمان موظف حتى الكوب العاشر|عشرة أكواب مصفوفة على مكتبه|الموظف: آخر واحد~الكوب: قلتها من سبعة|دفتر الملاحظات|خطه صار يرتجف من بعد الرابع|المدير هو من يعبيه بدون ما يطلب|يُخفف الكوب بالحليب إجبارياً|يُكرّم الكوب بوصفه الموظف الأنشط
الثلج|الذوبان قبل وصول الضيوف|كيس كان مليان وصار بركة|المضيف: اصبر شوي~الثلج: أربعين درجة وتقول اصبر|السيارة|خلاه عندي وراح يسولف عند البقالة|المضيف حطه جنب الدلة عشان يشوفه|يتعهد الثلج بالثبات أو يعتذر|يمنح الثلج ترمساً مدى الحياة
الثلج|الالتصاق كتلة واحدة وقت العزيمة|كتلة بحجم طفل في الفريزر|المضيف: انفصلوا!~الثلج: إحنا عائلة|الثلاجة|سمعتهم يتفقون: يا كلنا يا ولا واحد|انقطعت الكهرباء ساعة ورجعت|يُفرق الثلج بالقوة أمام الحضور|يُعلن رمزاً للترابط الأسري
الراوتر|الفصل في آخر دقيقة من المباراة|شاشة تحميل لحظة الهدف|الجميع: لا!~الراوتر: ما استحملت التوتر|التلفزيون|تجمدت واللاعب رافع رجله|خمسة وثلاثين جهاز متصل منها غلاية ذكية|يوضع الراوتر في مكان مكشوف ويعتذر|يُغيّر الرمز ويُطرد الجيران
الراوتر|إعطاء الإشارة للحمام وحجبها عن الغرفة|خريطة تغطية عجيبة|صاحبه: ليش هناك؟~الراوتر: كل واحد وذوقه|الباب|كل ما انقفلت صرخ صاحب الغرفة من الشبكة|صاحب البيت خباه داخل الدولاب عشان الديكور|يُنقل للصالة معززاً|يُدان الديكور
التلفزيون|تشغيل نفسه منتصف الليل|صورة للعائلة متسلحة بالنعال|الأب: من هناك؟~التلفزيون: أنا بس، جاني تحديث|النعال|طرت في الظلام على ظنّ أنه حرامي|القط نام فوق الريموت|يُفصل من الفيش كل ليلة|يُدان القط ويعترف
التلفزيون|سؤال هل لا زلت تشاهد بنبرة لوم|الرسالة بعد الحلقة التاسعة|المشاهد: وش دخلك؟~التلفزيون: قلقان عليك|الكنبة|ما تحرك من فوقي من العصر|المشاهد نايم والمسلسل يشتغل لحاله|يُمنع التلفزيون من التدخل في الخصوصيات|يُمنح رخصة مستشار أسري
المكنسة|ابتلاع قطعة اللغز الأخيرة|لغز من ألف قطعة ناقص وحدة|الولد: رجعيها~المكنسة: أنا أكنس، ما أفرز|السلم|القطعة طاحت من فوق قبل الكنس بيوم|القطعة كانت في جيب الأب من البداية|تفتح المكنسة كيسها أمام الحضور|تُبرأ ويُفتش جيب كل شخص
المكنسة|التظاهر بالعطل يوم التنظيف|اشتغلت فوراً لما جاء العامل|صاحبها: كنتِ خربانة~المكنسة: رجعت لي العافية|الفيش|ما أحد دخلني في الجدار أصلاً|صاحبها ضغط الزر بنصف نية|إضافة ساعات تنظيف تعويضية|تحصل على تقرير طبي معتمد
الخلاط|إيقاظ الحي كاملاً لعمل عصير|شكوى موقعة من سبعة جيران|صاحبه: شوي بس~الخلاط: أنا ما أعرف الشوي|الباب|الجيران دقوا علي يحسبونه ورشة|كان فيه تمر بنواه|يُركب له كاتم صوت من بطانية|يُوزع العصير على الجيران تعويضاً
الخلاط|رش العصير على السقف|سقف منقط بلون المانجو|صاحبه: ليه؟!~الخلاط: أنت شغلتني قبل الغطا|الميزان|طارت المانجو من فوقي وأنا أوزن السكر|الغطاء كان على رأس الطفل يلعب به|ينظف الخلاط السقف بنفسه|يُدان الغطاء بالهروب من الخدمة
الغلاية|الغليان ثم البرود قبل أن يتذكرها أحد|سجل بخمس غليات متتالية|صاحبها: نسيت~الغلاية: خامس مرة أسخن لك ولا شكرت|كوب القهوة|انتظرت فيها لين يبست|صاحبها انشغل يصور الكوب الفاضي|تُزود الغلاية بصوت ينادي بالاسم|يعتذر صاحبها ببيت شعر من تأليفه
الغلاية|نفث البخار على وجه فضولي|نظارة مغبشة ووجه محمر|هو: بس كنت أشوف~الغلاية: وأنا بس كنت أغلي|النظارة|ما شفت شي من بعدها|فتح الغطاء وقال بقى شوي؟|تُعلق لافتة: ممنوع التطفل|يُمنع من المطبخ إلا بمرافق
السيارة|إضاءة لمبة غامضة قبل السفر بساعة|لمبة صفراء شكلها إبريق|صاحبها: وش تبين؟~السيارة: اهتمام|المفتاح|قبل ما يدورني قالت له: مو طالعين|غطاء البنزين مفتوح فقط|تُلزم السيارة بلمبات عليها شرح|يُمنح لها غيار زيت كانت تستحقه
السيارة|تشغيل أغنية محرجة بأعلى صوت أمام الناس|إشارة مرور كاملة تلتفت|صاحبها: اقفلي!~السيارة: آخر شي سمعته أنت|الجوال|البلوتوث اتصل من نفسه وكان على أنشودة أطفال|صاحبها يغني معها لين انتبه للناس|تقتصر على أخبار الطقس أسبوعاً|يُلزم صاحبها بإكمال الأغنية
عربة التسوق|الانحراف يساراً دائماً|عشرون علبة طاحت من رف واحد|المتسوق: عدلي~العربة: عندي رأي مختلف|الثلج|دخلت فيني العربة وأنا بريء في الكيس|عجلة فيها علكة من سنة|تعاد رخصة قيادتها|تُمنح مساراً خاصاً يسارياً
عربة التسوق|التسبب في شراء أشياء خارج القائمة|فاتورة فيها خيمة ومكينة فشار|الزوج: جينا ناخذ خبز~العربة: الفراغ فيني يزعجني|الفاتورة|طلعت طولي مترين بسبب رغيف|الزوج جاء جائعاً|تُستبدل بسلة صغيرة وصارمة|يُمنع المتسوق من الدخول قبل الغداء
الحقيبة|إخفاء الجواز في جيب سري يوم الرحلة|صورة لها مقلوبة في صالة المطار|المسافر: الجواز!~الحقيبة: في المكان الآمن اللي قلت عليه|النظارة|حطه وقال كذا مستحيل أنساه|الجواز كان في يد المسافر طول الوقت|تُفتح جيوبها كلها في جلسة علنية|تُبرأ مع قبلة على السحاب
الحقيبة|الزيادة أربع كيلو عن الوزن في العودة|ميزان المطار يصرخ|المسافر: رحتِ خفيفة~الحقيبة: ورجعت بهدايا أربعين قريب|الميزان|أنا رقم، والرقم ما يجامل|أمه دست فيها تمر وهو نايم|ترتدي الحقيبة حمية غذائية|يوزع التمر على المحكمة فوراً
السماعة|التشابك في الجيب بعقدة مستحيلة|صورة لعقدة درسها مهندسان|صاحبها: من ربطك؟~السماعة: قضيت وقتي|المفتاح|جلسنا في الجيب وصارت تلف علي|صاحبها يكورها ويرميها كل مرة|دورة يوغا للفك|تُعرض العقدة في متحف
السماعة|الفصل وإسماع الفصل كله مقطعاً مضحكاً|ثلاثون طالباً ودكتور يلتفتون|الطالب: كنتِ متصلة!~السماعة: البطارية لها حدود|الكرسي|حاول يغطي الصوت بجسمه|الطالب ما شحنها من أسبوع|تعلن نسبة بطاريتها بصوت مسموع|يُلزم الطالب بشرح المقطع للدكتور
المروحة|تطيير أوراق المعاملة قبل التوقيع|ممر مليء بالأوراق|الموظف: وقفي~المروحة: أنا أدور، ما أقرأ|الطابعة|طبعتها بعد تعب وطارت بثانية|الموظف رفع السرعة على ثلاثة بنفسه|تقتصر على السرعة واحد|تُدان المعاملة لأنها خفيفة
المروحة|إصدار طقطقة تعد الليالي|تسجيل: طق كل ثانيتين حتى الفجر|النائم: اسكتي~المروحة: أعد معك الخرفان|المصباح|طفوني وظل الصوت لحاله|غطاء شبكها مربوط بخيط عيد ميلاد قديم|تدخل الصيانة فوراً|يحصل على لقب عازفة الإيقاع
المصباح|الاحتراق عند دخول الضيوف تحديداً|المجلس مظلم والقهوة مسكوبة|المضيف: الحين؟~المصباح: استحيت|المبخرة|كنت المصدر الوحيد للنور وخافوا|المضيف يشغل ويطفي عشان يستعرض|يُعين بديل احتياطي خلفه|يُمنح إجازة خجل
المصباح|جذب كل حشرة في الحي|سرب يرفع لافتة شكر|الأهل: طفه~المصباح: ناس تحبني|الباب|كل ما فتحوني دخلوا زرافات|نُسي مولعاً والباب مفتوح ليلتين|يتحول للضوء الأصفر|يُعين رئيساً لنادي الفراشات
فرشة الأسنان|ادعاء أنها استخدمت وهي ناشفة|فحص رطوبة: صفر|الولد: فرشت~الفرشة: أنا آخر مرة شفت موية الخميس|المرآة|فتح الموية وطالع نفسه وطلع|المعجون مختوم بغلافه|تشهد الفرشة يومياً للأم|يُكافأ الولد على التمثيل ثم يفرش
فرشة الأسنان|السقوط على الأرض ليلة العزيمة|صورة لها بشعيرات منكوشة|صاحبها: كيف طحتي؟~الفرشة: قلت أجرب السباحة الحرة|المقص|سمعتها تقفز ولا أحد دفعها|صاحبها يحطها واقفة على طرف المغسلة|تحصل على كأس خاص بقاع ثقيل|تُحال للتقاعد بمرتبة الشرف
المقص|الاختفاء يوم فتح الطرود|طرد مفتوح بمفتاح بشكل مأساوي|صاحبه: وينك؟~المقص: في المطبخ من يوم قصيت الدجاج|التمرة|شفته يقص كيساً ويتركه مكانه|في البيت سبعة مقصات كلها في درج واحد لا يعرفه أحد|يُربط بخيط في مكانه|يُكشف الدرج السري للعموم
المقص|قص غرة طفل بشكل هندسي غريب|صورة المدرسة السنوية|الأم: من سوى كذا؟~المقص: كنت أنفذ تعليمات مهندس عمره أربع|المرآة|قال أبي أصير مدير ثم قص|الأب ساعده عشان تصير متساوية فزادت|يُحفظ المقص في خزنة|يُمنح الطفل رخصة حلاق تحت التدريب
دفتر الملاحظات|إخفاء قائمة المشتريات عند باب السوق|صفحة ممزقة عليها أثر الطلبات|صاحبه: كنت كاتب!~الدفتر: كتبت وخليتني على الطاولة|الفاتورة|رجع بشوكولاتة وبدون حليب|خطه لا يقرأ حتى لو كانت معه|يتحول الدفتر إلى سبورة على الجبهة|يأخذ صاحبه دورة خط
دفتر الملاحظات|كشف رسمة للمدير أثناء الاجتماع|المدير مرسوماً بشنب ضخم|المدير: هذا أنا؟~الدفتر: الشنب ما هو من اختياري|القلم|رسمت اللي أمرني فيه وأنا مكره|المدير أعجبته الرسمة وطلبها إطاراً|تُمزق الصفحة في حفل رسمي|يُعين الرسام في قسم التصميم
الفاتورة|الظهور برقم يوقف القلب|فاتورة كهرباء بطول الممر|الأب: من مشغل كل شي؟~الفاتورة: أنا بس أنقل الأخبار|المكيف|اشتغلت ثلاثين يوماً بلا إجازة ولا أحد سأل|سخان الملحق شغال من الشتاء الماضي|تُقسط الفاتورة على شكل قصيدة|يُدان السخان غيابياً
الفاتورة|الاختفاء يوم إرجاع القطعة|كيس كامل بدون ورقة|المشتري: كانت هنا~الفاتورة: كنت، ثم غسلتني في الجيب|الغسالة|لفيت معها حتى صارت عجينة|القطعة أصلاً عليها تخفيض لا يرجع|تُكتب الفاتورة على قماش|يلبس المشتري القطعة غصب
الكعكة|النقصان قطعة قبل وصول صاحب العيد|أثر شوكة وفتات يقود للغرفة|الأم: مين أكل؟~الكعكة: ما أقدر أقول، وعدني بشمعة|الثلاجة|فتح الباب شخص بيجامته عليها ديناصور|صاحب العيد نفسه ذاقها خوفاً من التسمم|تُحرس الكعكة بقفل|يغني المتهم الحقيقي وحده بصوت عالٍ
الكعكة|الميلان على السيارة عند أول مطب|برج من ثلاثة أدوار صار دوراً ونصف|السائق: اثبتي~الكعكة: أنت ما هديت|السيارة|المطب جاني فجأة وأنا عندي مكالمة|كانت موضوعة فوق الغترة على المقعد|تُنقل الكعكة بموكب رسمي|تُعتمد موضة الكيك المائل
البيتزا|حرق فم كل من استعجل|لسان أحمر وجبنة ممتدة متراً|الآكل: حارة!~البيتزا: لي دقيقة طالعة من النار|الميكرويف|ما دخلت عندي، جاية من الفرن رأساً|حذره المندوب ثلاث مرات|تضع البيتزا لافتة تحذير بالزيتون|يأكل المتهور بالشوكة أسبوعاً
البيتزا|الوصول ناقصة قطعة|علبة فيها سبع من ثمان|الزبون: وين الثامنة؟~البيتزا: المندوب كان جوعان معنوياً|الحقيبة|سمعت مضغاً عند الإشارة|الزبون فتحها في المصعد ونسي|يوقع المندوب تعهداً على الجبن|تُقسم من الآن على سبع رسمياً
التمرة|إقناع صاحبها أنها الأخيرة ست مرات|ست نوى على الطرف|هو: آخر وحدة~التمرة: أختي تقول نفس الكلام|الدلة|كل فنجال يقول معه وحدة|العلبة تعبى من ورا ظهره|توزع التمرات بتذاكر|تُعلن التمرة غير مسؤولة عن الإرادة
التمرة|إخفاء نواتها في صحن الضيف المجاور|صحن رجل لم يأكل فيه سبع نوى|الضيف: مو أنا!~التمرة: النوى يروح وين ما يودونه|المبخرة|الدخان غطى عملية التهريب|جاره على اليمين هو المهرب|كل نوى يسجل باسم صاحبه|يُرد اعتبار المظلوم بصحن جديد
الدلة|التنقيط على السجادة الجديدة|خط قهوة من الباب للصدر|المضيف: على السجادة؟~الدلة: بزري مال علي|النعال|دست على البقعة وطبعتها في البيت كله|الولد يصب وعينه على الجوال|تلبس الدلة مريلة|تُغير السجادة إلى لون القهوة
الدلة|الفراغ عند أكبر ضيف|فنجال ممدود ودلة ناشفة|المضيف: املي~الدلة: أنا وعاء مو بئر|كوب القهوة|رأيت الشباب يشربونها كلها قبل وصوله|ما أحد سوى قهوة، الدلة للزينة من العصر|يلزم وجود دلة احتياط|تُدان فئة الشباب
المبخرة|إطلاق إنذار الحريق في الفندق|مئتا نزيل بملابس النوم في الشارع|الإدارة: وش هذا؟~المبخرة: تطييب لا أكثر|المصعد|وقفت خدمتي والكل نزل بالدرج يتبخر|وضع فيها ربع كيلو عود دفعة وحدة|تعمل في الهواء الطلق فقط|يُبخّر النزلاء اعتذاراً
المبخرة|المرور على ضيف مرتين وتخطي آخر|كاميرا المجلس تثبت المحاباة|الضيف: وأنا؟~المبخرة: الجمرة طفت عندك|الوسادة|هو كان متكي ونايم لما مرت|المضيف يزعل منه من العزيمة الماضية|تمر المبخرة بالترتيب مع رقم|يُعوض الضيف بقنينة عطر
النعال|الهروب من باب المسجد مع قدم غريبة|صورة لفردتين من لونين|صاحبه: ليش رحت معه؟~النعال: ناداني بحنان|الباب|طلعوا سوا كأنهم أصحاب من سنين|صاحبه لبس نعال غيره أولاً|يكتب عليه اسم العائلة بخط كبير|يقام حفل تبادل رسمي
النعال|الانقلاب على وجهه لإثارة قلق الجدة|صورة له مقلوباً وسط الصالة|الجدة: عدلوه!~النعال: كنت أتشمس|المكنسة|دفعته بطرفي بالغلط وأنا أنظف|الأحفاد يقلبونه عمداً ليشوفوا رد الجدة|يتعلم النعال الوقوف على نفسه|يجلس الأحفاد جنب الجدة ساعة
الغترة|رفض التضبيط قبل الصورة العائلية بدقيقة|أربعون محاولة أمام المرآة|صاحبها: اثبتي~الغترة: أنت ما نشيتني|المروحة|كل ما ضبطها مر علي وطارت|المصور تأخر ساعة وهو ما يدري|تُنشى حتى تقف وحدها|تُعتمد الميلة موضة رسمية
الغترة|خطف الأنظار في العزيمة وسرقة المديح من العريس|عشرة ضيوف يسألون عنها|العريس: الليلة ليلتي~الغترة: ما أقدر أطفي جمالي|المرآة|وقف عندي نص ساعة يضبط الكبكة|العريس هو اللي أهداها له|يُمنع الأبيض الناصع قرب العرسان|تُزف الغترة مع العريس
القفل|نسيان رقمه السري بعد تغييره|دولاب مغلق وصاحبه يجرب تاريخ ميلاده|صاحبه: افتح~القفل: قل الرقم، أنا ما أجامل|دفتر الملاحظات|كتب الرقم فيني ثم قفل علي جوا|الرقم 0000 طول الوقت|يقبل القفل تلميحاً واحداً باليوم|يُوشم الرقم على المفتاح
القفل|التظاهر بالإقفال والبقاء مفتوحاً|حديقة دخلها خروف الجيران|صاحبه: قفلتك~القفل: سمعت طق وما حصل تك|السلم|الخروف طلع علي وشاف البيت كله|صاحبه قفله على الهواء وهو مستعجل|يُلزم بصوت تك واضح|يُعين الخروف حارساً
الميزان|إظهار رقم صادم صباح الإثنين|قراءة تزيد ثلاثة كيلو بعد العزيمة|هو: غلطان~الميزان: الكبسة تقول غير كذا|البطانية|كان ملفوف فيني لما وقف عليه|الميزان على سجادة ناعمة|يُمنع من الكلام بعد العزائم|يحصل على لقب الصادق الأمين
الميزان|المجاملة وإنقاص خمسة كيلو|وزنان مختلفان في دقيقة واحدة|هي: أحبك~الميزان: وأنا أحب أشوفك مبسوطة|المرآة|اتفقنا نرفع المعنويات|بطاريته على وشك الموت|يُعاد ضبطه أمام خبير|يُمنح جائزة الدعم النفسي
البطانية|احتجاز صاحبها صباح العمل|رسالة: عندي ظرف.. والظرف دافئ|هو: خليني أقوم~البطانية: برا برد، فكر زين|المكيف|أنا وهي متفقين من زمان|المدير نفسه ما داوم من بطانيته|تطوى إجبارياً مع أول رنة|تُعتمد عذراً رسمياً في الشتاء
البطانية|الهجرة إلى الطرف الآخر من السرير ليلاً|نصف مغطى ونصف متجمد|هو: سحبتيها~هي: البطانية تمشي لحالها|الوسادة|شفت رجل تسحب وهي نايمة وتنكر|القط كان يسحبها من تحت|يُشترى لكل طرف بطانية|يُحكم على القط بالنوم في سلته
السلم|إخفاء الدرجة الأخيرة في الظلام|رجل تهبط في الفراغ ووجه مذعور|هو: كم درجة أنت؟~السلم: ثلاثطعش من يوم انبنيت|المصباح|كنت مطفي لأن ما أحد بدلني|كان ينزل وهو يقرأ الجوال|تضاء الدرجة الأخيرة بنيون|يعد صاحب البيت الدرج بصوت عالٍ
السلم|استقبال كل الأغراض التي لا يريد أحد رفعها|درج عليه ملابس وكتب ولعبة وصحن|الأم: مين يطلعها؟~السلم: أنا ممر مو مستودع|المكنسة|مررت ثلاث مرات وكلهم يتخطونها|كل فرد يعتقد أنها أغراض غيره|يُفرض حمل غرض مع كل صعود|يُعلن السلم متحف العائلة`.split('\n').map(l=>{const[who,charge,ev,chat,witness,testimony,twist,guilty,innocent]=l.split('|');return{who,charge,ev,chat:chat.split('~'),witness,testimony,twist,guilty,innocent}});

const Court={
 setup(){view(`${appBar('محكمة الأشياء')}<div class="court-setup">
  <div class="desk-title"><h1>محكمة الأشياء</h1><p>جلسة علنية للبت في جرائم الأغراض المنزلية</p></div>
  <section class="folder"><h2>كشف الحضور <small>من 3 إلى 15</small></h2><div class="names" id="nm"></div></section>
  <section class="folder"><h2>ملف الجلسة</h2>
   ${Setup.seg('عدد القضايا','rounds',[[1,'1'],[3,'3'],[5,'5'],[7,'7']],3)}
   ${Setup.seg('مدة المرافعة','dur',[[30,'30 ث'],[60,'60 ث'],[90,'90 ث']],60)}
   ${Setup.av()}</section>
  <button class="btn gavel-btn">افتحوا المحكمة</button></div>`,'g-court');
  wireTop();const names=Setup.names($('#nm'),'court',3,15,'لاعب');Setup.wire($('#app'));Setup.wireAv($('#app'));
  on('.gavel-btn',()=>{const n=names();Snd.fx('gavel');this.s={players:shuffle(n),rounds:+$('#rounds').dataset.v,dur:+$('#dur').dataset.v,r:0,pts:{},stats:{}};
   n.forEach(p=>this.s.stats[p]={scores:[],wins:0,law:[],judge:[],obj:0,creative:0});this.s.cases=fresh('cases',CASES,this.s.rounds);Snd.music('court');this.round()})},
 roles(){const p=this.s.players,n=p.length,at=k=>p[(this.s.r+k)%n];const r={judge:at(0),pros:at(1),def:at(2),witness:n>3?at(3):null};r.jury=p.filter(x=>x!==r.judge&&x!==r.pros&&x!==r.def);return r},
 round(){const c=CASES[this.s.cases[this.s.r]],ro=this.roles();this.c=c;this.ro=ro;this.objs={pros:2,def:2};
  const row=(t,v,h)=>v?`<li><b>${t}</b><span>${esc(v)}</span><small>${h}</small></li>`:'';
  view(`${appBar('محكمة الأشياء')}<div class="docket"><p>القضية ${this.s.r+1} من ${this.s.rounds}</p><div class="exhibit">${objSVG(c.who)}</div><h2>الشعب ضد ${c.who}</h2><p class="charge">${c.charge}</p>
   <ul>${row('القاضي',ro.judge,'يدير الجلسة ويحكم')}${row('المدعي',ro.pros,'يثبت التهمة')}${row('الدفاع',ro.def,'يبرّئ المتهم')}${row('الشاهد',ro.witness,'يتقمص '+c.witness)}${row('المحلفون',ro.jury.join('، '),'يصوتون')}</ul>
   <button class="btn main">إلى القاعة</button></div>`,'g-court');wireTop();on('.btn',()=>this.hall())},
 hall(){const c=this.c,ro=this.ro;view(`${appBar('القضية '+(this.s.r+1))}<div class="hall"><div id="st"></div>
   <div class="console"><div class="phase"></div><div class="clock"></div><p class="script"></p><div class="objbar"></div><div class="actions"></div></div></div>`,'g-court');wireTop();
  const st=this.st=new Stage($('#st'),null);st.setEnv(null,this.room());
  const pick=shuffle(CHARS.filter(x=>x.sp!=='k'));
  this.judge=st.actor(pick[0],500,{y:250,s:.8});this.pros=st.actor(pick[1],255,{y:470,s:.95});this.def=st.actor(pick[2],745,{y:470,s:.95,face:-1});
  this.jurors=ro.jury.slice(0,5).map((_,i)=>st.actor(pick[3+i],40+i*46,{y:262-(i%2)*6,s:.45}));
  [this.judge,...this.jurors].forEach(a=>a.do('idle'));
  st.layer.insertAdjacentHTML('beforeend',`<g class="bench">${R(400,205,200,100,'#6b3f26',8)}${R(388,196,224,18,'#c9974f',4)}${R(430,230,140,56,'#54301d',6)}${C(500,258,16,'#e3b66d')}
    ${R(10,222,250,40,"#4d2c1c",8)}${R(10,216,250,12,"#c9974f",3)}
    ${R(188,405,140,80,'#5a331f',8)}${R(180,396,156,14,'#c9974f',4)}${R(672,405,140,80,'#5a331f',8)}${R(664,396,156,14,'#c9974f',4)}
    ${R(215,380,44,18,'#f1e3bd',2)}${R(734,382,50,16,'#d9483b',2)}</g>`);
  this.gavel=st.prop(R(-6,-4,44,8,'#c9974f',4)+R(-22,-14,20,28,'#8a5a32',5),545,196);this.phases()},
 room(){const col=x=>R(x-26,-60,52,500,'#d9c8a2',4)+R(x-38,40,76,22,'#e3b66d',4)+R(x-38,330,76,24,'#e3b66d',4)+P(`M${x-10} 66v258 M${x+10} 66v258`,'none','#b9a57d',4);
  return`<rect x="-200" y="-100" width="1400" height="760" fill="#241238"/><g class="far">${[140,330,670,860].map(x=>P(`M${x-60} 330V130q60 -90 120 0V330Z`,'#3a1f5c')+P(`M${x} 70V330 M${x-60} 190h120`,'none','#241238',6)).join('')}
  ${P('M500 26l20 30h-40Z M440 66h120','#e3b66d','#e3b66d',5)}${C(500,100,30,'none','stroke="#e3b66d" stroke-width="5"')}</g>
  <g class="mid">${col(120)}${col(880)}<path d="M-200 -100H1200V20Q1000 90 820 20Q660 90 500 20Q340 90 180 20Q0 90 -200 20Z" fill="#5b1f45"/></g>
  <rect x="-200" y="340" width="1400" height="340" fill="#6b4128"/>${[370,410,460,520].map(y=>`<path d="M-200 ${y}h1400" stroke="#57331f" stroke-width="3"/>`).join('')}
  <path d="M430 340L360 640H640L570 340Z" fill="#6b1f3f"/><g class="actors"></g><g class="front">${[-40,1040].map(x=>R(x-80,430,160,200,'#2a1508',10)).join('')}</g>
  <path class="spotlight" d="M460 -100h80L660 560H340Z" fill="#ffe9b0" opacity="0"/><rect x="-200" y="-100" width="1400" height="760" fill="url(#vg)"/>`},
 ui(o){const st=this.st;$('.phase').textContent=o.phase;$('.script').textContent=o.text||'';$('.clock').textContent='';this.timer?.stop();this.timer=o.time?countdown($('.clock'),o.time):null;
  const ob=$('.objbar');ob.innerHTML=(o.object||[]).map(s=>`<button class="objbtn" data-s="${s}" ${this.objs[s]?'':'disabled'}>اعتراض! <small>${s==='pros'?'المدعي':'الدفاع'} · ${this.objs[s]}</small></button>`).join('');on('[data-s]',b=>this.objection(b.dataset.s),ob);
  const a=$('.actions');a.innerHTML=(o.btns||[['التالي',o.next]]).map((b,i)=>`<button class="btn ${i?'':'main'}" data-i="${i}">${b[0]}</button>`).join('');on('[data-i]',b=>{const f=(o.btns||[['',o.next]])[+b.dataset.i][1];f()},a)},
 focus(who){const x={judge:500,pros:300,def:700,mid:500,jury:240}[who],y=who==='judge'||who==='jury';this.st.camera(x,who==='mid'?1:1.35,.8).then(()=>{});if(y&&CFG.motion)this.st.tween(.8,k=>this.st.cam.y=this.st.cam.y+(230-this.st.cam.y)*k*.3)},
 bang(){this.gavel.g.setAttribute('transform',`translate(545 196) rotate(-50)`);this.st.wait(.18).then(()=>{this.gavel.place(545,196);Snd.fx('gavel');this.st.shake()})},
 phases(){const c=this.c,ro=this.ro,st=this.st,d=this.s.dur,J=()=>esc(ro.judge);let i=0;const next=()=>{this.step=next;list[i++]()};
  const speak=(who,phase,text,side)=>()=>{this.focus(who);this[who].do('talk');(who==='pros'?this.def:this.pros).do('think');this.ui({phase,text,time:d,object:[side],next:()=>{this[who].do('idle');next()}})};
  const show=(html,snd)=>{st.title(html,'evidence');Snd.fx(snd||'stamp');st.shake()};
  const list=[
  ()=>{this.focus('mid');st.title('<h2>محكمة!</h2>','big');this.bang();this.ui({phase:'افتتاح المحكمة',text:`${ro.judge} يعلن بدء الجلسة، والجميع يقف احتراماً.`,next})},
  ()=>{st.title('');const g=st.prop(`<g transform="scale(.75)">${OBJ[c.who]}</g>`,1080,420);this.defn=g;st.move(g,500,420,1.4);Snd.fx('boing');this.ui({phase:'دخول المتهم',text:`يدخل ${c.who} مقيداً بنظرات الاتهام.`,next})},
  ()=>{this.focus('judge');this.judge.do('talk');st.title(`<small>لائحة الاتهام</small><h3>${c.who}</h3><p>${c.charge}</p>`,'paper');Snd.fx('stamp');this.ui({phase:'قراءة التهمة',text:`${ro.judge}، اقرأ التهمة بصوت مهيب.`,next:()=>{st.title('');this.judge.do('idle');next()}})},
  speak('pros','مرافعة المدعي',`${ro.pros}: أثبت أن ${c.who} مذنب في «${c.charge}». صف الضرر، واسأل المتهم أين كان.`,'def'),
  speak('def','مرافعة الدفاع',`${ro.def}: ابحث عن المذنب الحقيقي. ظروف مخففة، سوء فهم، أو صاحب لا يعترف.`,'pros'),
  ()=>{this.focus('mid');show(`<small>الدليل أ</small><div class="photo">${objSVG(c.who)}</div><p>${c.ev}</p>`,'shutter');this.ui({phase:'كشف الأدلة الأولى',text:'الدليل الأول على الطاولة. للطرفين حق الاعتراض.',object:['pros','def'],next})},
  ()=>{show(`<small>الدليل ب: سجل محادثة</small><div class="chat">${c.chat.map((m,k)=>`<p class="m${k%2}" style="animation-delay:${k*.9}s">${m}</p>`).join('')}</div>`,'pop');this.ui({phase:'الاعتراضات',text:'هل المحادثة مزورة؟ مجتزأة؟ الآن وقت الاعتراض.',object:['pros','def'],next})},
  ()=>{st.title('');this.focus('mid');Snd.fx('drum');show('<h2>شاهد مفاجئ</h2>','whoosh');st.wait(1.4).then(()=>{st.title('');const w=st.prop(`<g transform="scale(.6)">${OBJ[c.witness]}</g>`,-80,430);this.wit=w;st.move(w,380,430,1)});
   this.ui({phase:'شهادة '+c.witness,text:`${ro.witness||ro.judge} بصوت ${c.witness}: «${c.testimony}». أضف من خيالك وأجب عن سؤال من كل طرف.`,time:d,object:['pros','def'],next})},
  ()=>{this.focus('mid');const owner=st.actor(rnd(CHARS),-60,{y:545,s:.8});owner.emote('shock');show(`<small>إعادة تمثيل الحادثة</small><p>${c.twist}</p>`,'rewind');st.host.classList.add('sepia');
    owner.go(360,'run').then(()=>{owner.do('surprise');this.defn&&st.move(this.defn,520,380,.8).then(()=>st.move(this.defn,500,420,.6))});
    this.ui({phase:'مفاجأة القضية',text:'معلومة جديدة تقلب الموازين. على الطرفين تعديل الحجة.',next:()=>{st.host.classList.remove('sepia');owner.g.remove();st.actors=st.actors.filter(a=>a!==owner);st.title('');next()}})},
  speak('pros','المرافعة الأخيرة: المدعي',`${ro.pros}: جملة أخيرة تهز القاعة، وخذ المفاجأة بالحسبان.`,'def'),
  speak('def','المرافعة الأخيرة: الدفاع',`${ro.def}: كلمة أخيرة تنقذ ${c.who}.`,'pros'),
  ()=>{this.jurors.forEach(a=>a.do('think'));this.vote()}];next()},
 objection(side){if(!this.objs[side])return;this.objs[side]--;const st=this.st,a=this[side],ro=this.ro,who=side==='pros'?ro.pros:ro.def;
  const prev={phase:$('.phase').textContent,text:$('.script').textContent,clock:$('.clock').textContent,html:$('.console').innerHTML};this.timer?.pause(true);Snd.fx('objection');this.focus(side);a.do('surprise').emote('angry');st.shake();st.flash();st.title('<h2>اعتراض!</h2>','objection');
  const console_=$('.console'),kids=[...console_.children];kids.forEach(k=>k.hidden=true);const box=document.createElement('div');box.className='objbox';console_.appendChild(box);
  box.innerHTML=`<div class="phase">${esc(who)}: اشرح اعتراضك</div><div class="clock"></div><p class="script">ثم يقرر القاضي ${esc(ro.judge)}.</p><div class="actions"><button class="btn ok">مقبول</button><button class="btn no">مرفوض</button></div>`;
  const t=countdown($('.clock',box),20);st.wait(1.2).then(()=>st.title(''));
  const end=ok=>{t.stop();box.remove();kids.forEach(k=>k.hidden=false);this.bang();st.title(`<h2>${ok?'الاعتراض مقبول':'الاعتراض مرفوض'}</h2>`,ok?'ok':'no');if(ok)this.s.stats[who].obj++;a.do('idle').emote(ok?'smug':'sad');st.wait(1.4).then(()=>st.title(''));this.timer?.pause(false);
   const b=$(`.objbar [data-s="${side}"]`);if(b){$('small',b).textContent=(side==='pros'?'المدعي':'الدفاع')+' · '+this.objs[side];b.disabled=!this.objs[side]}};
  on('.ok',()=>end(true),box);on('.no',()=>end(false),box)},
 vote(){const ro=this.ro,voters=ro.jury.length?ro.jury:[ro.judge];
  ballot(voters,'من كان أكثر إقناعاً؟',[{t:'المدعي: '+ro.pros,owner:ro.pros},{t:'الدفاع: '+ro.def,owner:ro.def}],t=>{
   const after=win=>this.stars(win,t);if(t[0]===t[1])return pass(ro.judge,'تعادل المحلفون. صوتك يحسم القضية.',()=>ballot([ro.judge],'من يكسب؟',[{t:'المدعي'},{t:'الدفاع'}],u=>after(u[0]?'pros':'def'),'g-court'));after(t[0]>t[1]?'pros':'def')},'g-court')},
 /* peer ratings keep every role scored on the same 0..3 scale */
 stars(win,t){const ro=this.ro,S=this.s.stats,total=(t[0]+t[1])||1;const done={};
  const ask=(rater,q,key,next)=>{view(`<div class="ballot"><p>صوت ${esc(rater)}</p><h2>${q}</h2>${[1,2,3].map(v=>`<button class="opt" data-v="${v}">${['مقبول','قوي','أسطوري'][v-1]}</button>`).join('')}</div>`,'g-court');on('.opt',b=>{done[key]=+b.dataset.v;next()})};
  const finish=creative=>{const lp=t[0]/total*3,ld=t[1]/total*3;S[ro.pros].scores.push(lp);S[ro.pros].law.push(lp);S[ro.def].scores.push(ld);S[ro.def].law.push(ld);S[ro[win]].wins++;S[ro[creative]].creative++;
   const j=(done.jp+done.jd)/2;S[ro.judge].scores.push(j);S[ro.judge].judge.push(j);if(ro.witness)S[ro.witness].scores.push(done.w);this.verdict(win)};
  const creative=()=>{view(`<div class="ballot"><p>${esc(ro.judge)}</p><h2>صاحب أبدع حجة في هذه القضية؟</h2><button class="opt" data-v="pros">${esc(ro.pros)}</button><button class="opt" data-v="def">${esc(ro.def)}</button></div>`,'g-court');on('.opt',b=>finish(b.dataset.v))};
  const wit=()=>ro.witness?ask(ro.judge,`قيّم شهادة ${esc(ro.witness)}`,'w',creative):creative();
  pass(ro.pros,'قيّم أداء القاضي.',()=>ask(ro.pros,'كيف كان القاضي؟','jp',()=>pass(ro.def,'قيّم أداء القاضي.',()=>ask(ro.def,'كيف كان القاضي؟','jd',()=>pass(ro.judge,'تقييم الشاهد وأبدع حجة.',wit)))))},
 verdict(win){const c=this.c,g=win==='pros',last=this.s.r+1>=this.s.rounds;view(`${appBar('الحكم')}<div class="verdict ${g?'guilty':'clear'}"><div class="exhibit ${g?'':'happy'}">${objSVG(c.who)}</div><div class="seal">${g?'مسؤول':'بريء'}</div><h2>${g?c.guilty:c.innocent}</h2><p>${c.who} · ${c.charge}</p><button class="btn main">${last?'توزيع الجوائز':'القضية التالية'}</button></div>`,'g-court');wireTop();
  Snd.fx('drum');setTimeout(()=>{Snd.fx('gavel');Snd.fx(g?'sad':'tada')},800);on('.btn',()=>{if(last)return this.awards();this.s.r++;this.round()})},
 awards(){const S=this.s.stats,avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:-1;const best=f=>{const v=this.s.players.map(p=>[p,f(S[p])]);const m=Math.max(...v.map(x=>x[1]));return m>0?v.filter(x=>x[1]===m).map(x=>x[0]).join(' و '):null};
  const list=[['ملك المرافعات',best(s=>s.wins)],['المحامي الأسطوري',best(s=>avg(s.law))],['أقوى اعتراض',best(s=>s.obj)],['أفضل قاضٍ',best(s=>avg(s.judge))],['صاحب أكثر حجة إبداعاً',best(s=>s.creative)],['نجم المحكمة',best(s=>avg(s.scores))]].filter(a=>a[1]);
  Snd.fx('tada');view(`${appBar('ختام الجلسة')}<div class="honors"><h1>لائحة الشرف</h1>${list.map(([t,n],i)=>`<div class="honor" style="animation-delay:${i*.35}s"><span>${t}</span><b>${esc(n)}</b></div>`).join('')}<button class="btn main">جلسة جديدة</button></div>`,'g-court');wireTop();Snd.stopMusic();on('.btn',()=>this.setup())}
};

const ENDINGS=`دخل شخص اجتماعاً رسمياً وهو يحمل مظلة وسمكة ويرتدي خوذة دراجة
دخل مدير الشركة الاجتماع داخل عربة تسوق
استيقظ الحي على صوت مكيف يعزف الموسيقى
حضر طالب الاختبار ومعه قائمة مشتريات
وصلت كعكة عيد الميلاد على شكل فاتورة كهرباء
وجد موظف 31 كوب قهوة على مكتبه
دخل رجل إلى مطعم وهو يرتدي تاجاً ويحمل حقيبة سفر فارغة
وقف العريس في قاعة الزواج يبيع بطيخاً
نام حارس المتحف داخل خزانة العرض وعليه لافتة «أثر نادر»
هبطت طائرة ورقية ضخمة في غرفة المعيشة وعليها توقيع المدير
خرج الجد من البقالة وهو يقود رافعة
صار خروف الجيران رئيس لجنة الحي
قدّم الطباخ للضيوف صحناً فيه جهاز تحكم
وصل المصعد إلى السطح وفيه عشرة أشخاص بملابس السباحة
سلّم الموظف استقالته على ظهر بيتزا
أقام الأب مؤتمراً صحفياً بسبب ملعقة
ظهرت صورة القط على لوحة إعلانات المدينة كلها
عاد المسافر من رحلته بمئة نعال
وقفت سيارة الإسعاف أمام البيت لتسليم كبسة
دخلت المعلمة الفصل وهي ترتدي بدلة رائد فضاء
اشترت العائلة جملاً بالخطأ من تطبيق توصيل
تحولت قاعة الانتظار في المستشفى إلى سوق خضار
لبس كل موظفي البنك غترة حمراء ونظارة سباحة
وجد رجل نفسه نائماً في خيمة وسط الصالة
أعلن المخبز أنه لن يبيع الخبز إلا لمن يلقي قصيدة
سافر أبو فهد إلى اليابان ومعه دلة فقط
أقفل المطعم أبوابه لأن الملاعق اختفت كلها
حصل طفل على شهادة دكتوراه في ترتيب الجوارب
دخل المندوب من الشباك ومعه طلب عمره سنة
ظهر المذيع في النشرة وعلى رأسه قدر
صار باب المدرسة لا يفتح إلا بكلمة «بطاطس»
وقف طابور طويل أمام ثلاجة بيت عادي
ركب العروسان دباباً محملاً بالوسائد
استأجر موظف فرقة طبول ليطلب إجازة
وضع الجيران تمثالاً ذهبياً لمكنسة في الحديقة
عاد الصياد من البحر ومعه غسالة
لعب المديرون كرة القدم بحقيبة اللابتوب
وصلت دعوة زفاف للعائلة داخل بطيخة
قضى الحلاق يومه يقص شعر دمية بحجم سيارة
صلّح السباك التسريب بآلة عود
تم القبض على ببغاء يقلد صوت المدير ويمنح إجازات
نصب رجل خيمته في موقف المصعد
فتحت الأم الفرن فوجدت حذاء العيد
خرج المتسابق من الماراثون وهو يطبخ
أصبح سائق التاكسي لا يتكلم إلا بالفصحى
وجد رائد الفضاء علبة تمر على القمر باسمه
أهدى الزوج زوجته إشارة مرور
رفع المحامي دعوى على ظله
ظهرت نافورة قهوة وسط المكتب
وقف الموظف الجديد على الطاولة ممسكاً بإوزة
أُجّل الاختبار لأن السبورة هربت
دخل رجل الصيدلية يطلب كيلو جبن ويهدد بالبكاء
حضر الضيوف العزيمة وكل واحد معه كرسيه وبابه
صار فندق فخم يستقبل النزلاء بفوط على شكل ديناصور
نشر الأب إعلان «مطلوب» لآخر قطعة كيك
لبس المدرب زي دجاجة في نهائي البطولة
وصلت الحافلة المدرسية إلى المطار
وجد الجيران سيارتهم مغلفة بورق هدايا
استيقظ رجل ليجد نفسه عمدة قرية لا يعرفها
أصبح المجلس لا يدخله أحد إلا بتذكرة
قرأ خطيب الحفل قائمة غسيل كأنها معلقة
حمل الأب التلفزيون معه إلى العمل
أضربت القطط عن المواء أمام مكتب البلدية
رقص أمين المكتبة فوق الرفوف
خرج المريض من العيادة ومعه أرنب ووصفة طبخ
أعلنت السوبرماركت أن الليمون صار عملة رسمية
وقف شرطي المرور ينظم دخول الناس إلى المطبخ
تخرج الطالب وهو يرتدي لحافاً بدل البشت
أرسل المدير للموظفين خروفاً ومعه ملف إكسل
ظهر دب في محل العطور يبحث عن فاتورته
حوّل رجل سيارته إلى حوض سمك
أقامت العمارة حفل وداع لزر المصعد
دخلت العائلة المول وهي ترتدي خوذات بناء
انتهى الأمر ببائع الآيسكريم مديراً للمطار
سُمع أذان الديك من داخل خزنة البنك
وجدت العروس في باقتها مفك براغي ومخططاً سرياً
نام الفريق كله في الملعب تحت المرمى
جلس الغريب في صدر المجلس وأمر الجميع بالصمت
بنى الجار برجاً من علب المناديل يصل للسطح
أصبحت الجدة أشهر لاعبة إلكترونية في المدينة
طارت خيمة التخييم وفيها الغداء والعم
أعلن الفندق أن كل الغرف محجوزة لمخدة واحدة
ذهب موظف لمقابلة عمل ومعه طبل وكشاف
رُفع علم أبيض فوق غرفة المراهق
وصل ساعي البريد يحمل رسالة من ثلاجة
اشترى رجل محطة قطار لعبة فوصلت الحقيقية
خرج الخياط إلى الشارع يقيس أعمدة الإنارة
شوهد المحاسب يدفن آلة حاسبة في الصحراء
وزع الأب نسخاً من مفتاح البيت على ركاب الطائرة
امتلأ المسبح بالفشار قبل الافتتاح
وقف الطبيب يشرح للمريض بدمى القفازات
عاد الولد من البقالة بعد ثلاث سنوات ومعه الباقي
تحولت مباراة الحارة إلى مزاد علني
حضر وفد رسمي لافتتاح مقبس كهرباء
تزين المطعم كله باللون الوردي حداداً على سندويشة
أصبح البواب الوحيد الذي يعرف رمز الإنترنت في المدينة
دخلت نعامة الاجتماع وجلست على كرسي الرئيس
قدّم الشاب لوالده عقد إيجار لغرفته
ظهرت لافتة على الشاطئ: ممنوع السباحة بالبشت
تقاعد المنبه في حفل حضره الحي كله
ركبت الأسرة قطار الملاهي وهي تتعشى
خرج صاحب المغسلة يلبس ثياب كل الزبائن
أعلن العريف في الحفل فوز كرسي بجائزة أفضل موظف
وُجد كنز تحت كنبة المجلس وفيه ريموتات
سار المدير في الممر على لوح تزلج ومعه أوزة
استقبل المطار مسافراً داخل صندوق مانجو
غطى الثلج غرفة واحدة فقط في عز الصيف
صار الأخوان يتفاهمان عبر محامٍ
جاء السبّاك بفرقة إنقاذ لفتح علبة مخلل
ألقى ضيف خطبة وداع قبل أن يشرب القهوة
لبس تمثال الميدان نظارة وسماعة
وقف فيل لعبة ضخم يسد باب المدرسة
دفع رجل ثمن العشاء بالأغاني التي يهمهمها
اصطف الموظفون لأخذ صورة مع الطابعة بعد أن اشتغلت
فتح الأب محل فتاوى في أماكن المكيف
تسلم المتسابق جائزته وهو عالق في كرسي أطفال
أقفلت المدينة شارعاً رئيسياً لأجل سلحفاة
وصل الخطّاب ومعهم ثلاجة هدية ومندوب ضمان
ظهر الجار في التلفزيون يدّعي أنه اخترع الشاي
نام المذيع على الهواء وأكملت قطة النشرة
عُيّن الطفل مستشاراً مالياً للعائلة
دخل الغواص البنك ليسحب راتبه
وجدت المعلمة واجبها المنزلي محلولاً على جدار المدرسة
اشترك الجد في نادٍ رياضي ليرفع دلال القهوة
حمل أربعة رجال بطيخة واحدة على نقالة
قدم النادل الفاتورة على سيف
أصبحت سيارة العائلة لا تشتغل إلا إذا مدحوها
تنكر المدير في زي نبتة ليراقب الموظفين
وقّع الرجل عقد صلح مع حمامة
انتقلت العائلة كلها للعيش في المصعد
أهدى المطعم الزبون مطعماً آخر
أعلنت البلدية يوماً وطنياً للجورب المفقود
خرج العروس والعريس من القاعة على ظهر عربة أمتعة
كتب الأب وصيته على علبة مناديل أثناء زحمة
أطلق الموظف ألعاباً نارية لأن الاجتماع انتهى
ظهر حوت منفوخ فوق سطح المدرسة
رُفض دخول رجل إلى بيته لأنه لا يشبه صورته
حضر الساحر ليخفي الفاتورة فأخفى السيارة
تحدى الحي كله طفلاً في سباق الأكياس وخسر
أصبحت المكتبة تعير الدجاج
وقف رجل في الدور من الفجر ليشتري دوراً آخر
قدمت الجدة لمندوب التوصيل غداءً لمدة أسبوع فاستقال من عمله
دخل الفريق الهندسي المطبخ ليصمموا سندويشة
انتهى حفل التكريم بتكريم ميكرويف
عثروا على المدير المفقود في قسم الألعاب يتفاوض مع دمية
وصل الموظف للدوام على ظهر مكنسة كهربائية وهو يعتذر للجميع
علّق الحي كله غسيله على هوائي واحد
انتهت العزيمة والضيوف هم من يغسلون سيارة المضيف
وقف رجل عند باب المصنع يوزع شهادات شكر للعلب الفارغة
أصبح للقط مكتب وسكرتير وموعد مسبق
دخلت لجنة التقييم البيت لتمنح الثلاجة خمس نجوم
خرج المدير من الاجتماع وهو يضع قناع غوص وحذاءً واحداً`.split('\n');

const PLOT=[['سوء تفاهم','أضف موقفاً مبنياً على فهم خاطئ'],['غرض غريب','أدخل غرضاً لا يتوقعه أحد'],['خطة فاشلة','فسّر الحدث بمحاولة لم تنجح'],['رسالة خاطئة','رسالة وصلت للشخص الخطأ'],['شخصية جديدة','أضف شخصية مرتبطة بالقصة'],['سبب تافه','تفسير بسيط جداً لحدث غريب'],['هذا يفسر كل شيء','اربط عنصرين من الأحداث السابقة']];
const MODES={classic:['الكلاسيكية',6,90,0],comedy:['الكوميدية',7,75,.5],fast:['السريعة',4,35,0],chaos:['جنون الحبكة',8,60,1],cinema:['السينمائية',8,120,.3],custom:['نهاية مخصصة',6,90,.2]};
const Reverse={
 setup(){view(`${appBar('القصة بالعكس')}<div class="rv-setup">
  <div class="rv-hero">${this.clock()}<h1>القصة بالعكس</h1><p>نعرف النهاية. أنتم تكتبون كيف وصلنا إليها.</p></div>
  <div class="strip-form"><section><h2>الكتّاب <small>من 2 إلى 12</small></h2><div class="names" id="nm"></div></section>
  <section>${Setup.seg('الوضع','mode',Object.entries(MODES).map(([k,v])=>[k,v[0]]),'classic')}<textarea id="own" maxlength="160" placeholder="اكتب النهاية التي تريدها" hidden></textarea></section>
  <section>${Setup.seg('عدد الأحداث','n',[[4,'4'],[6,'6'],[8,'8'],[10,'10'],[12,'12']],6)}${Setup.seg('مدة الدور','dur',[[35,'35 ث'],[60,'60 ث'],[90,'90 ث'],[120,'دقيقتان']],90)}${Setup.seg('عدد القصص','rounds',[[1,'1'],[2,'2'],[3,'3']],1)}</section>
  <section>${Setup.av()}</section></div><button class="btn roll">أدر الشريط</button></div>`,'g-rev');
  wireTop();const names=Setup.names($('#nm'),'rev',2,12,'كاتب');Setup.wire($('#app'));Setup.wireAv($('#app'));
  $('#mode').addEventListener('pick',()=>{const m=MODES[$('#mode').dataset.v];$('#own').hidden=$('#mode').dataset.v!=='custom';[['n',m[1]],['dur',m[2]]].forEach(([id,v])=>{const f=$('#'+id);const b=$(`[data-v="${[...$$('button',f)].map(b=>+b.dataset.v).reduce((a,c)=>Math.abs(c-v)<Math.abs(a-v)?c:a)}"]`,f);b.click()})});
  on('.roll',()=>{const mode=$('#mode').dataset.v,own=$('#own').value.trim();if(mode==='custom'&&!own){$('#own').focus();return}
   this.s={players:names(),mode,own,n:+$('#n').dataset.v,dur:+$('#dur').dataset.v,rounds:+$('#rounds').dataset.v,r:0,turn:0,score:{}};this.s.players.forEach(p=>this.s.score[p]={event:0,link:0,funny:0,written:0,cards:0});Snd.fx('rewind');Snd.music('time');this.story()})},
 clock(){return`<svg class="backclock" viewBox="-60 -60 120 120">${C(0,0,54,'none','stroke="#ff9568" stroke-width="6"')}${[...Array(12)].map((_,i)=>P('M0 -46v7','none','#65c8c6',3,`transform="rotate(${i*30})"`)).join('')}<g class="hh">${P('M0 0v-24','none','#f8f5f0',6)}</g><g class="mm">${P('M0 0v-38','none','#ff9568',4)}</g>${C(0,0,4,'#f8f5f0')}</svg>`},
 story(){this.ending=this.s.mode==='custom'?this.s.own:ENDINGS[fresh('endings',ENDINGS)[0]];this.ev=[];
  view(`${appBar('النهاية')}<div class="rv-end"><p>هكذا انتهت القصة</p><div class="endframe"><h2>${esc(this.ending)}</h2></div><p>الآن اكتبوا ما حدث قبلها، حدثاً بعد حدث إلى الوراء.</p><button class="btn roll">ارجع بالزمن</button></div>`,'g-rev');wireTop();Snd.fx('ding');on('.roll',()=>this.turn())},
 card(e,i,latest){return`<article class="cel ${latest?'in':''}"><header>${esc(e.who)}${e.card?`<em>${e.card[0]}</em>`:''}</header><p>${esc(e.text)}</p><footer>قبل ${i===0?'النهاية':'«'+esc(this.ev[i-1].text.slice(0,28))+(this.ev[i-1].text.length>28?'…':'')+'»'}</footer></article>`},
 turn(){if(this.ev.length>=this.s.n)return this.play();const S=this.s,who=S.players[S.turn%S.players.length],m=MODES[S.mode],card=Math.random()<m[3]?rnd(PLOT):null,prev=this.ev.at(-1);
  view(`${appBar(`الحدث ${this.ev.length+1} من ${S.n}`)}<div class="rv-turn">
   <div class="film" id="film"><article class="cel end"><header>النهاية</header><p>${esc(this.ending)}</p></article>${this.ev.map((e,i)=>this.card(e,i,i===this.ev.length-1)).join('')}<article class="cel blank"><p>؟</p></article></div>
   <div class="writer"><div class="who"><b>${esc(who)}</b><span class="clock"></span></div>
    <p class="ask">ماذا حدث قبل أن <q>${esc(prev?prev.text:this.ending)}</q>؟</p>
    ${card?`<div class="plot"><b>${card[0]}</b><span>${card[1]}</span></div>`:''}
    <textarea id="tx" maxlength="180" placeholder="قبل ذلك بقليل…" aria-label="الحدث"></textarea>
    <div class="actions"><button class="btn main add" disabled>أضف إلى الشريط</button><button class="btn skip">مرّر الدور</button></div></div></div>`,'g-rev'+(S.mode==='cinema'?' wide':''));wireTop();
  const f=$('#film');f.scrollLeft=-f.scrollWidth;countdown($('.clock'),S.dur,()=>{$('.clock').textContent='انتهى الوقت'});
  const tx=$('#tx'),add=$('.add');tx.oninput=()=>add.disabled=!tx.value.trim();
  on('.add',()=>{this.ev.push({who,text:tx.value.trim(),card});S.score[who].written++;if(card)S.score[who].cards++;S.turn++;Snd.fx('rewind');document.body.classList.add('rewinding');setTimeout(()=>{document.body.classList.remove('rewinding');this.turn()},CFG.motion?650:0)});
  on('.skip',()=>{S.turn++;this.turn()})},
 /* the finale replays the players' own text, unchanged, oldest first */
 play(){const chrono=[...this.ev].reverse(),title=this.ending.split(' ').slice(0,4).join(' ');
  view(`${appBar('العرض')}<div class="rv-intro"><h2>والآن... لنشاهد كيف بدأ كل شيء.</h2><label>عنوان القصة<input id="title" maxlength="40" value="${esc(title)}"></label><button class="btn roll">ابدأ العرض</button></div>`,'g-rev');wireTop();
  on('.roll',()=>this.show($('#title').value.trim()||title,chrono))},
 show(title,chrono){view(`<div class="cinema"><div id="st"></div><div class="caption" aria-live="polite"></div><div class="actions"><button class="btn main nx">التالي</button><button class="btn skip">إلى التصويت</button></div></div>`,'g-rev');
  const st=new Stage($('#st'),ENVS[0]),cast=shuffle(CHARS),of=Object.fromEntries(this.s.players.map((p,i)=>[p,cast[i]])),envs=shuffle(ENVS);
  const scenes=[{intro:true},...chrono,{end:true},{credits:true}];let i=-1;const acts=['talk','wave','surprise','puzzled','react','think','celebrate','look'],moods=['shock','happy','confused','smug','angry','neutral'];
  const next=()=>{i++;const s=scenes[i];if(!s)return this.vote();const cap=$('.caption');st.title('');Snd.fx('whoosh');st.flash();
   if(i===0){st.setEnv(envs[0]);st.title(`<small>قصة من تأليفكم</small><h2>${esc(title)}</h2>`,'big');cap.textContent='';Snd.fx('drum');return}
   if(s.credits){st.title(`<div class="roll-credits"><h2>${esc(title)}</h2>${this.s.players.map(p=>`<p><span>${esc(p)}</span>${of[p].name}</p>`).join('')}<p>النهاية</p></div>`,'credits');cap.textContent='';Snd.fx('tada');$('.nx').textContent='إلى التصويت';return}
   st.setEnv(envs[i%envs.length]);const text=s.end?this.ending:s.text;cap.innerHTML=`<small>${s.end?'وهكذا':'المشهد '+i+' · '+esc(s.who)}</small>${esc(text)}`;
   const hero=st.actor(cast[0],160),other=st.actor(s.end?cast[1]:of[s.who]===cast[0]?cast[1]:of[s.who],880,{face:-1});st.cam={x:500,y:281,z:1};
   hero.go(400,i%3?'walk':'run').then(()=>{hero.do(rnd(acts)).emote(rnd(moods));st.camera(470,1.2,3)});other.go(620).then(()=>{other.turn(400);other.do(rnd(acts)).emote(rnd(moods))});
   if(/سيارة|حافلة|قطار|طائرة|دباب/.test(text))st.drop(`<g transform="scale(.7)">${PROPS.car('#d9483b')}</g>`,780,470);
   const obj=Object.keys(OBJ).find(k=>text.includes(k.replace(/^ال/,'')));if(obj)st.drop(`<g transform="scale(.55)">${OBJ[obj]}</g>`,510,430);
   if(s.end){st.wait(1.5).then(()=>{[hero,other].forEach(a=>a.do('celebrate').emote('happy'));Snd.fx('tada')})}};
  on('.nx',next);on('.skip',()=>this.vote());next()},
 vote(){const P_=this.s.players,ev=[...this.ev].reverse();const opts=ev.map(e=>({t:`${e.text} — ${e.who}`,owner:e.who}));
  const pairs=ev.slice(1).map((e,i)=>({t:`«${ev[i].text}» ثم «${e.text}»`,owner:[e.who,ev[i].who]}));
  if(!ev.length)return this.after();
  const cats=[['event','أفضل حدث',opts],['link','أفضل ربط منطقي',pairs],['funny','أكثر موقف إضحاكاً',opts]].filter(c=>c[2].length);let i=0;
  const step=()=>{if(i===cats.length)return this.after();const[k,t,o]=cats[i++];ballot(P_,t,o,tally=>{const m=Math.max(...tally);if(m)tally.forEach((v,j)=>{if(v===m)[].concat(o[j].owner).forEach(p=>this.s.score[p][k]++)});step()},'g-rev')};step()},
 after(){const S=this.s;S.r++;if(S.r<S.rounds){view(`${appBar('القصة التالية')}<div class="rv-intro"><h2>انتهت القصة ${S.r} من ${S.rounds}</h2><button class="btn roll">نهاية جديدة</button></div>`,'g-rev');wireTop();return on('.roll',()=>this.story())}this.awards()},
 awards(){const S=this.s.score,best=f=>{const v=this.s.players.map(p=>[p,f(S[p])]),m=Math.max(...v.map(x=>x[1]));return m>0?v.filter(x=>x[1]===m).map(x=>x[0]).join(' و '):null};
  const list=[['ملك الحبكة',best(s=>s.link)],['كاتب السيناريو',best(s=>s.written)],['عبقري النهايات',best(s=>s.event)],['نجم الكوميديا',best(s=>s.funny)],['مهندس الفوضى',best(s=>s.cards)]].filter(a=>a[1]);
  view(`${appBar('الألقاب')}<div class="rv-awards"><h1>تترات الختام</h1>${list.map(([t,n],i)=>`<div class="ticket" style="animation-delay:${i*.3}s"><span>${t}</span><b>${esc(n)}</b></div>`).join('')}<button class="btn roll">قصة جديدة</button></div>`,'g-rev');wireTop();Snd.fx('tada');Snd.stopMusic();on('.roll',()=>this.setup())}
};

/* problem templates: key|need|item|texts (hero line ~ text shown). need = env flag or * */
const PROBLEMS=`wrong|*|OBJ:الجوال|طلب جوالاً فوصلته دلة~الدلة
wrong|food|OBJ:البيتزا|طلب سلطة خفيفة فوصلته بيتزا عملاقة~البيتزا
wrong|food|OBJ:كوب القهوة|طلب ماء فوصله كوب قهوة بحجم برميل~كوب القهوة
wrong|*|OBJ:المظلة|طلب كرسياً مريحاً فوصلته مظلة~المظلة
wrong|*|OBJ:الغترة|طلب شاحناً فوصلته غترة~الغترة
many|food|OBJ:البيتزا|طلب خمسين وجبة بالخطأ~خمسون وجبة
many|*|OBJ:المنبه|استلم خمسين منبهاً دفعة واحدة~خمسون منبهاً
many|*|OBJ:الجورب|وصلته خمسون فردة جورب يسار~خمسون فردة
many|*|OBJ:المظلة|طلب مظلة فاستلم خمسين~خمسون مظلة
many|*|OBJ:الوسادة|استلم خمسين وسادة ولا يدري أين يضعها~خمسون وسادة
bag|*|OBJ:التمرة|فتح حقيبته فوجدها مليانة تمر~تمر
bag|*|OBJ:الغلاية|أحضر حقيبة فيها غلاية بدل أوراقه~غلاية
bag|*|OBJ:البطانية|فتح حقيبة العمل فخرجت بطانية~بطانية
bag|*|OBJ:الخلاط|وجد في حقيبته خلاط الجيران~خلاط
bag|*|OBJ:فرشة الأسنان|أحضر الحقيبة الخطأ وفيها مئة فرشة أسنان~فرش
place|*|OBJ:الباب|دخل المكان الخطأ وتصرف كأنه يعرفه~مكاني
place|*|OBJ:الحقيبة|وصل ليسلم طرداً فدخل الباب الغلط~الطرد
place|*|OBJ:الكعكة|دخل بكعكة عيد ميلاد على ناس لا يعرفهم~عيدكم مبارك
place|*|OBJ:المبخرة|دخل يدور ضيافة في المكان الخطأ~وين الضيافة
place|*|OBJ:الساعة|وصل لموعده قبل أسبوع في مكان غير مكانه~عندي موعد
boss|*|OBJ:المفتاح|اعتقد الجميع أنه المسؤول عن المكان~أنا؟ المدير؟
boss|*|OBJ:دفتر الملاحظات|أمسك دفتراً فظنوه المفتش~مفتش؟
boss|*|OBJ:النظارة|لبس نظارة فظنوه خبيراً عالمياً~خبير؟
boss|*|OBJ:السماعة|لبس سماعة فاستلموه مخرج المكان~مخرج؟
boss|*|OBJ:كوب القهوة|وقف بكوبه فظنوه صاحب المحل~صاحب المحل؟
literal|*|OBJ:الكرسي|قال «خذوا راحتكم» فأحضروا أسرتهم~خذوا راحتكم
literal|*|OBJ:المروحة|قال «الجو حار شوي» فأتوه بكل المراوح~الجو حار شوي
literal|*|OBJ:المصباح|قال «نوّرتونا» فأشعلوا كل الأنوار~نوّرتونا
literal|*|OBJ:السلم|قال «ارفعوا المعنويات» فرفعوه على سلم~ارفعوا المعنويات
literal|*|OBJ:الميزان|قال «وازنوا الأمور» فأحضروا موازين~وازنوا الأمور
literal|*|OBJ:المكنسة|قال «نظفوا الملف» فكنسوا الأوراق~نظفوا الملف
broken|*|OBJ:الطابعة|تعطلت الطابعة فقرر إصلاحها بالغناء~يا طابعة يا طابعة
broken|*|OBJ:التلفزيون|تعطل التلفزيون فأصلحه بالنعال~علاج مجرب
broken|*|OBJ:الميكرويف|تعطل الميكرويف فقرأ عليه الكتيب بصوت عالٍ~الصفحة الأولى
broken|*|OBJ:الراوتر|انقطع الإنترنت فرفع الراوتر فوق رأسه~الحين يشبك
broken|*|OBJ:المكيف|تعطل المكيف فبدأ ينفخ عليه~هف هف
outfit|*|wizard|حضر بزي ساحر في يوم عادي~قالوا تنكري
outfit|*|astro|دخل بخوذة رائد فضاء~قالوا البس خوذة
outfit|*|crown|جاء متوجاً كأنه في حفل ملكي~قالوا تعال بأحلى شي
outfit|*|chef|لبس قبعة طباخ في مناسبة رسمية~هذي الرسمية عندنا
outfit|*|helmet|دخل بخوذة بناء وهو المدعو الوحيد كذا~السلامة أولاً
message|*|OBJ:الجوال|وصلته رسالة «جب الضيوف» ففهمها «جب الضيق»~معي ضيق
message|*|OBJ:الجوال|قرأ «اشترِ عشرين بيضة» على أنها «بيضاء»~وين البيضاء
message|*|OBJ:الجوال|وصلته «أنا في الطريق» فبدأ يدور عليه في الطريق~وينك بالطريق
message|*|OBJ:الفاتورة|ظن رسالة الخصم جائزة كبرى~فزت
message|*|OBJ:الجوال|أرسل لمديره «نوم العوافي» بدل «صباح الخير»~يا ساتر
surprise|*|OBJ:الكعكة|حاول إخفاء كعكة المفاجأة فظهرت أمام الجميع~ما فيه شي ورا ظهري
surprise|*|OBJ:الحذاء|خبأ هدية حذاء فسقطت عند صاحبها~مو لك
surprise|*|OBJ:الساعة|خبأ ساعة هدية وصار منبهها يرن~مين يرن
surprise|*|OBJ:التلفزيون|حاول تهريب تلفزيون هدية بين الناس~هذا ملف عادي
surprise|*|OBJ:الدلة|خبأ دلة فخمة تحت ثوبه~بطني بس
chase|*|OBJ:عربة التسوق|هربت منه عربة وصار يطاردها~وقفي
chase|*|OBJ:النعال|طارت فردة نعاله وما وقفت~نعالي
chase|*|OBJ:الفاتورة|طارت منه ورقة مهمة بفعل الهواء~الورقة
chase|*|OBJ:الغترة|خطف الهواء غترته قبل الصورة~غترتي
chase|*|OBJ:المكنسة|اشتغلت المكنسة وحدها وهربت~ارجعي
stuck|*|OBJ:الكرسي|علق في كرسي صغير ولا يستطيع القيام~أنا بس أجرب
stuck|*|OBJ:السماعة|تشابك في سلك سماعة من رأسه لقدمه~لا أحد يساعد
stuck|*|OBJ:البطانية|التصقت به بطانية وما قدر يفكها~هذي موضة
stuck|*|OBJ:الباب|علق كم ثوبه بالباب وكمل كأن شي ما صار~كل شي طبيعي
stuck|*|OBJ:الثلج|تجمدت يده على كيس ثلج~باردة
speech|*|OBJ:دفتر الملاحظات|طُلب منه كلمة فجأة فقرأ قائمة البقالة~واحد طماط
speech|*|OBJ:الفاتورة|ألقى خطبة مؤثرة عن فاتورته~يا أيها الناس
speech|*|OBJ:الجوال|بدأ يشرح مشروعه فاكتشف أنه يعرض صور قطته~وهذا قطي
speech|*|OBJ:الكعكة|وقف ليهنئ الشخص الخطأ~ألف مبروك التقاعد
speech|*|OBJ:السماعة|تكلم بثقة والميكروفون مطفي~تسمعوني
sleep|*|OBJ:الوسادة|نام واقفاً في أهم لحظة~خخخ
sleep|*|OBJ:البطانية|فرش بطانيته ونام في وسط المكان~خمس دقايق
sleep|*|OBJ:كوب القهوة|شرب قهوة لينشط فنام فوراً~ما أثرت
sleep|*|OBJ:الكنبة|وجد كنبة واعتبرها بيته~لا تصحوني
sleep|*|OBJ:المنبه|نام ومعه منبه يرن ولا يصحى~بعدين
food|food|OBJ:البيتزا|التهم الأكل المخصص للضيوف~كنت أتأكد إنه زين
food|food|OBJ:الكعكة|أكل قطعة من الكعكة قبل أن تُقدم~ما كان أنا
food|food|OBJ:كوب القهوة|سكب القهوة على أهم شخص~جات سليمة
food|*|OBJ:التمرة|وزع تمرة واحدة على عشرين شخصاً~كل واحد ياخذ ريحة
food|*|OBJ:الغلاية|قرر يطبخ كبسة في غلاية~وصفة جدتي
lost|*|OBJ:النظارة|يبحث عن نظارته وهي فوق رأسه~وين نظارتي
lost|*|OBJ:المفتاح|قلب المكان بحثاً عن مفتاح في يده~المفتاح
lost|*|OBJ:الجوال|يدور جواله وهو يكلم منه~دقيقة أدور جوالي
lost|*|OBJ:السيارة|نسي أين أوقف سيارته فسأل كل الموجودين~شفتوا سيارتي
lost|*|OBJ:الجورب|أوقف العمل ليبحث عن فردة جورب~فردتي
dance|*|OBJ:السماعة|ظن سماعته موصولة ورقص أمام الجميع~طرب
dance|*|OBJ:الراوتر|رقص من الفرحة لأن الإنترنت رجع~شبك
dance|*|OBJ:الفاتورة|احتفل بفاتورة ظنها صفراً~صفر
dance|*|OBJ:الكعكة|سمع أغنية عيد ميلاد ليست له فاحتفل~شكراً شكراً
dance|*|OBJ:الميزان|نقص نصف كيلو فأقام حفلة~رشاقة
queue|*|OBJ:الفاتورة|وقف أول الطابور وصار كل شي يتعقد~عندي سؤال صغير
queue|*|OBJ:الحقيبة|حجز الدور بحقيبته وغاب~حاجزها
queue|*|OBJ:عربة التسوق|دخل بعربته على الطابور كله~بس شغلة
queue|*|OBJ:دفتر الملاحظات|بدأ يكتب أسماء الطابور وصار ينظمهم~التالي
queue|*|OBJ:الساعة|يسأل كل واحد كم باقي~كم الساعة
photo|*|OBJ:الجوال|أصر على صورة جماعية في أسوأ وقت~ابتسموا
photo|*|OBJ:المرآة|وقف يضبط شكله والكل ينتظره~ثانية
photo|*|OBJ:الجوال|صور الجميع وهو ظانّ الكاميرا على نفسه~وش هالوجيه
photo|*|OBJ:الكعكة|صور الأكل ومنع الناس منه~لحظة التوثيق
photo|*|OBJ:الغترة|طلب إعادة الصورة للمرة الأربعين~مرة أخيرة
chase|*|OBJ:المظلة|طارت مظلته وسحبته معها~وقفوني
stuck|*|OBJ:المقص|علق خيط ثوبه وصار ينسل كل ما مشى~خيط بس
place|*|OBJ:الوسادة|دخل بمخدته ظاناً أنه في بيته~تصبحون على خير
many|*|OBJ:المفتاح|طلب نسخة مفتاح فاستلم خمسين~خمسون مفتاحاً`.split('\n').map(l=>{const[k,need,item,t]=l.split('|');const[text,line]=t.split('~');return{k,need,item,text,line}});

/* ending templates × variants: key|text|line */
const FINALES=`party|يتحول المكان إلى حفل مفاجئ|مفاجأة
party|ينقلب الموقف إلى عيد ميلاد لا يعرف أحد صاحبه|سنة حلوة
party|يعلن الجميع أن اليوم عيد وطني للمكان|عيدكم مبارك
party|تصل فرقة طبول وتحتفل بالمشكلة نفسها|دقوا
party|يقيمون حفل زفاف كامل بالغلط|ألف مبروك
boss|يصبح البطل مدير المكان بالخطأ|مديرنا الجديد
boss|يسلمونه المفتاح ويتقاعد المدير فوراً|المكان أمانتك
boss|يُنتخب رئيساً للمكان بالإجماع|نبيك رئيس
boss|يضعون على رأسه تاجاً ويبايعونه|طال عمرك
boss|يترقى ثلاث مرات في دقيقة|ترقية
misunder|يكتشف الجميع أن المشكلة مجرد سوء تفاهم|آهاااا
misunder|يتضح أنهم كلهم في المكان الخطأ|حتى إحنا
misunder|يظهر أن الرسالة كانت لشخص آخر تماماً|مو لنا
misunder|يتبين أن الكاميرا الخفية ما كانت شغالة|ما صورنا
misunder|يعترف الجميع أنهم ما فهموا شيئاً من البداية|ولا أنا
late|يصل الشخص الصحيح بعد انتهاء كل شيء|وش صار
late|يصل رجل متأخر ويطلب إعادة الموقف من أوله|عيدوها
late|يأتي المدير الحقيقي والمكان مقلوب|أنا غبت ساعة
late|تصل النجدة وهي تحمل أكياس عشاء|تأخرنا
late|يصل صاحب الغرض ويقول إنه ما يبيه|خلوه لكم
copy|تبدأ كل الشخصيات بتقليد البطل|كلنا معك
copy|يصير تصرفه موضة عالمية فوراً|ترند
copy|يقرر الجميع اعتماد طريقته رسمياً|معتمدة
copy|يفتتحون دورة تدريبية في أسلوبه|علمنا
copy|يقلدونه حتى ينسى هو كيف بدأ|أنا وش سويت
meeting|يتحول المكان إلى اجتماع رسمي للشركة|نبدأ الاجتماع
meeting|يصير الموضوع مؤتمراً صحفياً بميكروفونات|لا تعليق
meeting|تُشكل لجنة لدراسة اللجنة المشكلة|نؤجل
meeting|يطلبون عرض بوربوينت عن ما حدث|الشريحة الأولى
meeting|يتحول الأمر إلى محكمة وحكم فوري|حكمت المحكمة
witness|يظهر شاهد غريب ويكشف السبب الحقيقي|شفت كل شي
witness|يخرج قط من الزاوية ومعه الدليل|مياو
witness|تعترف آلة بأنها المسؤولة|أنا السبب
witness|يظهر توأم البطل ويعترف|ذاك أنا
witness|يتكلم الغرض نفسه ويحكي قصته|خلوني أتكلم
fluke|ينجح البطل في حل المشكلة بدون قصد|انحلت
fluke|يعطس فيرجع كل شيء لمكانه|يرحمكم الله
fluke|يتعثر ويحل أزمة عمرها سنة|كنت قاصد
fluke|ينام ويصحى وكل شي تمام|زي ما خططت
fluke|يضغط زراً عشوائياً ويصير عبقرياً|تخطيط
reverse|تخرج النتيجة بعكس كل التوقعات|مستحيل
reverse|يشكرونه على المشكلة ويعطونه جائزة|تستاهل
reverse|يُطلب منه تكرار الخطأ يومياً|بكرة نفس الوقت
reverse|يصير هو الوحيد المرتاح والكل متوتر|عادي
reverse|يُباع الخطأ بملايين كأنه فن|بيعت
had|يتضح أن ما يبحث عنه معه من البداية|كان معي
had|يجد الحل في جيبه بعد كل هذا|يا ليل
had|يكتشف أنه هو من سبب كل شيء أمس|أنا؟
had|يلقى ورقة بخط يده تحذره من هذا|كنت أدري
had|يتبين أن المشكلة كانت في نظارته|أشوف الحين
flee|ينسحب البطل بهدوء ويترك الفوضى|أنا ما كنت هنا
flee|يهرب البطل والجميع يركض خلفه|امسكوه
flee|يختفي البطل ويبقى أثره يدرّس|مع السلامة
flee|يغادر متنكراً بعلبة على رأسه|ما أحد شافني
flee|يطلب استراحة صلاة ولا يرجع أبداً|دقيقة وراجع
rain|يمطر المكان بالغرض نفسه من السقف|لااا
rain|تنفتح علبة وتملأ المكان|زيادة خير
rain|تصل شحنة ثانية أكبر من الأولى|الدفعة الثانية
rain|يتكاثر الغرض حتى يغطي الجميع|وين أنتم
rain|يسقط غرض عملاق ويصير معلماً سياحياً|صوروا
sleepall|ينام الجميع من التعب في مكانهم|تصبحون على خير
sleepall|يقررون تأجيل كل شيء لبعد القيلولة|بعد العصر
sleepall|تُطفأ الأنوار ويبقى البطل وحده يتكلم|وين راحوا
sleepall|يغني أحدهم للجميع حتى يناموا|هو هو
sleepall|يعلنون المكان غرفة نوم رسمية|لا إزعاج
dance2|تنتهي الأزمة برقصة جماعية|يلا
dance2|يبدأ عرض استعراضي لم يتدرب عليه أحد|خطوة خطوة
dance2|يتحول الشجار إلى عرضة|ارحبوا
dance2|يرقص أكثرهم جدية قبل الكل|ما شفتوني
dance2|تصير المشكلة إيقاعاً يرقصون عليه|على الوحدة
tv|يتضح أنه برنامج مقالب يبث مباشرة|ابتسم للكاميرا
tv|يفوز المشهد بجائزة أفضل فيلم|أشكر أمي
tv|تأتي القناة وتعيد تمثيل الحادثة|من أول
tv|يطلب الجمهور جزءاً ثانياً|مرة ثانية
tv|يقول المخرج إن الكاميرا كانت مطفية|نعيد
food2|ينتهي كل شيء بعزيمة كبسة|تفضلوا
food2|يطلبون عشاء وينسون الموضوع|مين جوعان
food2|يأكلون الدليل الوحيد بالاتفاق|لذيذ
food2|يصير المكان مطعماً ناجحاً|طلبكم
food2|تصل دلة قهوة وتحل كل الخلافات|سم
frozen|يتجمد الجميع حين يدخل المدير|ما صار شي
frozen|يقف الزمن ويبقى البطل وحده يتحرك|أنا بس؟
frozen|يتظاهر الكل أنهم تماثيل|لا تتحرك
frozen|تنقطع الصورة ويكملون بالهمس|هسس
frozen|تأتي لجنة فيمثل الجميع النشاط|مشغولين
hero|يُقام للبطل تمثال في نفس المكان|للتاريخ
hero|تُطلق اسمه على الموقف رسمياً|شرف كبير
hero|يكتبون فيه قصيدة من أربعين بيتاً|اسمعوا
hero|يحملونه على الأكتاف وهو لا يدري لماذا|نزلوني
hero|يُدرّس ما فعله في المناهج|امتحان غداً
witness|يتصل الجيران ويحكون القصة من البلكونة|من فوق شفنا
copy|تعتمد الحكومة حركته تحية رسمية|هكذا
late|يصل المصور بعد ما انتهى كل شيء الحلو|مثّلوا لي
boss|يكتشف أنه ورث المكان من عم لا يعرفه|عمي منو
flee|يركب عربة وينطلق بها بلا عودة|وخروا
rain|يرجع كل ما تخلص منه مضاعفاً|مرة ثانية؟
had|يتذكر أنه وافق على كل هذا الأسبوع الماضي|صح نسيت
food2|يدفع الحساب شخص لا علاقة له|حسابي أنا؟
hero|يصير يوم الحادثة إجازة سنوية باسمه|كل عام
reverse|يعتذر له الجميع رغم أنه المخطئ|سامحنا`.split('\n').map(l=>{const[k,text,line]=l.split('|');return{k,text,line}});

const TWISTS=[['guest','دخول ضيف مفاجئ','شخصية جانبية تقتحم المشهد'],['prop','غرض لا علاقة له','غرض كوميدي يهبط من السماء'],['misread','سوء تفاهم إضافي','الشخصيات تفهم الموقف بالعكس'],['silent','التصوير الصامت','حركات وتعبيرات بلا كلام'],['epic','مشهد درامي مبالغ فيه','تصوير ملحمي لموقف بسيط'],['double','نهاية مزدوجة','لقطة مفاجئة بعد النهاية'],['retake','إعادة تصوير','إعادة اللقطة من زاوية مضحكة']];
const STYLES=[['classic','كوميديا كلاسيكية'],['docu','وثائقي هادئ'],['action','أكشن سريع'],['epic','ملحمة سينمائية'],['silent','سينما صامتة']];

const ROLES={char:['مصمم الشخصيات','اختر بطل المشهد'],env:['مهندس العالم','اختر مكان التصوير'],prob:['كاتب المشكلة','ما الذي سيحدث؟'],fin:['كاتب النهاية','اختر النهاية غير المتوقعة'],twist:['مصمم المفاجآت','اقلب بطاقة تغيّر الفيلم'],style:['المخرج','اختر أسلوب التصوير']};
const SMODES={quick:'فيلم سريع',full:'استوديو كامل',teams:'فريق ضد فريق',hidden:'فيلم المفاجآت',silent:'سينما صامتة',custom:'الفيلم المخصص',fest:'مهرجان الأفلام'};
const TROPHY=`<svg viewBox="-60 -100 120 200" class="trophy">${R(-40,62,80,24,'#3a2a5c',5)}${R(-24,48,48,16,'#e3b66d',3)}${P('M-8 48 L-5 6 h10 L8 48Z','#e3b66d')}${C(0,-26,38,'#e3b66d')}${C(0,-26,27,'#0c0d19')}${[0,60,120,180,240,300].map(a=>P('M0 -26 L13 -49 L24 -34Z','#e3b66d','',0,`transform="rotate(${a} 0 -26)"`)).join('')}${C(0,-26,7,'#65c8c6')}${P('M-42 -74 l72 -18 5 17 -72 18Z','#f8f5f0')}${P('M-26 -77 l6 14 M-2 -83 l6 14 M22 -89 l6 14','none','#0c0d19',6)}</svg>`;
const Studio={
 setup(){view(`${appBar('من كتب السيناريو؟')}<div class="st-setup">
  <aside><div class="marquee"><h1>من كتب<br>السيناريو؟</h1><p>استوديو الكوميديا المتحركة</p></div>${TROPHY}</aside>
  <div class="callsheet"><h2>ورقة طاقم التصوير</h2>${Setup.seg('نوع الإنتاج','mode',Object.entries(SMODES),'quick')}<div class="names" id="nm"></div>
   ${Setup.seg('عدد الفرق','teams',[[2,'فريقان'],[3,'3 فرق'],[4,'4 فرق']],2)}${Setup.seg('عدد الجولات','rounds',[[1,'1'],[3,'3'],[5,'5']],1)}${Setup.seg('مدة الاختيار','dur',[[0,'مفتوحة'],[30,'30 ث'],[60,'60 ث']],0)}${Setup.av()}<button class="btn action">دخول الاستوديو</button></div></div>`,'g-studio');
  wireTop();const names=Setup.names($('#nm'),'studio',2,12,'منتج');Setup.wire($('#app'));Setup.wireAv($('#app'));
  const sync=()=>{const m=$('#mode').dataset.v;$('#teams').hidden=m!=='teams';$('#rounds').hidden=m!=='fest'};$('#mode').addEventListener('pick',sync);sync();
  on('.action',()=>{const mode=$('#mode').dataset.v,p=names();let nt=mode==='teams'?+$('#teams').dataset.v:1;if(mode==='teams'&&p.length<4){$('#nm').insertAdjacentHTML('afterend','<p class="warn" role="alert">فريق ضد فريق يحتاج 4 لاعبين على الأقل</p>');return}
   nt=Math.min(nt,Math.floor(p.length/2)||1);const teams=[...Array(nt)].map(()=>[]);shuffle(p).forEach((x,i)=>teams[i%nt].push(x));
   this.s={mode,players:p,teams,t:0,r:0,dur:+$('#dur').dataset.v,rounds:mode==='fest'?+$('#rounds').dataset.v:1,films:[],score:{},rot:0};p.forEach(x=>this.s.score[x]={});this.opening()})},
 opening(){view(`<div class="cinema"><div id="st"></div><div class="actions"><button class="btn action">إلى الأدوار</button></div></div>`,'g-studio');Snd.music('studio');Snd.fx('clap');
  const st=new Stage($('#st'),this.studioSet());const d=st.prop(`<path d="M-50 0L30 -130M50 0L-30 -130" stroke="#e3b66d" stroke-width="9"/>${R(-44,-86,88,20,'#6854d9',4)}${R(-42,-160,84,36,'#6854d9',6)}`,520,470);
  st.cam={x:300,y:281,z:1.5};st.camera(640,1.35,2).then(()=>st.camera(500,1,1.2));st.title(`<div class="iris"></div><small>${this.s.players.map(esc).join(' · ')}</small><h2>من كتب السيناريو؟</h2><p>أنتم فريق الإنتاج... ولكن لا أحد يعرف ماذا سيختار الآخرون!</p>`,'big open');on('.action',()=>this.newFilm())},
 studioSet(){return envLayers({tag:['in'],wall:'#0c0d19',floor:'#1b1a30',accent:'#6854d9',far:['curtain','screen','curtain'],mid:['camera','spot'],front:['camera','boxes']})},
 newFilm(){const S=this.s,team=S.teams[S.t];const keys=S.mode==='quick'||S.mode==='teams'?['char','env','prob','fin']:['char','env','prob','fin','twist','style'];
  if(S.mode==='quick'&&team.length>4)keys.push('twist','style');
  this.f={keys,i:0,pick:{},by:{},custom:{}};keys.forEach((k,i)=>this.f.by[k]=team[(S.rot+i)%team.length]);this.turn()},
 turn(){const f=this.f;if(f.i>=f.keys.length)return this.approve();const k=f.keys[f.i],who=f.by[k],hide=this.s.mode==='hidden'||k==='fin';
  const go=()=>this.pick(k,who);pass(who,`${this.s.teams.length>1?'الفريق '+(this.s.t+1)+' · ':''}دورك: ${ROLES[k][0]}${hide?'. الباقون لا ينظرون':''}`,go)},
 choose(k,v){this.f.pick[k]=v;this.f.i++;Snd.fx('clap');this.turn()},
 head(k,who){const f=this.f,secret=this.s.mode==='hidden';const done=f.keys.slice(0,f.i).map(x=>`<li>${ROLES[x][0]}<b>${secret||x==='fin'?'مخفي':esc(this.label(x,f.pick[x]))}</b></li>`).join('');
  return`${appBar(ROLES[k][0])}<ol class="filmfile">${done}</ol><div class="pickhead"><h2>${ROLES[k][1]}</h2><span>${esc(who)}</span><i class="clock"></i></div>`},
 label(k,v){return k==='char'?CHARS[v].name:k==='env'?ENVS[v].name:k==='prob'?PROBLEMS[v].text:k==='fin'?FINALES[v].text:k==='twist'?TWISTS.find(t=>t[0]===v)[1]:STYLES.find(t=>t[0]===v)[1]},
 timer(auto){if(this.s.dur)countdown($('.clock'),this.s.dur,auto)},
 pick(k,who){const f=this.f;
  if(k==='char'){view(`${this.head(k,who)}<div class="preview" id="st"></div><div class="actions"><button class="btn action use" disabled>اعتمد الشخصية</button></div><div class="lib chars">${CHARS.map((c,i)=>`<button data-i="${i}">${charThumb(c)}<span>${c.name}</span></button>`).join('')}</div>`,'g-studio');wireTop();
   const st=new Stage($('#st'),this.studioSet());let sel=null,a=null;on('.lib button',b=>{sel=+b.dataset.i;const c=CHARS[sel];$$('.lib button').forEach(x=>x.setAttribute('aria-pressed',x===b));st.setEnv(ENVS[0],this.studioSet());st.cam={x:500,y:330,z:1.5};a=st.actor(c,300);$('.use').disabled=false;st.title(`<b>${c.name}</b>`,'lower');a.go(500,'walk').then(()=>a.do(c.intro).emote('happy'))});
   on('.use',()=>this.choose(k,sel));this.timer(()=>this.choose(k,sel??fresh('chars',CHARS)[0]))}
  else if(k==='env'){view(`${this.head(k,who)}<div class="preview" id="st"></div><div class="actions"><button class="btn action use" disabled>صوّر هنا</button></div><div class="lib envs">${ENVS.map((e,i)=>`<button data-i="${i}">${envThumb(e)}<span>${e.name}</span></button>`).join('')}</div>`,'g-studio');wireTop();
   const st=new Stage($('#st'),ENVS[0]);let sel=null;const show=i=>{sel=i;st.setEnv(ENVS[i]);st.host.classList.remove('curtains');void st.host.offsetWidth;st.host.classList.add('curtains');st.cam={x:380,y:281,z:1.15};st.camera(620,1.15,3);$('.use').disabled=false;Snd.fx('whoosh')};
   on('.lib button',b=>{$$('.lib button').forEach(x=>x.setAttribute('aria-pressed',x===b));show(+b.dataset.i)});on('.use',()=>this.choose(k,sel));this.timer(()=>this.choose(k,sel??0))}
  else if(k==='prob'||k==='fin'){const env=ENVS[f.pick.env],isP=k==='prob',all=isP?PROBLEMS:FINALES,key=isP?'problems':'finales';
   const ok=all.map((x,i)=>i).filter(i=>!isP||all[i].need==='*'||env.tag.includes(all[i].need));let seen=store.get('seen-'+key,[]);
   const offer=()=>{let pool=ok.filter(i=>!seen.includes(i));if(pool.length<6){seen=[];pool=ok}const got=shuffle(pool).slice(0,6);
    $('.lib').innerHTML=got.map(i=>{const x=all[i];return`<button data-i="${i}" class="script-card">${isP?(x.item.startsWith('OBJ:')?objSVG(x.item.slice(4)):`<svg viewBox="-50 -100 100 100"><g transform="translate(0 -40)">${C(0,0,34,'#e8b48c')}${HATS[x.item]('#2a1a14')}</g></svg>`):`<em>${i+1}</em>`}<span>${x.text}</span></button>`}).join('');
    on('.lib button',b=>{const i=+b.dataset.i;store.set('seen-'+key,seen.concat(i));this.choose(k,i)})};
   view(`${this.head(k,who)}${this.s.mode==='custom'?`<label class="line">${isP?'جملة يقولها البطل عند المشكلة':'جملة الختام'} <small>اختياري، تظهر داخل فقاعة كلام</small><input id="line" maxlength="60"></label>`:''}<div class="lib cards"></div><div class="actions"><button class="btn more">ست بطاقات أخرى</button></div>`,'g-studio');wireTop();
   const save=()=>{const v=$('#line')?.value.trim();if(v)f.custom[k]=v};offer();const wrap=()=>$$('.lib button').forEach(b=>{const o=b.onclick;b.onclick=e=>{save();o(e)}});wrap();on('.more',()=>{offer();wrap()});this.timer(()=>{save();const b=$('.lib button');b.click()})}
  else{const list=k==='twist'?TWISTS:STYLES;view(`${this.head(k,who)}<div class="lib flips">${(k==='twist'?shuffle(list).slice(0,3):list).map(t=>`<button data-v="${t[0]}" class="${k==='twist'?'flip':''}"><span>${t[1]}</span>${t[2]?`<small>${t[2]}</small>`:''}</button>`).join('')}</div>`,'g-studio');wireTop();
   on('.lib button',b=>{if(k!=='twist')return this.choose(k,b.dataset.v);b.classList.add('open');Snd.fx('whoosh');$$('.lib button').forEach(x=>x.onclick=null);setTimeout(()=>this.choose(k,b.dataset.v),1600)});this.timer(()=>this.choose(k,list[0][0]))}},
 approve(){const f=this.f,p=f.pick;
  if(this.s.mode==='silent')p.style='silent';
  if(!p.twist&&this.s.mode!=='silent'&&Math.random()<.35)p.twist=rnd(TWISTS)[0];
  view(`${appBar('غرفة المونتاج')}<div class="edit"><div id="st"></div><div class="tracks">${['ملفات الشخصيات','لقطات البيئة','مسار الحركات','المؤثرات الصوتية','شريط المونتاج'].map(t=>`<div class="track"><span>${t}</span><i></i></div>`).join('')}</div><p class="status" role="status"></p><button class="btn action go" disabled>أكشن!</button></div>`,'g-studio');wireTop();
  const film={pick:{...p},by:{...f.by},custom:{...f.custom},team:this.s.t},st=new Stage($('#st'),ENVS[p.env]);
  /* each bar fills only when that part of the scene is really built */
  const steps=[()=>{film.cast=[CHARS[p.char],...shuffle(CHARS.filter(c=>c!==CHARS[p.char])).slice(0,4)];film.cast.forEach((c,i)=>st.actor(c,220+i*140,{s:.7}));return`${film.cast.length} شخصيات جاهزة`},
   ()=>{st.setEnv(ENVS[p.env]);return ENVS[p.env].name+' مبني بطبقاته'},()=>{film.cues=this.compile(film);return`${film.cues.length} لقطات مرتبة`},()=>{Snd.unlock();Snd.fx('pop');return'الصوت محمّل'},()=>`الفيلم جاهز: ${this.title(film)}`];
  let i=0;const run=()=>{if(!$('.status'))return;$('.status').textContent=steps[i]();$$('.track')[i].classList.add('full');Snd.fx('tick');if(++i<steps.length)setTimeout(run,450);else $('.go').disabled=false};setTimeout(run,300);
  on('.go',()=>{this.s.films.push(film);this.s.rot++;if(this.s.teams.length>1){if(++this.s.t<this.s.teams.length){view(`<div class="pass"><h2>فيلم الفريق ${this.s.t} جاهز</h2><p>لا تعرضوه بعد. دور الفريق ${this.s.t+1}.</p><button class="btn main">التالي</button></div>`,'passing g-studio');return on('.btn',()=>this.newFilm())}return this.screen(0)}this.screen(this.s.films.length-1)})},
 title(f){const h=CHARS[f.pick.char].name.split(' ').slice(0,2).join(' ');return`${h} في ${ENVS[f.pick.env].name}`},
 screen(i){const f=this.s.films[i],teams=this.s.teams.length>1;view(`<div class="cinema"><div id="st"></div><div class="actions"><button class="btn pause">إيقاف مؤقت</button><button class="btn replay">من البداية</button><button class="btn action done">${teams&&i<this.s.films.length-1?'الفيلم التالي':'التقييم'}</button></div></div>`,'g-studio');
  const st=new Stage($('#st'),ENVS[f.pick.env]);this.stage=st;this.run(st,f);
  on('.pause',b=>{st.paused=!st.paused;b.textContent=st.paused?'تابع':'إيقاف مؤقت'});on('.replay',()=>this.screen(i));on('.done',()=>{if(teams&&i<this.s.films.length-1)return this.screen(i+1);this.rate()})},
 async run(st,f){for(const cue of this.compile(f))await cue(st)},
 rate(){const S=this.s,teams=S.teams.length>1,cats=[['film','أكثر فيلم إضحاكاً'],['end','أفضل نهاية'],['char','أفضل شخصية'],['plot','أفضل حبكة'],['use','أكثر استخدام إبداعي للعناصر']];
  if(teams){const films=S.films.slice(-S.teams.length),opts=films.map(f=>({t:`الفريق ${f.team+1}: ${this.title(f)}`,owner:S.teams[f.team]}));let i=0;
   const step=()=>{if(i===cats.length)return this.awards();const[k,t]=cats[i++];ballot(S.players,t,opts,tally=>{tally.forEach((v,j)=>films[j][k]=(films[j][k]||0)+v);step()},'g-studio')};return step()}
  /* one team: no rival to vote for, so the crew scores its own film together */
  const f=S.films.at(-1);view(`${appBar('تقييم الطاقم')}<div class="ballot"><h2>اتفقوا على تقييم ${this.title(f)}</h2>${cats.map(([k,t])=>`<div class="rate" data-k="${k}"><span>${t}</span>${[1,2,3,4,5].map(v=>`<button data-v="${v}" aria-label="${v} من 5">${v}</button>`).join('')}</div>`).join('')}<button class="btn action">اعتمدوا</button></div>`,'g-studio');wireTop();
  on('.rate button',b=>{const r=b.parentElement;f[r.dataset.k]=+b.dataset.v;$$('button',r).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  on('.action',()=>{if(++S.r<S.rounds){S.t=0;view(`<div class="pass"><h2>انتهى العرض ${S.r} من ${S.rounds}</h2><button class="btn main">فيلم جديد</button></div>`,'passing g-studio');return on('.btn',()=>this.newFilm())}this.awards()})},
 awards(){const S=this.s,films=S.films,total=f=>(f.film||0)+(f.end||0)+(f.char||0)+(f.plot||0)+(f.use||0);
  const top_=(k)=>{const m=Math.max(...films.map(k));return films.filter(f=>k(f)===m)},who=(fs,role)=>[...new Set(fs.map(f=>f.by[role]||f.by.char))].join(' و '),name=fs=>fs.map(f=>(S.teams.length>1?`الفريق ${f.team+1}: `:'')+this.title(f)).join(' / ');
  const list=[['جائزة أفضل فيلم',name(top_(total))],['المخرج الأسطوري',who(top_(f=>f.use||0),'style')],['ملك النهايات',who(top_(f=>f.end||0),'fin')],['أفضل كاتب كوميدي',who(top_(f=>f.plot||0),'prob')],['أفضل اختيار شخصية',who(top_(f=>f.char||0),'char')],['جائزة الجمهور',name(top_(f=>f.film||0))]];
  view(`${appBar('حفل الجوائز')}<div class="gala">${TROPHY}<h1>مهرجان احسمها للرسوم</h1>${list.map(([t,n],i)=>`<div class="award" style="animation-delay:${i*.4}s"><span>${t}</span><b>${esc(n)}</b></div>`).join('')}<button class="btn action">إنتاج جديد</button></div>`,'g-studio');wireTop();Snd.stopMusic();Snd.fx('tada');on('.action',()=>this.setup())}
};

/* Scene director: turns picks into a list of async cues (intro, hero, problem, escalation, ending, credits). */
const itemSVG=(p,s=.55)=>`<g transform="scale(${s})">${p.item.startsWith('OBJ:')?OBJ[p.item.slice(4)]:''}</g>`;
/* problem beats. x = {st,h(hero),b,c(extras),p(problem),say,item(x,y,s)} */
const PLAYS={
 async wrong({st,h,b,item}){h.do('wave');await st.wait(.7);b.holding(null);const g=item(900,300,.55);b.do('carry');g.follow=b;g.dx=45;g.dy=-110;await b.go(h.x+120);g.follow=null;b.do('give');await st.move(g,h.x+65,370,.6);h.emote('shock').do('surprise')},
 async many({st,h,item}){h.do('wave');await st.wait(.5);for(let i=0;i<24;i++){const row=i/8|0;item(440+(i%8)*48+row*12,440-row*55,.3,true);await st.wait(i<4?.3:.07)}h.emote('shock').do('surprise')},
 async bag({st,h,item}){h.holding('case').do('look');await st.wait(1.2);h.do('give');await st.wait(.6);h.holding(null);for(let i=0;i<6;i++){const g=item(h.x+50,370,.4);st.move(g,430+i*60,440-(i%2)*30,.7);Snd.fx('boing');await st.wait(.18)}h.emote('shock').do('surprise')},
 async place({st,h,b,c}){h.do('wave').emote('happy');await h.go(470);b.turn(470).do('puzzled').emote('confused');c.turn(470).do('puzzled').emote('confused');await st.wait(.8);h.do('bow');await st.wait(1)},
 async boss({st,h,b,c,item}){const g=item(h.x+50,360,.3);g.follow=h;g.dx=50;g.dy=-115;h.do('look').emote('confused');await Promise.all([b.go(h.x+115),c.go(h.x-115)]);b.turn(h.x).do('bow');c.turn(h.x).do('bow');await st.wait(1.2);b.do('give');c.do('celebrate')},
 async literal({st,h,b,c,item}){h.do('talk');await st.wait(.8);for(const[a,i]of[[b,0],[c,1]]){const g=item(a.x,300,.6);g.follow=a;g.dx=30;g.dy=-190;a.do('carry')}await Promise.all([b.go(h.x+130),c.go(h.x-130,'run')]);h.emote('shock').do('surprise')},
 async broken({st,h,item}){const g=item(580,420,.8);h.turn(580).do('look');for(let i=0;i<3;i++){Snd.fx('buzz');await st.wait(.35);st.shake()}h.do('celebrate').emote('smug');await st.wait(1);h.do('give');await st.move(g,560,330,.4);await st.move(g,590,420,.4);Snd.fx('boing');h.emote('sad').do('sad')},
 async outfit({st,h,b,c,p}){h.g.querySelector('.head').insertAdjacentHTML('beforeend',HATS[p.item]('#2a1a14'));h.do('bow').emote('smug');st.flash();await st.wait(.8);b.turn(h.x).do('surprise').emote('shock');c.turn(h.x).do('puzzled').emote('confused');await h.go(500)},
 async message({st,h,b,item}){const g=item(h.x+45,365,.3);g.follow=h;g.dx=45;g.dy=-110;Snd.fx('ding');h.do('look');await st.wait(1);h.emote('confused').do('think');await st.wait(1);h.emote('happy');await h.go(580,'run');b.turn(h.x).do('puzzled')},
 async surprise({st,h,b,item}){const g=item(h.x,380,.55);g.follow=h;g.dx=-45;g.dy=-90;h.do('walk').emote('smug');await h.go(520);b.turn(520).do('look');await st.wait(.6);g.follow=null;await st.move(g,b.x-60,420,.7);Snd.fx('boing');h.emote('shock').do('surprise');b.emote('shock').do('surprise')},
 async chase({st,h,b,item}){const g=item(h.x+70,420,.5);h.emote('shock');for(const x of[720,280,700]){st.move(g,x,420,.8);Snd.fx('whoosh');await h.go(x+(x>500?-90:90),'run')}h.do('react');b.do('celebrate').emote('happy')},
 async stuck({st,h,b,item}){const g=item(h.x,400,.75);g.follow=h;g.dx=5;g.dy=-80;h.do('react').emote('shock');await h.go(520);h.do('react');b.turn(h.x).do('look').emote('confused');await st.wait(1.4)},
 async speech({st,h,b,c,item}){await h.go(500);const g=item(545,365,.3);g.follow=h;g.dx=45;g.dy=-110;b.turn(500).do('sit');c.turn(500).do('sit');h.do('talk').emote('happy');await st.wait(1.8);b.emote('confused');c.do('puzzled').emote('confused')},
 async sleep({st,h,b,item}){h.do('think').emote('smug');item(h.x+55,440,.5);await st.wait(.8);h.do('sit').emote('smug');h.p.brows.setAttribute('d','M-19 -10 h13 M6 -10 h13');h.eyeS=.12;await b.go(h.x+120);b.turn(h.x).do('wave').emote('shock');await st.wait(1.2)},
 async food({st,h,b,item}){const g=item(580,420,.55);await h.go(520);h.turn(580).do('give').emote('happy');await st.move(g,h.x+10,310,.5);g.remove();h.do('talk').emote('smug');for(let i=0;i<4;i++){Snd.fx('pop');await st.wait(.22)}b.turn(h.x).do('surprise').emote('angry')},
 async lost({st,h,b,c,item}){item(h.x,235,.25).follow=h;const g=st.props.at(-1);g.dx=4;g.dy=-235;h.emote('sad');for(const x of[300,700,500]){await h.go(x,'run');h.do('look');await st.wait(.5)}b.turn(500).do('wave');c.turn(500).do('react').emote('happy')},
 async dance({st,h,b,c,item}){item(680,420,.45);await h.go(500);h.do('celebrate').emote('happy');Snd.music('party');await st.wait(1.5);b.turn(500).do('puzzled').emote('confused');c.turn(500).do('surprise').emote('shock');await st.wait(1.2);Snd.music('studio')},
 async queue({st,h,b,c,item}){await Promise.all([b.go(620),c.go(720)]);b.turn(h.x);c.turn(h.x);await h.go(510);item(h.x+50,370,.35);h.turn(400).do('talk');await st.wait(1);b.do('react').emote('angry');c.do('sad').emote('angry')},
 async photo({st,h,b,c,item}){const g=item(h.x+55,360,.3);g.follow=h;g.dx=55;g.dy=-120;await Promise.all([b.go(590),c.go(690)]);h.do('give').emote('happy');await st.wait(.6);for(let i=0;i<3;i++){Snd.fx('shutter');st.flash();await st.wait(.6)}b.do('sad').emote('angry');c.emote('confused')}
};
/* ending beats. x adds d, e (more extras), f(finale) */
const ENDS={
 async party({st,all,h}){Snd.music('party');confetti(st);for(const a of all)a.do('celebrate').emote('happy');st.drop(`<g>${PROPS.balloons()}</g>`,260,470);st.drop(`<g>${PROPS.balloons()}</g>`,740,470);await st.wait(2.5);h.emote('confused')},
 async boss({st,h,rest}){await h.go(500);h.g.querySelector('.head').insertAdjacentHTML('beforeend',HATS.crown('#2a1a14'));Snd.fx('tada');await Promise.all(rest.map((a,i)=>a.go(i%2?620+i*40:380-i*40)));rest.forEach(a=>a.turn(500).do('bow'));h.do('surprise').emote('shock');await st.wait(2)},
 async misunder({st,all}){all.forEach(a=>a.do('think').emote('confused'));await st.wait(1.3);Snd.fx('ding');all.forEach(a=>a.do('surprise').emote('shock'));await st.wait(1);all.forEach(a=>a.do('celebrate').emote('happy'));await st.wait(1)},
 async late({st,h,rest,extra}){const z=extra(1120);z.holding('case');await z.go(760,'run');z.do('puzzled').emote('confused');[h,...rest].forEach(a=>a.turn(760).emote('angry'));await st.wait(2)},
 async copy({st,h,rest}){await h.go(500);for(const act of['wave','celebrate','react']){h.do(act).emote('happy');await st.wait(.6);rest.forEach(a=>a.do(act).emote('happy'));await st.wait(.9)}h.do('puzzled').emote('confused');await st.wait(.6)},
 async meeting({st,h,rest}){Snd.fx('stamp');st.drop(PROPS.screen('#e3b66d'),500,470);await st.wait(.4);const t=await st.drop(PROPS.longtable(),500,560);await Promise.all(rest.map((a,i)=>a.go([300,700,400,600][i%4])));rest.forEach(a=>a.turn(500).do('sit').emote('neutral'));st.layer.appendChild(t.g);await h.go(500);h.do('talk').emote('smug');await st.wait(1.8)},
 async witness({st,h,rest,extra}){const z=extra(1120,c=>c.sp==='c');await z.go(690);z.do('talk').emote('smug');st.camera(690,1.5,.8);await st.wait(1.8);await st.camera(500,1,.8);[h,...rest].forEach(a=>a.turn(690).do('surprise').emote('shock'));await st.wait(1)},
 async fluke({st,h,rest}){h.do('look');await st.wait(.8);h.do('surprise');st.shake();Snd.fx('boing');st.flash();await st.wait(.7);st.props.forEach((p,i)=>st.move(p,-120+(i%2)*1240,p.y,.7));h.do('celebrate').emote('smug');rest.forEach(a=>a.do('wave').emote('happy'));await st.wait(1.8)},
 async reverse({st,h,rest}){rest.forEach(a=>a.turn(h.x).do('talk').emote('happy'));await st.wait(1.2);await st.drop(`<g transform="scale(.6)">${TROPHY.replace(/<\/?svg[^>]*>/g,'')}</g>`,h.x+80,410);Snd.fx('tada');h.do('surprise').emote('confused');rest.forEach(a=>a.do('celebrate'));await st.wait(2)},
 async had({st,h,rest,item}){h.do('look');await st.wait(.8);h.do('puzzled').emote('confused');await st.wait(.8);st.camera(h.x,1.6,1);item(h.x+40,370,.3);Snd.fx('ding');h.do('surprise').emote('shock');await st.wait(1.6);rest.forEach(a=>a.do('sad').emote('angry'));await st.camera(500,1,.8)},
 async flee({st,h,rest}){h.emote('smug');await h.go(h.x-60);h.do('look');await st.wait(.8);h.go(-140,'run');await st.wait(.4);await Promise.all(rest.map((a,i)=>a.go(-140-i*90,'run')));await st.wait(.6)},
 async rain({st,all,item}){for(let i=0;i<22;i++){const g=item(230+Math.random()*540,-80,.3+Math.random()*.2);st.move(g,g.x,400+Math.random()*120,.6);if(i%3==0)Snd.fx('boing');await st.wait(.11)}all.forEach(a=>a.do('react').emote('shock'));st.shake();await st.wait(1.6)},
 async sleepall({st,all}){for(const a of all){a.do('sit').emote('smug');a.eyeS=.12;Snd.fx('pop');await st.wait(.45)}st.host.classList.add('night');await st.wait(2)},
 async dance2({st,all}){Snd.music('party');all.forEach((a,i)=>a.do(i%2?'celebrate':'wave').emote('happy'));confetti(st);for(let i=0;i<4;i++){await Promise.all(all.map((a,k)=>a.go(a.x+((i+k)%2?45:-45),'walk',160)));all.forEach((a,k)=>a.do((i+k)%2?'celebrate':'react'))}},
 async tv({st,all,h}){const cam=await st.drop(PROPS.camera(),790,520);Snd.fx('shutter');st.flash();all.forEach(a=>a.turn(790).do('wave').emote('happy'));await st.wait(1.4);h.do('bow');confetti(st);await st.wait(1.5)},
 async food2({st,all}){await st.drop(PROPS.longtable(),500,545);for(let i=0;i<4;i++){await st.drop(`<g transform="scale(.3)">${OBJ[['البيتزا','الدلة','الكعكة','التمرة'][i]]}</g>`,380+i*80,435)}all.forEach(a=>a.turn(500).do('celebrate').emote('happy'));await st.wait(2)},
 async frozen({st,all}){const z=all[1];z.do('look').emote('angry');await st.wait(.6);Snd.fx('stamp');all.forEach(a=>{a.do(rnd(['surprise','wave','think','carry'])).emote('shock');a.draw(st.t+.3)});const live=st.actors;st.actors=[];await st.wait(2.2);st.actors=live;all.forEach(a=>a.do('idle'))},
 async hero({st,h,rest}){await h.go(500);await Promise.all(rest.map((a,i)=>a.go([440,560,360,640][i%4],'run')));rest.forEach(a=>a.do('celebrate').emote('happy'));h.do('surprise').emote('shock');Snd.fx('tada');for(let i=0;i<3;i++){await st.tween(.35,k=>h.y=476-Math.sin(k*Math.PI)*120)}await st.wait(.5)}
};
function confetti(st){if(!CFG.motion)return;const d=document.createElement('div');d.className='confetti';d.innerHTML=[...Array(36)].map((_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${Math.random()}s;background:${['#e3b66d','#65c8c6','#ff9568','#6854d9','#f8f5f0'][i%5]}"></i>`).join('');st.host.appendChild(d)}

Studio.compile=function(f){const p=f.pick,pr=PROBLEMS[p.prob],fi=FINALES[p.fin],env=ENVS[p.env],hc=CHARS[p.char],cast=f.cast||[hc,...shuffle(CHARS.filter(c=>c!==hc)).slice(0,4)];f.cast=cast;
 const tw=p.twist,silent=p.style==='silent'||tw==='silent',epic=p.style==='epic'||tw==='epic',speed=p.style==='action'?1.35:p.style==='docu'?.85:1;let x;
 const say=async(a,t,d)=>{if(silent){a.do('react');await x.st.wait(1)}else await a.say(t,d)};
 const slate=(st,t)=>{Snd.fx('clap');st.title(`<small>${t}</small>`,'slate');return st.wait(1).then(()=>st.title(''))};
 const intro=async st=>{st.speed=speed;st.setEnv(env);st.host.className='stage st-'+(p.style||'classic');Snd.music(epic?'epic':'studio');st.cam={x:250,y:281,z:1.35};st.camera(700,1.2,3.2);
  st.title(`<small>يقدم فريق الإنتاج: ${[...new Set(Object.values(f.by))].map(esc).join(' · ')}</small><h2>${this.title(f)}</h2>`,'big');Snd.fx(epic?'drum':'ding');await st.wait(3.2);st.title('');await st.camera(500,1,1)};
 const meet=async st=>{const h=st.actor(hc,-80),b=st.actor(cast[1],1080,{face:-1}),c=st.actor(cast[2],1180,{face:-1,y:462,s:.9});x={st,h,b,c,p:pr,item:(a,y,s,big)=>st.prop(itemSVG(pr,s),a,y)};await slate(st,'المشهد الأول');
  await Promise.all([h.go(340,p.style==='action'?'run':'walk'),b.go(650),c.go(760)]);h.do(hc.intro).emote('happy');st.camera(340,1.6,.9);st.title(`<b>${hc.name}</b>`,'lower');await st.wait(2);st.title('');await st.camera(500,1,.8);await say(h,env.name+'... يوم هادئ إن شاء الله',2)};
 const problem=async st=>{await slate(st,'المشكلة');st.title(`<p>${pr.text}</p>`,'lower');st.camera(500,1.12,1.2);await (PLAYS[pr.k]||PLAYS.wrong)(x);st.camera(x.h.x,1.55,.5);Snd.fx(epic?'drum':'boing');x.h.emote('shock');await st.wait(.8);await say(x.h,f.custom.prob||pr.line,1.8);st.title('');await st.camera(500,1,.8)};
 const escalate=async st=>{const{h,b,c}=x;if(tw==='misread'){[b,c].forEach(a=>a.do('celebrate').emote('happy'));await say(b,'ما شاء الله، أحلى فكرة!',2)}else{b.turn(h.x).do('react').emote('shock');await say(b,'وش اللي قاعد يصير؟!',1.7);c.turn(h.x).do('talk').emote('angry');await say(c,'أنا ما لي دخل',1.5)}
  if(tw==='guest'){st.title('<p>ضيف مفاجئ</p>','lower');const g=st.actor(cast[3],-90);x.d=g;await g.go(200,'run');g.do('wave').emote('happy');await say(g,'وصلت في وقتي؟',1.8);st.title('')}
  if(tw==='prop'){const g=await st.drop(`<g transform="scale(.7)">${OBJ[rnd(Object.keys(OBJ))]}</g>`,250,420);st.shake();h.turn(250).do('look');await st.wait(1.2)}
  h.turn(600).do('puzzled').emote('confused');await st.wait(1)};
 const ending=async st=>{await slate(st,'النهاية');st.title(`<p>${fi.text}</p>`,'lower');st.speed=speed;const{h,b,c}=x;const d=x.d||st.actor(cast[3],-90);if(!x.d)await d.go(210,'run');const rest=[b,c,d],all=[h,...rest];
  const extra=(at,filter)=>st.actor((filter&&CHARS.find(filter))||cast[4],at,{face:-1});
  await ENDS[fi.k]({...x,d,rest,all,extra});await say(st.actors.includes(h)&&h.x>0&&h.x<1000?h:rest.find(a=>a.x>0&&a.x<1000)||h,f.custom.fin||fi.line,1.8);st.title('')};
 const freeze=async st=>{if(tw==='double'){st.flash();const z=st.actor(cast[4],500,{y:600,s:1.7});st.title('<p>لحظة... باقي شي</p>','lower');await st.tween(.5,k=>z.y=600-60*k);z.do('wave').emote('smug');await say(z,'مين بيدفع الحساب؟',2)}
  if(tw==='retake'){st.host.classList.add('sepia');st.title('<p>إعادة من زاوية ثانية</p>','lower');Snd.fx('rewind');st.world.style.transformOrigin='center';st.speed=.45;st.camera(x.h.x,2,1);x.h.do('surprise').emote('shock');await st.wait(1.6);st.speed=speed;st.host.classList.remove('sepia');await st.camera(500,1,.6)}
  Snd.fx('shutter');st.flash();st.paused=true;st.host.classList.add('frozen');st.title(`<h2>النهاية</h2><p>${fi.text}</p>`,'big');await new Promise(r=>{const t=setTimeout(r,2800);Life.add(()=>clearTimeout(t))});st.paused=false;st.host.classList.remove('frozen')};
 const credits=async st=>{const rows=Object.keys(ROLES).filter(k=>f.by[k]).map(k=>`<p><span>${ROLES[k][0]}</span>${esc(f.by[k])}</p>`).join('');st.host.classList.remove('night');st.title(`<div class="roll-credits"><h2>${this.title(f)}</h2>${rows}<p><span>البطولة</span>${hc.name}</p></div>`,'credits');Snd.stopMusic();Snd.fx('tada');await st.wait(5)};
 return[intro,meet,problem,escalate,ending,freeze,credits]};

const COVERS=[
 ['objects-on-trial','محكمة الأشياء','المنبه متهم، والوسادة شاهدة','من 3 إلى 15',Court,
  `<svg viewBox="0 0 320 200" class="cv cv-court">${R(0,0,320,200,'#2a1440')}${[30,290].map(x=>R(x-14,0,28,160,'#d9c8a2')+R(x-20,20,40,10,'#e3b66d')).join('')}${R(0,155,320,45,'#6b4128')}<g transform="translate(160 112) scale(.55)">${OBJ['المنبه']}</g>${R(90,150,140,50,'#4d2c1c',6)}${R(84,144,152,10,'#c9974f',3)}<g class="hammer">${R(232,70,62,12,'#c9974f',5)}${R(220,56,24,40,'#8a5a32',6)}</g></svg>`],
 ['reverse-story','القصة بالعكس','ابدأ من النهاية وارجع','من 2 إلى 12',Reverse,
  `<svg viewBox="0 0 320 200" class="cv cv-rev">${R(0,0,320,200,'#171128')}<g class="reel">${R(-80,52,560,100,'#08060f')}${[...Array(24)].map((_,i)=>R(-72+i*23,60,11,9,'#f8f5f0',2)+R(-72+i*23,135,11,9,'#f8f5f0',2)).join('')}${['#6854d9','#ff9568','#3f8f8c','#6854d9','#ff9568','#3f8f8c'].map((c,i)=>R(-70+i*92,76,82,52,c,4)).join('')}</g><g transform="translate(160 102)">${C(0,0,42,'#171128','stroke="#ff9568" stroke-width="5"')}<g class="hh">${P('M0 0v-20','none','#f8f5f0',6)}</g><g class="mm">${P('M0 0v-30','none','#65c8c6',4)}</g></g></svg>`],
 ['who-wrote-the-script','من كتب السيناريو؟','اختاروا سراً وشاهدوا الفيلم','من 2 إلى 12',Studio,
  `<svg viewBox="0 0 320 200" class="cv cv-studio">${R(0,0,320,200,'#0c0d19')}${[0,1,2].map(i=>P(`M${i*22} 0h22q-8 100 6 200h-34Z`,i%2?'#8b2f4f':'#a53a5c')+P(`M${298-i*22} 0h22v200h-28q14 -100 6 -200Z`,i%2?'#8b2f4f':'#a53a5c')).join('')}<path class="beam" d="M150 0h20l70 200h-160Z" fill="#e3b66d" opacity=".14"/>${R(100,92,120,76,'#1d1e33',6)}<g class="slate">${R(98,70,124,18,'#f8f5f0',3)}${[0,1,2,3].map(i=>P(`M${112+i*30} 70l12 18`,'none','#0c0d19',9)).join('')}</g>${P('M118 114h84 M118 132h60 M118 150h72','none','#65c8c6',6)}</svg>`]];
function route(){Snd.stopMusic();document.body.classList.remove('rewinding');const id=window.EH_PP_ID;const c=COVERS.find(c=>c[0]===id);if(!c){location.replace('/party');return}document.title=c[1]+' | احسمها';c[4].setup()}
document.body.classList.toggle('calm',!CFG.motion);


route();
