'use strict'
const $=i=>document.getElementById(i),main=document.querySelector('main'),bar=$('bar'),panel=$('panel'),veil=$('veil'),board=$('board'),esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),pad=n=>String(n).padStart(2,'0'),btn=(t,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+t+'</button>',closeBtn=btn('✕','closeView()','close')
let S,host=false,me='host',peer,up,online=false,link='',conns=new Map(),view='',popTimer,started=false,mode=0,first=null,drag=null,s=1,z=1,x=0,y=0,localName='Koso',current=0,oldStage='',lastMove=0
const colors=['#efc273','#89e3ce','#a9beff','#ff9890','#f6b9ee','#c9ea8c','#e6c6ff','#8fd9ff','#ffba93','#ddd']
function toast(t){$('toast').textContent=t;clearTimeout(popTimer);popTimer=setTimeout(()=>$('toast').textContent='',2800)}
function show(v,h,cls=''){panel.querySelectorAll('audio').forEach(a=>a.pause());view=v;panel.dataset.view=v;panel.className=cls;panel.innerHTML=h;veil.hidden=false;panel.scrollTop=0}
function closeView(){setTimeout(mixMusic,0);panel.querySelectorAll('audio').forEach(a=>a.pause());if(!S||S.stage!=='play')return;if(view==='notes')send('release');view='';veil.hidden=true}
onkeydown=e=>{if(e.key==='Escape'&&S?.stage==='play')closeView()}
const invited=location.hash.slice(1).match(/^f[a-z0-9-]{8,60}$/)?.[0]
// V6.1 saved the default effects volume on every start.
if(localStorage.getItem('faMix62')!=='1'){
 if(localStorage.getItem('faVolume')==='0.25')localStorage.setItem('faVolume','0.15')
 localStorage.setItem('faMix62','1')
}
if(localStorage.getItem('faMix63')!=='1'){
 if(localStorage.getItem('faVolume')==='0.15')localStorage.setItem('faVolume','0.1')
 if(localStorage.getItem('faMusic')==='18')localStorage.setItem('faMusic','10')
 localStorage.setItem('faMix63','1')
}
let effectsVolume=Number(localStorage.getItem('faVolume')??.10)
function audioUrl6(key){return window.sounds?.[key]||'audio/'+key+((window.cast6||[]).includes(String(key))?'.wav':'.mp3')}
function sound(key){return new Audio(audioUrl6(key))}
const rain=sound('rain'),paper=sound('paper')
rain.loop=true
function volumeEffects(v){effectsVolume=v;localStorage.setItem('faVolume',v);rain.volume=v*.38;paper.volume=v*.75}
const music=sound('noir')
music.loop=true
music.volume=0
let musicLevel=Number(localStorage.getItem('faMusic')??10),musicMuted=localStorage.getItem('faMute')==='1',musicFade=0
function mixMusic(){
 cancelAnimationFrame(musicFade)
 const active=started&&(S?.stage==='play'||(S?.stage==='end'&&chapter<film.length))&&!document.hidden&&view!=='lost'&&!musicMuted&&musicLevel>0
 if(!active){music.pause();music.volume=0;return}
 const speech=[...document.querySelectorAll('#audioSlot audio,#groupPlayer audio')].some(a=>!a.paused&&!a.ended)
 const target=musicLevel/100*(speech?.16:1),from=music.volume,begin=performance.now(),duration=target<from?180:750
 if(music.paused)music.play().catch(()=>{})
 function step(now){let f=Math.min(1,Math.max(0,(now-begin)/duration));music.volume=from+(target-from)*f;if(f<1)musicFade=requestAnimationFrame(step)}
 musicFade=requestAnimationFrame(step)
}
function changeMusic(n){
 if(n===undefined){musicMuted=!musicMuted;if(!musicLevel){musicLevel=10;musicMuted=false}}
 else{musicLevel=n;musicMuted=!n}
 localStorage.setItem('faMusic',musicLevel);localStorage.setItem('faMute',+musicMuted)
 $('musLevel').value=musicLevel;$('musOut').textContent=musicLevel+' %';$('musToggle').textContent=musicMuted?'Musik einschalten':'Stummschalten';mixMusic()
}
function soundPanel(){
 return '<div class="mix"><label for="musLevel">Hintergrundmusik</label><output id="musOut">'+musicLevel+' %</output><input id="musLevel" type="range" min="0" max="100" value="'+musicLevel+'" oninput="changeMusic(+this.value)"><button id="musToggle" onclick="changeMusic()">'+(musicMuted?'Musik einschalten':'Stummschalten')+'</button><label for="foley">Regen und Papier</label><output id="fxOut">'+Math.round(effectsVolume*100)+' %</output><input id="foley" type="range" min="0" max="100" value="'+Math.round(effectsVolume*100)+'" oninput="volumeEffects(this.value/100);document.getElementById(\'fxOut\').textContent=this.value+\' %\'"></div>'
}
for(const ev of ['play','pause','ended'])document.addEventListener(ev,e=>{if(e.target instanceof HTMLAudioElement)mixMusic()},true)
document.addEventListener('visibilitychange',mixMusic)
document.addEventListener('pointerdown',()=>{if(music.paused&&started)mixMusic()})

function ambience(){mixMusic();volumeEffects(effectsVolume);rain.play().catch(()=>{})}
function rustle(){if(!effectsVolume)return;paper.currentTime=0;paper.play().catch(()=>{})}
document.addEventListener('pointerdown',()=>{if(started&&S?.stage==='play'&&rain.paused)ambience()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)rain.pause();else if(started&&S?.stage==='play')ambience()})
function start(){
show('start','<div class="cover"><div class="brand"><svg aria-hidden="true" viewBox="0 0 52 36" width="52" height="36" fill="none" stroke="currentColor" stroke-width="3"><path d="M2 16v4m5-9v14m5-20v26m5-22v18m5-24v30m5-19v8m5-12v16m5-21v26m5-20v14m5-9v4"/></svg>Fallakte <span>01</span></div><h1>Die letzte <br>Sendung</h1><p>Ein Journalist ist tot. Seine Stimme ist noch zu hören.</p><div class="entry"><input id=who aria-label="Dein Name" maxlength=16 placeholder="Dein Name" value="'+esc(localStorage.getItem('faName')||'')+'">'+btn(invited?'Beitreten':'Neuen Raum erstellen','connect()','gold')+(invited?'':btn('Allein testen','init(false)')+(localStorage.getItem('faSave')?btn('Spielstand laden','connect(true)')+btn('Lokal fortsetzen','init(true)'):''))+'</div><div id=status></div><div class=details>2–10 Personen · Hörspiel mit Mitschriften<br>Am besten im Querformat</div></div>')
}
function nameInput(){localName=$('who')?.value.trim()||'Gast';localStorage.setItem('faName',localName)}
function connect(resume=false){
if(peer)return;nameInput();$('status').textContent='Verbinde …'
const id='f'+crypto.randomUUID()
peer=new Peer(id,{debug:0})
peer.on('disconnected',()=>{if(online&&!peer.destroyed)toast('Vermittlungsserver getrennt. Bestehende Verbindungen bleiben aktiv.')})
peer.on('error',e=>{toast('Verbindung fehlgeschlagen · '+e.type);if(!S){$('status').textContent='Bitte neu laden oder lokal testen.';peer.destroy();peer=null}})
peer.on('open',()=>{
online=true
if(invited){me=id;up=peer.connect(invited,{reliable:true});up.on('open',()=>up.send({t:'join',a:localName}));setTimeout(()=>{if(!S&&up&&!up.open)$('status').textContent='Keine direkte Verbindung. Prüft den Raumlink und versucht ein anderes Netz.'},15000);up.on('data',receive);up.on('close',()=>lost())}
else{link=location.href.split('#')[0]+'#'+id;init(resume);peer.on('connection',c=>{
const k=c.peer;if(!/^f[a-z0-9-]{8,60}$/.test(k))return
c.on('data',m=>{if(m?.t==='join'&&!conns.has(k)){
if(Object.keys(S.users).length>=10||S.stage==='end'){c.send({t:'reject'});return}
conns.set(k,c);S.users[k]={name:String(m.a).slice(0,16),color:colors.find(a=>!Object.values(S.users).some(u=>u.color===a))};sync()
}else if(conns.get(k)===c)act(k,m)})
c.on('close',()=>drop(k));c.on('error',()=>drop(k))
})}
})
}
function lost(){if(S?.stage==='end'){soloReview=true;screenFilm(chapter);return}music.pause();rain.pause();stopGroup();show('lost','<h2>Verbindung zum Host getrennt</h2>'+btn('Neu verbinden','location.reload()'))}
function drop(k){if(!conns.delete(k))return;delete S.users[k];delete S.votes[k];if(S.writer===k)S.writer=null;for(let i in S.locks)if(S.locks[i]===k)delete S.locks[i];sync()}
function init(resume){
if(!online){nameInput();peer?.destroy();peer=null}
host=true
const places=[[158,168,-7],[62,178,-13],[234,504,8],[1500,490,-7],[1850,550,7],[1490,75,6],[1850,90,-9],[2130,145,2],[959,402,8]]
let spots=docs.map((_,i)=>{let j=i-9;return [...(places[i]||[95+(j%9)*390,1080+Math.floor(j/9)*420,Math.random()*24-12]),i+4]})
spots[17]=[521,149,6,55];spots[35]=[980,148,10,2];spots[23]=[606,435,-6,56];spots[1][3]=1;spots[7]=[2150,530,-4,12];spots[46]=[2700,1250,7,8];spots[45]=[3100,1250,-9,9]
;[9,10,11,12,13,14,15,16,18,19].forEach((i,j)=>spots[i]=[2460+j%4*332,110+Math.floor(j/4)*313,(j%3-1)*8,i+5])
S=resume?JSON.parse(localStorage.getItem('faSave')):{spots,notes:'',edges:[],archive:[],top:60,help:0,elapsed:0,pin:false,marks:{},seen:[]}
S.cleared??=Array(6).fill(false);Object.assign(S,{users:{host:{name:localName,color:colors[0]}},writer:null,locks:{},votes:{},stage:'lobby',resume})
render()
}
function save(){if(host&&S.stage==='play')localStorage.setItem('faSave',JSON.stringify({...S,elapsed:Date.now()-S.since}))}
function copy(){navigator.clipboard?.writeText(link).then(()=>toast('Link kopiert')).catch(()=>toast('Link im Feld markieren'))}
function invite(){return link?'<input readonly onclick="this.select()" value="'+esc(link)+'">'+btn('Link kopieren','copy()'):''}
function roster(){return Object.values(S.users).map(u=>'<span style="color:'+u.color+'">● '+esc(u.name)+'</span>').join(' ')}
function lobby(){show('lobby','<small>FALL 01　 /　 ERMITTLUNGSTEAM</small><h1>Die letzte Sendung</h1>'+invite()+'<p>'+roster()+'</p>'+(host?btn(S.resume?'Fortsetzen':'Zur Einleitung',"send(\'begin\')",'gold'):'Der Host startet den Fall.')+'<p>Der Host bleibt im Spiel. Ein neuer Fall ersetzt beim Start den lokalen Spielstand.</p>')}
function brief(){if(view==='brief'&&S.stage==='intro')return;show('brief',(S.stage==='play'?closeBtn:'')+'<small>MÜNCHEN　 /　 13.11.2026</small><h1>Die letzte Sendung</h1><div id=audioSlot></div><p style="white-space:pre-line">'+intro+'</p><p>Zieht am Holz, um über den Tisch zu fahren. Tippt auf ein Beweisstück zum Lesen. Mit dem Mausrad oder ± zoomt ihr. Die Prozenttaste zeigt den ganzen Tisch. Über die Ablage findet ihr jede Akte.</p>'+(S.stage==='play'?'':host?btn('Beginnen',"send(\'play\')",'gold'):'Warte auf den Host …'));attachAudio(-1,S.stage==='intro')}
function room(){show('room',closeBtn+'<h2>Ermittlungsteam</h2>'+soundPanel()+invite()+'<p>'+roster()+'</p>'+ (host?'Der Spielstand wird automatisch in diesem Browser gespeichert. '+btn('Jetzt speichern',"save();toast(\'Gespeichert\')"):'')+btn('Zur Einleitung','brief()')+btn('Tisch zentrieren','home();closeView()'))}
function send(t,a){if(host)act(me,{t,a});else if(up?.open)up.send({t,a})}
function relay(m,except){for(const [k,c] of conns)if(k!==except&&c.open)c.send(m)}
function sync(){relay({t:'state',a:S});render();save()}
function receive(m){if(S?.stage==='end'&&!soloReview){if(m.t==='chapter'){screenFilm(m.n);return}if(m.t==='pauseFilm'){transport(m.pause,m.pos);return}}if(m.t==='listen'){listen(m.a);return}if(m.t==='state'){S=m.a;render()}else if(m.t==='reject')show('rejected','Der Raum ist voll oder geschlossen.');else if(m.t==='move')motion(m)}
const valid=i=>Number.isInteger(i)&&!!docs[i]
function act(k,m){
if(!S.users[k]||!m)return
let {t,a}=m,admin=k==='host',i=a?.i
if(t==='begin'&&admin&&S.stage==='lobby'){S.stage=S.resume?'play':'intro';S.since=Date.now()-S.elapsed}
else if(t==='play'&&admin&&S.stage==='intro'){S.stage='play';S.since=Date.now()}
else if(S.stage!=='play')return
else if(t==='listen'&&Number.isInteger(a)&&a>=32&&a<=42){relay({t,a});listen(a);return}
else if(t==='turn'&&valid(a)&&!S.locks[a])S.spots[a][2]=(S.spots[a][2]+15)%360
else if(t==='move'){
if(!Number.isFinite(a.x)||!Number.isFinite(a.y))return
let msg={t,k,a:{x:a.x,y:a.y,i:S.locks[i]===k?i:null,l:a.l,b:a.b}}
motion(msg);relay(msg,k);return
}
else if(t==='grab'&&valid(a)&&!S.locks[a]&&!Object.values(S.locks).includes(k)){S.locks[a]=k;if(S.top>=385){S.spots.slice().sort((a,b)=>a[3]-b[3]).forEach((p,i)=>p[3]=i+1);S.top=50}S.spots[a][3]=++S.top}
else if(t==='put'&&valid(i)&&S.locks[i]===k){if(Number.isFinite(a.x)&&Number.isFinite(a.y)){S.spots[i][0]=a.x;S.spots[i][1]=a.y}delete S.locks[i]}
else if(t==='write'&&!S.writer)S.writer=k
else if(t==='notes'&&S.writer===k)S.notes=String(a).slice(0,6000)
else if(t==='release'&&S.writer===k)S.writer=null
else if(t==='archive'&&valid(a)&&!S.locks[a])S.archive=S.archive.includes(a)?S.archive.filter(v=>v!==a):[...S.archive,a]
else if(t==='edge'&&Array.isArray(a)&&a.length===2&&a.every(valid)&&a[0]!==a[1]){let e=a.sort((u,v)=>u-v).join('-');S.edges=S.edges.includes(e)?S.edges.filter(v=>v!==e):[...S.edges,e]}
else if(t==='mark'&&valid(a))S.marks[a]=((S.marks[a]||0)+1)%4
else if(t==='seen'&&valid(a)&&!S.seen.includes(a))S.seen.push(a)
else if(t==='pin'&&a==='1710')S.pin=true
else if(t==='help'&&S.help<3)S.help++
else if(t==='suspect'&&Number.isInteger(i)&&i>=0&&i<names.length&&typeof a.value==='boolean')S.cleared[i]=a.value
else if(t==='vote'&&questions[i]?.[2]?.[a.v]&&Number.isInteger(i)&&Number.isInteger(a.v)){(S.votes[k]??={})[i]=a.v}
else if(t==='end'&&admin&&questions.every((q,j)=>q[2][S.votes.host?.[j]])){S.stage='end';S.elapsed=Date.now()-S.since;localStorage.removeItem('faSave')}
else return
sync()
}
let prevEdges=0;function render(){
if(S.stage==='lobby')return lobby()
if(S.stage==='intro')return brief()
if(S.stage==='end'){if(oldStage!=='end')result(false);oldStage='end';return}
if(!started){panel.querySelectorAll('audio').forEach(a=>a.pause());started=true;ambience();veil.hidden=true;view='';main.style.display='block';main.style.animation='lamp 1.4s';resize();build();if(innerWidth<700)toast('Für mehr Platz ins Querformat drehen')}
$('members').innerHTML=roster()
docs.forEach((d,i)=>{let el=$('d'+i),p=S.spots[i],u=S.users[S.locks[i]];el.hidden=S.archive.includes(i);el.style.setProperty('--r',p[2]+'deg');if(!u&&drag?.i!==i){el.style.left=p[0]+'px';el.style.top=p[1]+'px'}el.style.zIndex=u?399:Math.min(p[3],398);el.classList.toggle('held',!!u);el.style.setProperty('--col',u?.color||'transparent');el.querySelector('b').textContent=['','🔴','🟢','🟡'][S.marks[i]||0]})
lines(S.edges.length>prevEdges);prevEdges=S.edges.length
if(view==='notes')updateNotes()
if(view==='vote')updateVotes()
if(view==='suspects')paintSuspects()
if(view==='help')help()
if(view==='files'&&!$('search')?.value)files()
if(view==='room'&&document.activeElement?.type!=='range')room()
if(view==='phone'&&S.pin&&$('pin'))phone()
}
function duration(n){return [n/3600000,n/60000%60,n/1000%60].map(v=>pad(Math.floor(v))).join(':')}
setInterval(()=>{if(S?.stage==='play')$('clock').textContent='◷ '+duration(Date.now()-S.since)},1000)
setInterval(save,10000)
;['Greifen','Verbinden','Notizen','Ablage','Hilfe'].forEach((t,i)=>bar.innerHTML+='<button class="'+(i?'':'on')+'"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"><path d="'+['M8 13V4Q10 1 11 4V11V2Q14 0 14 3V11V4Q17 2 17 5V12V7Q20 5 20 9V16Q20 22 14 22H11Q8 22 3 13Q3 10 8 13Z','M9 15L15 9M11 6L14 3A5 5 0 0 1 21 10L18 13M6 11L3 14A5 5 0 0 0 10 21L13 18','M4 3H20V15L14 21H4ZM14 21V15H20M7 8H16M7 12H13','M2 6H22V10H2ZM4 10V21H20V10M9 14H15','M12 2A10 10 0 1 0 12.01 2M9 9Q9 5 13 6Q18 8 12 13V15M12 17V19'][i]+'"/></svg>'+t+'</button>')
Array.from(bar.children).forEach((el,i)=>el.onclick=()=>{if(i>1)return [notes,files,help][i-2]();mode=i;first=null;for(let j=0;j<2;j++)bar.children[j].classList.toggle('on',i===j);if(i)toast('Zwei Beweise antippen · erneut verbinden zum Lösen')})
bar.insertAdjacentHTML('beforeend',btn('Verdächtige','suspects()'))
function suspects(){
 show('suspects',closeBtn+'<small>GEMEINSAME ERMITTLUNG</small><h2>Verdächtige</h2><p>Tippt auf ein Porträt, um es für alle durchzustreichen oder wieder freizugeben. Eure Stimmen bleiben unverändert.</p><div id="remaining"></div><div id="lineup"></div>','wide')
 paintSuspects()
}
function mug(i){return '<div class="mug'+(S.cleared[i]?' crossed':'')+'">'+portrait(i)+'</div>'}
function paintSuspects(){
 const scroll=panel.scrollTop
 $('remaining').textContent=(names.length-S.cleared.filter(Boolean).length)+' von '+names.length+' noch im Verdacht'
 $('lineup').innerHTML=names.map((n,i)=>'<button aria-pressed="'+S.cleared[i]+'" onclick="send(\'suspect\',{i:'+i+',value:'+!S.cleared[i]+'})">'+mug(i)+'<span>'+esc(n)+'</span><small>'+(S.cleared[i]?'Wieder zulassen':'Durchstreichen')+'</small></button>').join('')
 panel.scrollTop=scroll
}
function resize(){const {clientWidth:w,clientHeight:h}=document.documentElement;s=Math.min(w/1440,h/900);main.style.transform='translate('+(w-1440*s)/2+'px,'+(h-900*s)/2+'px) scale('+s+')'}
onresize=resize
function camera(){x=Math.min(590,Math.max(830-3800*z,x));y=Math.min(380,Math.max(520-3260*z,y));board.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';$('scaleBtn').textContent=Math.round(z*100)+' %'}
function home(){if(z<.26){z=1;x=y=0}else{z=.22;x=315;y=85}camera()}
function zoom(f,cx=720,cy=450){let b=z;z=Math.min(2,Math.max(.2,z*f));x=cx-(cx-x)*z/b;y=cy-(cy-y)*z/b;camera()}
function point(e){let r=main.getBoundingClientRect();return [(e.clientX-r.x)/s,(e.clientY-r.y)/s]}
main.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.88:1/.88,...point(e))}
function portrait(i){return '<div class=portrait style="background-position:'+[.4,50,99.6][i%3]+'% '+(i<3?1:99)+'%"></div>'}
function photo(k){return /^[0-5cs]$/.test(k||'')}
function picture(k){return '<div class=pic style="'+(k==='s'?'background-position:99% 99%':k==='c'?'':'background-image:url(photos.png);background-size:204% 306%;background-position:'+(k%2?99:1)+'% '+[1,50,99][Math.floor(k/2)]+'%')+'">'+(k==='c'?'CAM 02　 ·　 21:44:06':k==='0'?'CAM 03　 ·　 22:00':k==='1'?'CAM 07　 ·　 21:52':'')+'</div>'}
function docStyle(n){
 return Object.entries({police:[1,6,44],lab:[2,7,21,47],plan:[8],chat:[10,11,12,13],journal:[14,16,17],mail:[15],letter:[24,31],bank:[25,27],law:[26,46],bon:[28],press:[29],copy:[30],diary:[32],sound:[33,34,35,36,37],person:[38,39,40,41,42,43],studio:[45]}).find(([_,a])=>a.includes(n))?.[0]||'print'
}
function docPage(i,mini=false,example=null){
 let [title,sub,text,k='']=example||docs[i],n=i+1,kind=docStyle(n),no=pad(n)
 let heading={police:'K 11   /   München',lab:'Spurensicherung',plan:'Objektakte',chat:'Nachrichten',journal:'Systemauszug',mail:'Postfach',letter:'Privat',bank:'Kontor',law:'Urkundenarchiv',bon:'Osteria',press:'Münchner Abendblatt',copy:'Bauarchiv',diary:'Wochenplan',sound:'Tonarchiv',person:'Vernehmung',studio:'Goldener Pinsel',print:'Bildarchiv'}[kind]
 if(n===14)heading='Mobilfunk'
 if(n===27)heading='Vertragsservice'
 let rows=text.split(' / '),body=''
 if(kind==='press'){title=rows.shift()}
 const top='<div class="dh"><span>'+heading+'</span><span class="dn">№ '+no+'</span></div>'
 const meta='<div class="dm">'+esc(sub)+'</div>'
 const wave='<div class="dw">'+Array.from({length:64},(_,a)=>'<i style="height:'+(10+Math.abs(Math.sin(a*7+n)*Math.cos(a*.21))*90)+'%"></i>').join('')+'</div>'
 const audio=['person','sound'].includes(kind),profile=kind==='person'?'<div class="face">'+portrait(+k[1])+'</div>':''
 if(kind==='plan')body='<div class="planbox"><div>Straße ↓ V</div><div>Hof ↓ H</div><div>Vorraum</div><div>Studio A · Regie</div></div>'
 if(photo(k))body=picture(k)
 if(audio)body+=wave+(mini?'':'<div id="audioSlot"></div><div class="trans">Mitschrift</div>')
 if(kind==='chat'){
 body+=rows.map((r,j)=>{let [who,...a]=r.split(' › ');return '<div class="bubble '+(who.endsWith(' Alex')||n===12&&who.endsWith(' Clara')?'out':'')+'"><strong>'+esc(who)+'</strong>'+esc(a.join(' › ')||r)+'</div>'}).join('')
 }else body+='<div class="prose">'+rows.map((r,j)=>{
 let m=r.match(/^(\d\d:\d\d(?::\d\d)?|\d\d\.\d\d\.|[A-D])\s+(.+)$/)
 return '<p>'+(m&&['journal','diary','police','bank','copy'].includes(kind)?'<span class="time">'+m[1]+'</span><span>'+esc(m[2])+'</span>':esc(r))+'</p>'}).join('')+'</div>'
 if(kind==='bon')body+='<div class="barcode"></div>'
 return '<div class="folio">'+top+profile+'<h2>'+esc(title)+'</h2>'+meta+body+(n===1?'<em class="seal">VERTRAULICH</em>':'')+'</div>'
}

