// The loop presses a fixed ellipse. Only targets inside it are animated.
function insideLoop(p,center){
 const dx=p.x-center.x,dy=p.y-center.y
 const x=dx*cos(.68)-dy*sin(.68),y=dx*sin(.68)+dy*cos(.68)
 return sq(x/.112)+sq(y/.149)<=1
}
function refreshMark(p){
 // Repaint the affected patch from its own targets so neighboring pores survive.
 const x=1024+p.x*204.8,y=1024-p.y*204.8,r=p.r*max(1,p.stretch)*614.4+2
 brush.save()
 brush.beginPath();brush.rect(x-r,y-r,r*2,r*2);brush.clip()
 brush.clearRect(x-r,y-r,r*2,r*2)
 const X=Math.floor(p.x/cellSize),Y=Math.floor(p.y/cellSize)
 for(let a=X-5;a<=X+5;a++)for(let b=Y-5;b<=Y+5;b++){
  for(const q of cells.get(cellKey(a,b))||[])stamp(q,q.done)
 }
 brush.restore()
}
function beginLoop(e){
 initAudio()
 const a=loc(e),b=e.pointerType==='touch'?tipPoint(a):world(a)
 canvas.setPointerCapture(e.pointerId)
 const center={x:b.x,y:b.y}
 const targets=points.filter(p=>!p.done&&!p.busy&&insideLoop(p,center))
 targets.forEach(p=>p.busy=true)
 loopBatch={id:e.pointerId,center,a,held:true,time:0,items:targets.map(p=>({p,k:0,fly:0}))}
 place(center.x,center.y);hover=null;dirty=true
 note(420,180,.19,.13,true);buzz(65)
 hint('保持按压 · 圈内 '+targets.length+' 颗')
}
function loopStep(dt){
 const q=loopBatch
 q.time+=dt
 place(q.center.x,q.center.y)
 tool.position.z=surface(q.center.x,q.center.y)+.07
 tool.visible=shadow.visible=true
 ring.scale.x=1-.18*min(1,q.time*4)*(q.held?1:0)
 $u.contact.value.set(q.center.x,q.center.y,q.held?.38:0)
 for(let i=q.items.length-1;i>=0;i--){
  const item=q.items[i],p=item.p
  if(!p.done){
   const goal=q.held?clamp((q.time-.035)/(.37+p.delay*.53)):0
   item.k+=clamp(goal-item.k,-dt*5,dt*3.5)
   if(item.k>=.999){collect(p);item.fly=.001}
   else if(!q.held&&item.k<.002){p.busy=false;q.items.splice(i,1);continue}
  }
  if(item.fly)item.fly+=dt
  const k=item.k,f=clamp(item.fly/.43)
  if(f>=1){cap(p,p.root,0);p.busy=false;q.items.splice(i,1);continue}
  const root=p.root.clone()
  root.z-=.023*sin(k*PI)*(1-f)
  root.y+=f*.32;root.z+=f*.42
  p.tip.copy(root);p.tip.y+=p.len*k*.56;p.tip.z+=p.len*k*.95
  p.bend.copy(root).lerp(p.tip,.5);p.bend.x+=.026*sin(k*PI+p.phase)*k
  strand(p,root,p.bend,p.tip,p.r*(1-clamp((f-.72)/.28)))
 }
 if(!q.items.length&&!q.held){
  loopBatch=null;$u.contact.value.z=0;tool.visible=shadow.visible=false;hint()
 }
 dirty=true
}
canvas.addEventListener('pointerdown',e=>{
 if(extra!==2||currentRegion<0||settle||finish||active||loopBatch||flight.length)return
 e.preventDefault();e.stopImmediatePropagation();beginLoop(e)
},true)
canvas.addEventListener('pointermove',e=>{
 if(!loopBatch||e.pointerId!==loopBatch.id)return
 e.stopImmediatePropagation()
 if(hypot(loc(e).x-loopBatch.a.x,loc(e).y-loopBatch.a.y)>30)loopBatch.held=false
},true)
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{
 if(!loopBatch||e.pointerId!==loopBatch.id)return
 e.stopImmediatePropagation();loopBatch.held=false;dirty=true
},true)
window.addEventListener('blur',()=>{if(loopBatch){loopBatch.held=false;dirty=true}})
