/* The HUD uses screen pixels. Only the shared tabletop is scaled. */
let tableWidth=1440,tableHeight=900,overview=false
const fingers=new Map()
let gesture=null
function resize(){
 if(!started)return
 const {clientWidth:w,clientHeight:h}=document.documentElement
 if(!w||!h)return
 cancelInput()
 const oldWidth=tableWidth,oldHeight=tableHeight
 // Expand the field of view on wide screens while enlarging the evidence too.
 s=Math.max(w/1920,h/1350,Math.min(w/1220,h/760,(w/1440+h/900)/2))
 tableWidth=w/s;tableHeight=h/s
 x+=(tableWidth-oldWidth)/2
 y+=(tableHeight-oldHeight)/2
 if(overview)fitTable()
 else camera()
}
onresize=resize
function camera(){
 const midX=tableWidth/2,midY=tableHeight/2
 x=Math.min(midX-100,Math.max(midX+100-3800*z,x))
 y=Math.min(midY-70,Math.max(midY+70-3260*z,y))
 board.style.transform='translate('+x*s+'px,'+y*s+'px) scale('+z*s+')'
 $('scaleBtn').textContent=Math.round(z*100)+' %'
}
function fitTable(){
 const top=main.querySelector('header').getBoundingClientRect().bottom+8
 const bottom=main.querySelector('footer').getBoundingClientRect().top-8
 z=Math.min(tableWidth/4100,Math.max(100,bottom-top)/s/3500)
 x=(tableWidth-3800*z)/2
 y=((top+bottom)/s-3260*z)/2
 camera()
}
function home(){
 if(overview||z<.26){
  overview=false;z=1;x=tableWidth/2-720;y=tableHeight/2-450;camera()
 }else{overview=true;fitTable()}
}
function zoom(f,cx=tableWidth/2,cy=tableHeight/2){
 overview=false
 const b=z
 z=Math.min(2,Math.max(.1,z*f))
 x=cx-(cx-x)*z/b;y=cy-(cy-y)*z/b;camera()
}
function pair(){
 const [[a,b],[c,d]]=fingers.values()
 return {u:(a+c)/2,v:(b+d)/2,gap:Math.max(1,Math.hypot(a-c,b-d))}
}
function releaseDrag(cancel){
 const d=drag
 drag=null
 if(!d?.grabbed)return
 // A second finger cancels a card drag, even if the first finger already moved.
 send('put',{i:d.i,x:cancel?d.x:d.el.offsetLeft,y:cancel?d.y:d.el.offsetTop})
}
function cancelInput(){
 releaseDrag(true)
 fingers.clear();gesture=null
}
window.addEventListener('blur',cancelInput)
main.onpointerdown=e=>{
 if(e.target.closest('footer,header')||e.button!==0)return
 const touch=e.pointerType==='touch'
 if(!touch&&(drag||fingers.size))return
 main.setPointerCapture(e.pointerId)
 const [u,v]=point(e)
 if(touch){
  fingers.set(e.pointerId,[u,v])
  if(fingers.size>1){
   releaseDrag(true)
   gesture={...pair(),x,y,z}
   return
  }
  if(gesture)return
 }
 const el=e.target.closest('article'),i=el?+el.id.slice(1):null
 if(el&&S.locks[i]&&S.locks[i]!==me)return toast('Gerade in der Hand von '+S.users[S.locks[i]].name)
 drag={i,u,v,x:el?el.offsetLeft:x,y:el?el.offsetTop:y,id:e.pointerId,el,touch}
}
main.onpointermove=e=>{
 const [u,v]=point(e),a={},d=drag
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,[u,v])
 if(gesture){
  if(fingers.size<2)return
  const p=pair(),g=gesture
  overview=false
  z=Math.max(.1,Math.min(2,g.z*p.gap/g.gap))
  x=p.u-(g.u-g.x)*z/g.z;y=p.v-(g.v-g.y)*z/g.z
  camera();return
 }
 if(d&&d.id===e.pointerId){
  const dx=u-d.u,dy=v-d.v
  if(!d.moved&&Math.hypot(dx,dy)*s>(d.touch?9:4)){
   d.moved=true
   if(d.el&&!mode&&!S.locks[d.i]){
    d.grabbed=true;send('grab',d.i)
    if(d.i!==8)rustle()
   }
  }
  if(d.moved&&!d.el){overview=false;x=d.x+dx;y=d.y+dy;camera()}
  else if(d.grabbed&&(!S.locks[d.i]||S.locks[d.i]===me)){
   a.i=d.i;a.l=Math.max(0,Math.min(3550,d.x+dx/z));a.b=Math.max(0,Math.min(2950,d.y+dy/z))
   d.el.style.left=a.l+'px';d.el.style.top=a.b+'px';lines()
  }
 }
 if(Date.now()-lastMove>55){send('move',{x:(u-x)/z,y:(v-y)/z,...a});lastMove=Date.now()}
}
main.onpointerup=main.onpointercancel=main.onlostpointercapture=e=>{
 if(fingers.delete(e.pointerId)&&gesture){
  if(!fingers.size)gesture=null
  else if(fingers.size>=2)gesture={...pair(),x,y,z}
  return
 }
 const d=drag
 if(!d||e.pointerId!==d.id)return
 releaseDrag(e.type!=='pointerup')
 if(!d.el||d.moved||e.type!=='pointerup')return
 if(!mode){if(d.i!==8)rustle();read(d.i)}
 else if(first===null){first=d.i;toast('Verbinde '+docs[first][0]+' mit …')}
 else{send('edge',[first,d.i]);first=null}
}