function build(){
docs.forEach(([t,sub,b,k=''],i)=>{
let a=document.createElement('article'),p=S.spots[i];a.id='d'+i;a.style.cssText='left:'+p[0]+'px;top:'+p[1]+'px;--r:'+p[2]+'deg;animation:land .55s '+(i===17?.3:i===23?.4:i===35?.45:i*.035)+'s backwards'
let num=pad(i+1)
if(photo(k)){a.className='photo';a.innerHTML=picture(k)+num+'　/　'+t}
else if(k==='phone'){a.className='phone';a.innerHTML='23:16　　　　▴ ▰<p>‹　◉　 Nachrichten</p><hr><center>Freitag</center><div class=voice>▶　▂▃▅▂▃▆▂▃▅▃▂<br>　　 Mailbox　 21:06</div><div class=voice>▶　▂▅▃▂▆▅▃▆▂▃▂<br>　　 Kanal　　 23:15</div><p>＋　 Nachricht</p>'}
else{a.className='doc '+docStyle(i+1);a.innerHTML=docPage(i,true)}
a.innerHTML+='<b style="position:absolute;right:10px;top:8px;font-size:18px"></b>';board.append(a)
})
}
function lines(animate=false){
$('threads').innerHTML=S.edges.map(e=>{let [i,j]=e.split('-').map(Number);if([i,j].some(a=>S.archive.includes(a)))return ''
let [a,b]=[i,j].map(n=>$('d'+n)),u=a.offsetLeft+100,v=a.offsetTop+20,l=b.offsetLeft+100,h=b.offsetTop+20
return '<path d="M'+u+' '+v+' Q'+(u+l)/2+' '+((v+h)/2+55)+' '+l+' '+h+'" stroke="#a71e16" stroke-width="5" fill="none"/><circle cx="'+u+'" cy="'+v+'" r="10" fill="#861613"/><circle cx="'+l+'" cy="'+h+'" r="10" fill="#861613"/>'}).join('');if(animate){let path=$('threads').querySelector('path:last-of-type');if(path){path.style.strokeDasharray=5000;path.style.animation='draw .65s ease-out'}}
}
function motion({k,a}){if(!started||k===me||!S.users[k])return
let el=$('u'+k);if(!el){el=document.createElement('aside');el.id='u'+k;el.textContent=S.users[k].name;el.style.background=S.users[k].color;$('pointers').append(el)}
el.style.left=(a.x+17)+'px';el.style.top=(a.y+20)+'px';clearTimeout(el.timer);el.timer=setTimeout(()=>el.remove(),2200)
if(valid(a.i)&&S.locks[a.i]===k){let obj=$('d'+a.i);obj.style.left=a.l+'px';obj.style.top=a.b+'px';lines()}
}
main.onpointerdown=e=>{
if(drag||e.target.closest('footer,header')||e.button!==0)return
let el=e.target.closest('article'),i=el?+el.id.slice(1):null
if(el&&S.locks[i]&&S.locks[i]!==me)return toast('Gerade in der Hand von '+S.users[S.locks[i]].name)
main.setPointerCapture(e.pointerId);let [u,v]=point(e)
drag={i,u,v,x:el?el.offsetLeft:x,y:el?el.offsetTop:y,id:e.pointerId,el}
if(el&&!mode){send('grab',i);if(i!==8)rustle()}
}
main.onpointermove=e=>{
let [u,v]=point(e),a={},d=drag
if(d&&d.id===e.pointerId){
let dx=u-d.u,dy=v-d.v
if(Math.hypot(dx,dy)>6)d.moved=true
if(d.moved&&!d.el){x=d.x+dx;y=d.y+dy;camera()}
else if(d.moved&&!mode&&d.el&&(!S.locks[d.i]||S.locks[d.i]===me)){
a.i=d.i;a.l=Math.max(0,Math.min(3550,d.x+dx/z));a.b=Math.max(0,Math.min(2950,d.y+dy/z));d.el.style.left=a.l+'px';d.el.style.top=a.b+'px';lines()
}}
if(Date.now()-lastMove>55){send('move',{x:(u-x)/z,y:(v-y)/z,...a});lastMove=Date.now()}
}
main.onpointerup=main.onpointercancel=main.onlostpointercapture=e=>{
let d=drag;if(!d||e.pointerId!==d.id)return;drag=null;if(!d.el)return
if(!mode)send('put',{i:d.i,x:d.el.offsetLeft,y:d.el.offsetTop})
if(d.moved||e.type!=='pointerup')return
if(!mode)read(d.i)
else if(first===null){first=d.i;toast('Verbinde '+docs[first][0]+' mit …')}
else{send('edge',[first,d.i]);first=null}
}
function read(i){
send('seen',i);if(i===8)return phone()
let [t,h,b,k='']=docs[i]
show('read',closeBtn+docPage(i)+'<div class="act">'+btn('Markierung','mark('+i+')')+btn('↻ 15°','rotateItem('+i+')')+btn(S.archive.includes(i)?'Zurücklegen':'Ablegen','archiveDoc('+i+')')+btn('Auf Tisch zeigen','locate('+i+')')+([9,10,11,12,13,32,34].includes(i)?btn('Zum Handy','phone()'):'')+'</div>','doc '+docStyle(i+1))
if($('audioSlot'))attachAudio(i)
let pic=panel.querySelector('.pic');if(pic){pic.title='Bild vergrößern';pic.style.cursor='zoom-in';pic.onclick=()=>{panel.classList.toggle('wide');pic.style.cursor=panel.classList.contains('wide')?'zoom-out':'zoom-in'}}
}
function attachAudio(i,auto=false){
const slot=$('audioSlot'),n=pad(i+1)
if(!slot||!(window.recordings||[]).includes(i))return
let a=new Audio(),label=document.createElement('div')
label.className='tag';label.textContent=i===-1?'AIDEN · EINLEITUNG':i===33?'AIDEN · TONPROTOKOLL':'AKTE '+n+'  /  '+(i===32?'SENDUNG':i===34?'MAILBOX':'AUSSAGE')
a.controls=true;a.style.cssText='width:100%;margin:12px 0';a.volume=Number(localStorage.getItem('volume')??.7)
a.onvolumechange=()=>localStorage.setItem('volume',a.volume)
a.src=audioUrl6(n)
a.onloadedmetadata=()=>{a.preservesPitch=true;a.playbackRate=i===-1?1.10:1.02}
a.onerror=()=>label.textContent='Ton nicht geladen · Mitschrift unten'
slot.append(label,a)
a.onplay=()=>stopGroup()
if(online&&i>=32)slot.insertAdjacentHTML('beforeend',btn('Für alle starten',"send('listen',"+i+")"))
if(auto)a.play().catch(()=>{label.textContent='Zum Anhören auf ▶ tippen'})
}
function rotateItem(i){if(S.locks[i])return toast('Gerade in Benutzung');send('turn',i);toast('Auf dem Tisch gedreht')}
function mark(i){send('mark',i);toast('Markierung geändert')}
function archiveDoc(i){send('archive',i);closeView()}
function locate(i){if(S.archive.includes(i))send('archive',i);let p=S.spots[i];z=1.3;x=720-(p[0]+140)*z;y=450-(p[1]+160)*z;camera();closeView();$('d'+i).animate([{outline:'9px solid #ffdc8d'},{outline:'0px solid transparent'}],{duration:850,iterations:3})}
function phone(){show('phone',closeBtn+'<small>23:16　·　 SICHERUNG</small><h2>Nachrichten</h2>'+[9,10,11,12,13,32,34].map(i=>'<div class=voice style="margin:5px;font-size:16px">'+btn((i>30?'▶　':'')+docs[i][0],'read('+i+')')+'</div>').join('')+'<h3>Private Notiz</h3>'+(S.pin?'„Ruth anrufen. Um Verzeihung bitten. Den Namen am Sonntag nennen, auch wenn es mich meinen Ruf kostet.“':'<input id=pin maxlength=4 inputmode=numeric placeholder="PIN · siehe Kalender">'+btn('Öffnen','unlock()')),'mobile')}
function unlock(){if($('pin').value==='1710')send('pin','1710');else toast('PIN falsch')}
function files(){
let scroll=view==='files'?panel.scrollTop:0
show('files',closeBtn+'<h2>Ablage & Verzeichnis</h2><input id=search placeholder="Titel oder Nummer suchen" oninput="filterFiles()"><p>✓ gemeinsam geöffnet　·　▤ abgelegt</p><p>'+docs.map(([t],i)=>'<div class=row>'+btn((S.archive.includes(i)?'▤ ':'')+(S.seen.includes(i)?'✓ ':'')+pad(i+1)+'　'+t,'read('+i+')')+btn('◎','locate('+i+')')+'</div>').join('')+'</p>');panel.scrollTop=scroll
}
function notes(){show('notes',closeBtn+'<h2>Gemeinsame Notizen</h2><div id=writer></div><textarea id=sheet maxlength=6000 readonly></textarea>','pad');$('sheet').oninput=e=>send('notes',e.target.value);updateNotes()}
function updateNotes(){let u=S.writer,a=$('sheet');if(!a)return
if(u!==me||a.readOnly)a.value=S.notes;a.readOnly=u!==me;$('writer').innerHTML=u===me?btn('Stift freigeben',"send('release')"):u?esc(S.users[u].name)+' schreibt …':btn('Stift nehmen',"send('write')")}
function help(){show('help',closeBtn+'<h2>Ermittlungshilfen</h2>Für alle sichtbar · ohne Punktabzug'+hints.slice(0,S.help).map(h=>'<p>'+h+'</p>').join('')+(S.help<3?btn('Eine Hilfe aufdecken',"send('help')"):''))}
function vote(){
show('vote',closeBtn+'<small>GEMEINSAME ANKLAGE</small><h2>Wen klagt ihr an?</h2>Jeder kann abstimmen. Die Auswahl des Hosts zählt als Teamantwort. Erst die Bestätigung des Hosts beendet das Spiel. Durchgestrichene Personen bleiben wählbar.<div id=poll></div><div id=finish></div>','wide');updateVotes()
}
function updateVotes(){
let h=panel.scrollTop
$('poll').innerHTML=questions.map(([t,pts,opts],i)=>'<hr><h3>'+(i+1)+'. '+t+'　· '+pts+' P.</h3><div class=grid>'+opts.map((o,v)=>btn((opts===names?(i===0?mug(v):portrait(v)):'')+o+'<br><small>'+Object.keys(S.users).filter(k=>S.votes[k]?.[i]===v).map(k=>(k==='host'?'★ ':'')+esc(S.users[k].name)).join(', ')+'</small>',"send('vote',{i:"+i+",v:"+v+"})",S.votes[me]?.[i]===v?'sel':'')).join('')+'</div>').join('')
$('finish').innerHTML=host?(questions.every((_,i)=>S.votes.host?.[i]!=null)?btn('Anklage einreichen','confirmEnd()','gold'):'Bitte alle Fragen beantworten.'):'Der Host reicht die Anklage ein.';panel.scrollTop=h
}
function confirmEnd(){if(confirm('Die markierten Antworten des Hosts endgültig einreichen und die Lösung für alle aufdecken?'))send('end')}
const film=[
["23:15","Eine Stimme im Dunkeln","Um Viertel nach elf hören die Menschen Alexander Winters Stimme. Er verspricht, am Sonntag einen Namen zu nennen. Doch im Studio sitzt niemand mehr vor dem Mikrofon.","s",33,"Es ist jetzt Viertel nach elf",16,"23:15:00  Auftrag 89 ausgeführt · Dienst AUTO"],
["17.10.2014","Die fehlende Sicherung","Zwölf Jahre zuvor. Auf einer Baustelle fehlt der Seitenschutz. Martin Seidel lässt trotzdem weiterarbeiten. Leon Hartmann wird nach oben geschickt. Neunzehn Minuten später stürzt er in den Tod.","2",30,"Keine Sperre. Nordseite heute fertigstellen.",29,"trotz Sperrung ein Gerüst betreten"],
["13.11.2026","Die gelbe Durchschrift","Die Zeitung hatte Leon selbst die Schuld gegeben. Jetzt schickt seine Mutter Winter die Durchschrift aus dem Archiv. Winter kannte die Lüge seit zwölf Jahren. Diesmal will er sie öffentlich korrigieren.","5",24,"die gelbe Durchschrift",15,"Ich hätte sofort zur Polizei gehen müssen."],
["19:00 – 21:33","Vier Besuche","Jonas kommt wegen des Schlüssels. Victoria unterschreibt den Wohnungsverkauf. Clara fürchtet um ihr Geheimnis. Daniel muss die fehlenden Gelder erklären. Alle vier sind schon weg, als der letzte Besuch beginnt.","3",46,"20:11 Uhr",17,"21:37 V −04"],
["21:44","Der fünfte Besuch","Die Uhr an der Tür geht vier Minuten vor. Der Eintrag um einundzwanzig Uhr achtundvierzig bedeutet also: Die Person im Hof kommt um einundzwanzig Uhr vierundvierzig herein. Seidel steht kurz darauf an der Tankstelle.","c",17,"21:48 H +05",47,"vier Minuten vor"],
["21:52","Der Schlag","Auf dem Diktiergerät vergehen achtzig Sekunden bis zum Schlag. Genau dann registriert Winters Uhr die Erschütterung. Das Glas zerbricht erst später. Die Kerbe in der Wunde passt zur Messingleiste des Tischpreises.","4",34,"Bei 01:20 ein harter Schlag",6,"links fehlt ein halbmondförmiges Stück"],
["SPUR 7b","Was am Griff blieb","Im Blut auf dem Griff bleibt ein Daumenabdruck zurück. Das Labor ordnet ihn der vierten Probe zu. Die entscheidende Reihenfolge steht im Wachbuch. Wer betrat an diesem Morgen als vierte Person die Wache?","5",7,"rechter Daumenabdruck",21,"Probe P4"],
["08:16 · FOLGETAG","Hannah Keller","Hannah Keller hat Alexander Winter getötet. Seidel hatte ihr achtzehntausend Euro für die Fälschung gezahlt. Winter wollte sie jetzt beim Namen nennen. Ihre Telefonnummer und die Karte aus dem Taxi widerlegen ihr Alibi.","portrait",44,"08:16  H. Keller",31,"Die achtzehntausend von Seidel"],
["22:00 – 23:47","Die letzte Sendung","Um zehn Uhr verlässt Keller das Studio. Die Tür fällt hinter ihr zu. Fünfundsiebzig Minuten später veröffentlicht der Server die vorab geplante Nachricht. Winters Stimme erreicht die Öffentlichkeit. Seine Korrektur bleibt im Entwurf.","0",16,"20:13:17  Zielzeit 23:15:00 bestätigt",32,"im Text schon Sendezeit nennen!"]
]

