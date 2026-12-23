// Draw the handpiece in a separate pass. The contact point follows the skin,
// while the handpiece cannot be cut by the curved skin mesh.
tool.traverse(o=>o.layers.set(1))
scene.traverse(o=>{if(o.isLight)o.layers.enable(1)})

const ns='http://www.w3.org/2000/svg',marks=document.createElementNS(ns,'svg')
marks.id='marks';marks.setAttribute('aria-hidden','true');stage.append(marks)
let selection=null,swallowed=new Set(),touches=new Map(),pinch=null
const lensMarks=new T.Group(),lensMarkGeo=new T.RingGeometry(.82,1,48)
const lensMarkMat=new T.MeshBasicMaterial({color:0x9effd0,side:T.DoubleSide,depthTest:false,depthWrite:false})
scene.add(lensMarks);lensMarks.visible=false
function buildLensMarks(){
 lensMarks.clear()
 function circle(x,y,rx,ry,angle){
  const o=mesh(lensMarkGeo,lensMarkMat,lensMarks)
  o.position.set(x,y,surface(x,y)+.07);o.scale.set(rx,ry,1);o.rotation.z=angle;o.renderOrder=15
 }
 if(selection.kind===2)circle(selection.center.x,selection.center.y,.112,.149,-.68)
 for(const p of selection.targets)circle(p.x,p.y,max(.017,p.r*1.4),max(.017,p.r*1.4*p.stretch),p.angle)
}
function showLensMarks(on){lensMarks.visible=on}
function touchPair(){
 const [a,b]=touches.values()
 return {mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},d:max(1,hypot(a.x-b.x,a.y-b.y))}
}
function beginTouchGesture(){
 if(touches.size<2)return
 const g=touchPair();pinch={ratio:zoom/g.d,origin:world(g.mid)}
 for(const a of touches.values())a.moved=true
}
function selectAction(a){if(selection)executeSelection();else chooseAt(a)}
function clearSelection(){
 selection=null;marks.replaceChildren();document.body.classList.remove('selecting')
}
function drawSelection(){
 if(!selection)return
 marks.setAttribute('viewBox','0 0 '+W+' '+H);marks.replaceChildren()
 function ellipse(x,y,rx,ry,angle=0){
  const e=document.createElementNS(ns,'ellipse')
  const X=(x-cx)*scale+W/2,Y=(cy-y)*scale+H/2
  for(const [k,v] of Object.entries({cx:X,cy:Y,rx,ry,transform:'rotate('+angle+' '+X+' '+Y+')'}))e.setAttribute(k,v)
  marks.append(e)
 }
 if(selection.kind===2)ellipse(selection.center.x,selection.center.y,.112*scale,.149*scale,.68*180/PI)
 for(const p of selection.targets)ellipse(p.x,p.y,max(5,p.r*scale*1.5),max(5,p.r*scale*1.5*p.stretch),-p.angle*180/PI)
}
function chooseAt(a){
 const b=world(a),kind=extra===2?2:0
 const targets=kind===2
  ?points.filter(p=>p.region===currentRegion&&!p.done&&!p.busy&&insideLoop(p,b))
  :[nearest(a)].filter(Boolean)
 if(!targets.length){hint(kind===2?'圈内没有待清理黑头，请换个位置':'请点选一颗黑头');return}
 selection={kind,center:kind===0?targets[0]:b,targets};hover=null;tool.visible=shadow.visible=false
 document.body.classList.add('selecting');buildLensMarks();drawSelection();dirty=true
 hint('已选 '+targets.length+' 颗 · 点画面任意位置'+(kind===2?'挤出':'拔出'))
}
function executeSelection(){
 const s=selection;clearSelection()
 if(s.kind===0){
  const p=s.targets[0]
  startPin(p,{x:(p.x-cx)*scale+W/2,y:(cy-p.y)*scale+H/2})
  active.target=1
 }else{
  s.targets.forEach(p=>p.busy=true)
  loopBatch={id:-1,auto:true,center:s.center,held:true,time:0,items:s.targets.map(p=>({p,k:0,fly:0}))}
  note(420,180,.19,.13,true);buzz(65)
 }
 dirty=true
}
canvas.addEventListener('pointerdown',e=>{
 if(settle||finish||currentRegion<0||mode===1&&!extra)return
 if(active||loopBatch||flight.length)return
 e.preventDefault();e.stopImmediatePropagation()
 swallowed.add(e.pointerId);canvas.setPointerCapture(e.pointerId);initAudio();$('settings').hidden=true
 if(e.pointerType==='touch'){
  const a=loc(e);touches.set(e.pointerId,{...a,start:a,moved:false});beginTouchGesture()
 }else selectAction(loc(e))
},true)
canvas.addEventListener('pointermove',e=>{
 const t=touches.get(e.pointerId)
 if(t){
  e.stopImmediatePropagation()
  const a=loc(e),old={x:t.x,y:t.y}
  if(hypot(a.x-t.start.x,a.y-t.start.y)>12)t.moved=true
  t.x=a.x;t.y=a.y
  if(touches.size>=2&&pinch){
   const g=touchPair();magnify(g.d*pinch.ratio,g.mid,pinch.origin)
  }else if(t.moved)magnify(zoom,a,world(old))
  return
 }
 if(swallowed.has(e.pointerId)||(!settle&&currentRegion>=0&&(extra===2||mode===0))){
  e.stopImmediatePropagation()
 }
},true)
for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{
 const t=touches.get(e.pointerId)
 if(t){
  touches.delete(e.pointerId)
  if(touches.size<2)pinch=null
  if(type==='pointerup'&&!t.moved&&!touches.size)selectAction({x:t.x,y:t.y})
 }
 if(swallowed.delete(e.pointerId))e.stopImmediatePropagation()
},true)
window.addEventListener('blur',()=>{swallowed.clear();touches.clear();pinch=null;clearSelection();if(loopBatch){loopBatch.held=false;dirty=true}})

const originalSelect=select
select=function(m){if(!pressed&&!active&&!loopBatch&&!flight.length&&!queued.length)clearSelection();return originalSelect(m)}
const originalRegionView=regionView
regionView=function(i){
 if(!pressed&&!active&&!loopBatch&&!flight.length&&!settle)clearSelection()
 originalRegionView(i)
 $('zoneCare').hidden=currentRegion<0||!!settle
 if(currentRegion>=0)$('zoneCare').textContent=regions[currentRegion].name+'护理'
}
const originalView=view
view=function(){originalView();drawSelection()}
$('zoneCare').onclick=()=>{
 if(currentRegion<0||pressed||active||loopBatch||flight.length||queued.length||settle)return
 clearSelection();beginCare(currentRegion);dirty=true
}
requestAnimationFrame(frame)