let chapter=-1,soloReview=false,cinemaPaused=false,filmTimer,track,filmPauseAt=0
function silenceFilm(){
 clearTimeout(filmTimer)
 if(track){track.onended=null;track.onplay=null;track.pause();track=null}
}
function direct(n){
 if(!host&&!soloReview)return
 if(host&&!soloReview)relay({t:'chapter',n})
 screenFilm(n)
}
function transport(pause,pos){
 if(!track)return
 if(host&&!soloReview&&pos==null)relay({t:'pauseFilm',pause,pos:track.currentTime})
 clearTimeout(filmTimer)
 cinemaPaused=pause
 if(pos!=null&&Number.isFinite(track.duration)&&Math.abs(track.currentTime-pos)>.25)track.currentTime=pos
 if(pause)track.pause()
 else if(track.ended||track.error)direct(chapter+1)
 else playFilm()
 const b=$('filmPause')
 if(b)b.textContent=pause?'▶ Weiter':'Ⅱ Pause'
}
function playFilm(){
 let a=track;if(!a)return
 a.play().catch(()=>{if(track===a&&$('unblock')&&!cinemaPaused)$('unblock').hidden=false})
}
function evidence(n,settings=false){
 const dialog=$('sourceView')
 if(!dialog)return
 const resume=(host||soloReview)&&!cinemaPaused&&!!track
 if(resume)transport(true)
 dialog.className=settings?'':'doc '+docStyle(n)
 dialog.innerHTML=btn('✕ Schließen',"$('sourceView').close()",'close')+(settings?'<h2>Ton</h2>'+soundPanel()+'<p><label>Erzähler　<input type="range" min="0" max="1" step=".01" value="'+Number(localStorage.getItem('volume')??.7)+'" oninput="localStorage.setItem(\'volume\',this.value);if(track)track.volume=+this.value"></label></p>':docPage(n-1))
 if(!settings){
 for(const el of dialog.querySelectorAll('p:has(.time)')){const a=el.children[0].textContent,b=el.children[1].textContent;el.textContent=docs[n-1][2].split(' / ').find(x=>x.startsWith(a)&&x.endsWith(b))||a+' '+b}
 let sc=film[chapter],phrase=sc[4]===n?sc[5]:sc[7],walker=document.createTreeWalker(dialog,NodeFilter.SHOW_TEXT),node
 while(node=walker.nextNode()){
 let idx=node.data.indexOf(phrase)
 if(idx<0)continue
 let word=node.splitText(idx);word.splitText(phrase.length)
 let mark=document.createElement('mark');word.replaceWith(mark);mark.append(word);break
 }}
 dialog.onclose=()=>{if(resume&&dialog.isConnected&&cinemaPaused)transport(false)}
 dialog.showModal();dialog.scrollTop=0;dialog.querySelector('mark')?.scrollIntoView({block:'center'})
}
function screenFilm(n){
 silenceFilm();chapter=n;cinemaPaused=false
 if(n>=film.length)return verdict()
 const lead=host||soloReview,tools='<dialog id="sourceView"></dialog>',vol=btn('♫ Ton','evidence(0,true)')
 if(n<0){
 show('result','<div class="opening"><div class="night">'+picture('s')+'</div><div class="introCopy"><small>FALL 01　 /　 ANKLAGE EINGEREICHT</small><h1>Die letzte Sendung</h1><p>Die Rekonstruktion · 9 Kapitel</p>'+(lead?btn('Rekonstruktion starten　▶','direct(0)','gold'):'<p>Der Host startet die Rekonstruktion.</p>')+vol+'</div></div>'+tools,'cinema')
 mixMusic();return
 }
 let [when,title,story,image,a,quote,b,other]=film[n]
 const clue=(j,q)=>'<button class="exhibit" onclick="evidence('+j+')"><span>№ '+pad(j)+'　 '+esc(docs[j-1][0])+'　↗</span><q>'+esc(q)+'</q></button>'
 const visual=image==='portrait'?portrait(5):picture(image)
 const nav=lead?btn('‹ Zurück','direct('+(n-1)+')')+'<button id="filmPause" onclick="transport(!cinemaPaused)">Ⅱ Pause</button>'+btn(n===8?'Auswertung →':'Weiter ›','direct('+(n+1)+')','gold'):'<span>Der Host steuert die Wiedergabe.</span>'
 show('result','<div class="filmTop"><small>REKONSTRUKTION　 /　 '+pad(n+1)+' · 09</small>'+vol+'</div><div class="steps">'+film.map((_,j)=>'<i class="'+(j<n?'past':j===n?'present':'')+'"></i>').join('')+'</div><div class="sequence"><div><div class="night">'+visual+'</div><div class="timecode">'+esc(when)+'</div></div><div class="story"><h2>'+esc(title)+'</h2><p>'+esc(story)+'</p><div class="evidencePair">'+clue(a,quote)+clue(b,other)+'</div></div></div><div class="filmBottom"><div id="audioSlot"></div><button hidden id="unblock" onclick="playFilm()">▶ Ton starten</button><div class="navFilm">'+nav+'</div></div>'+tools,'cinema')
 const audio=track=sound('scene'+n)
 audio.volume=Number(localStorage.getItem('volume')??.7)
 $('audioSlot').append(audio)
 audio.onplay=()=>{if($('unblock'))$('unblock').hidden=true}
 audio.ontimeupdate=()=>{if(track===audio&&audio.duration)panel.style.setProperty('--pos',100*audio.currentTime/audio.duration+'%')}
 audio.onended=()=>{if(lead&&!cinemaPaused)filmTimer=setTimeout(()=>{if(track===audio&&!cinemaPaused)direct(n+1)},4000)}
 audio.onerror=()=>{if(track===audio)$('unblock').hidden=true}
 panel.style.setProperty('--pos','0%')
 playFilm();mixMusic()
}
function result(detail){
 rain.pause();stopGroup();soloReview=false
 screenFilm(detail?film.length:-1)
}
function verdict(){
 const total=questions.reduce((sum,q,i)=>sum+(S.votes.host[i]===q[3]?q[1]:0),0)
 const rows=questions.map(([t,p,opts,v,why],i)=>{
 const chosen=S.votes.host[i],right=chosen===v
 return '<details class="verRow"><summary><span class="'+(right?'hit':'miss')+'">'+(right?'✓ '+p:'✕ 0')+' / '+p+'</span>'+esc(t)+'</summary><p>Eure Antwort · '+esc(opts[chosen])+'</p><p><strong>'+esc(opts[v])+'</strong>　'+esc(why)+'</p></details>'
 }).join('')
 show('result','<small>FALL 01　 /　 TEAMWERTUNG</small><div class="verHead"><div class="gauge" style="--pct:'+total+'%"><h1>'+total+' %</h1></div><div><h2>'+(total===100?'Lückenlos gelöst':total>=80?'Meisterermittler':total>=60?'Ermittler':'Spurensucher')+'</h2>'+duration(S.elapsed)+'　·　'+S.help+' Hilfen<p>'+(S.votes.host[0]===questions[0][3]?'Täterin richtig erkannt':'Täterin nicht erkannt')+'</p></div></div><p>Öffnet eine Frage, um die Begründung zu lesen.</p>'+rows+'<p>'+btn('Rekonstruktion wiederholen','soloReview=true;screenFilm(0)')+btn('Zur Startseite',"location.href=location.href.split('#')[0];location.reload()")+'</p>','verdict')
 mixMusic()
}

start()

function filterFiles(){let q=$('search').value.toLowerCase();panel.querySelectorAll('.row').forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(q))}

function stopGroup(){setTimeout(mixMusic,0);let box=$('groupPlayer');if(box){box.querySelector('audio')?.pause();box.remove()}}
function listen(i){
 if(!valid(i)||i<32||i>42||S.stage!=='play')return
 panel.querySelectorAll('audio').forEach(a=>a.pause());stopGroup()
 const box=document.createElement('div')
 box.id='groupPlayer';box.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);background:#201912;color:#ffe5ba;z-index:1100;padding:8px 14px;border:1px solid #8e7756;border-radius:12px;box-shadow:0 6px 24px #000b;text-align:center;width:min(94vw,420px)'
 box.innerHTML='<div style="font-size:14px">'+esc(docs[i][0])+' · Team'+btn('✕','stopGroup()')+'</div>'
 const a=sound(pad(i+1));a.controls=true;a.style.width='100%';a.volume=Number(localStorage.getItem('volume')??.7);a.onended=stopGroup
 box.append(a);document.body.append(box)
 a.onloadedmetadata=()=>{a.playbackRate=1.02}
 a.play().catch(()=>toast('Teamaufnahme mit ▶ starten'))
}
