let vibration=localStorage.getItem('velia-haptic')!=='off',lastBuzz=-500
const supportsBuzz=typeof navigator.vibrate==='function'
function buzz(ms,force=false){
 const t=performance.now()
 if(!vibration||!supportsBuzz||document.hidden||(!force&&t-lastBuzz<168))return
 lastBuzz=t
 let accepted=false
 try{accepted=navigator.vibrate(ms)}catch{}
 if(!accepted||force)$('buzzStatus').textContent=accepted?'已请求震动，以手机实际震感为准':'当前浏览器拒绝了震动请求'
 return accepted
}
function vibrationLabel(){
 $('vibe').textContent=supportsBuzz?'震动　'+(vibration?'开启':'关闭'):'当前浏览器不支持网页震动'
 $('vibe').disabled=!supportsBuzz
 $('testBuzz').hidden=!supportsBuzz
 $('testBuzz').textContent=vibration?'试震两下':'开启并试震'
}
function setBuzz(on){
 vibration=on
 try{localStorage.setItem('velia-haptic',on?'on':'off')}catch{}
 vibrationLabel()
 if(!on){navigator.vibrate(0);$('buzzStatus').textContent=''}
}
$('vibe').onclick=()=>{setBuzz(!vibration);if(vibration)buzz(90,true)}
$('testBuzz').onclick=()=>{setBuzz(true);buzz([150,110,150],true);lastBuzz+=320}
vibrationLabel()
let phase=0,elapsed=0,previous,owner,covered=0,peel=0,targetPeel=0,lastFX=0
let careRegion=-1,careTargets=points,careRestore=null,maskArea=null
function chooseMask(region,p=null){
 if(region<0||region>=regions.length)return false
 const r=regions[region],rx=[.46,.56,.56,.72,.55][region],ry=[.48,.55,.55,.42,.29][region]
 const cy=region===4?-3.70:r.y
 let x=p?p.x:r.x,y=p?p.y:cy
 // Keep the entire patch within the selected treatment area.
 let dx=(x-r.x)/(r.rx-rx),dy=(y-cy)/max(.08,r.ry-ry),d=hypot(dx,dy)
 if(d>1){x=r.x+dx/d*(r.rx-rx);y=cy+dy/d*max(.08,r.ry-ry)}
 maskArea={region,x,y,rx,ry}
 return true
}
function finishMaskSpot(){
 if(!maskArea)return
 const {x,y,rx,ry}=maskArea,g=careBrush
 g.save();g.globalCompositeOperation='lighten'
 g.translate(512+x*102.4,512-y*102.4);g.scale(rx*102.4,ry*102.4)
 const a=g.createRadialGradient(0,0,0,0,0,1)
 a.addColorStop(0,'#484848');a.addColorStop(.65,'#383838');a.addColorStop(1,'#00000000')
 g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();careMap.needsUpdate=true
}
const titles=['洁面泡沫','护理液','舒缓面膜']
const spheres=batch(new T.SphereGeometry(1,12,9),points.length*3,new T.MeshPhongMaterial({color:0xf9ffff,specular:0xffffff,shininess:66,transparent:true,opacity:.83,depthWrite:false}))
spheres.count=0
const clothGeo=new T.PlaneGeometry(1,1,76,58),clothPos=clothGeo.attributes.position,flat=clothPos.array.slice()
const cloth=mesh(clothGeo,new T.MeshBasicMaterial({map:faceFabric,color:0xffffff,transparent:true,alphaTest:.045,opacity:.57,side:T.DoubleSide,depthWrite:false}))
const clothUV=clothGeo.attributes.uv
for(let i=0;i<clothUV.count;i++){
 const a=flat[i*3]*2,b=flat[i*3+1]+.5
 const x=a*(2.2+1.2*sin(PI*b)),y=-4.32+8.31*b+.28*a*a-.06*cos(a*8)*(1-b)
 clothUV.setXY(i,x/7.2+.5,(y+.15)/8.6+.5)
}
clothUV.needsUpdate=true
cloth.frustumCulled=false;cloth.visible=false
// A separate curved patch keeps a regional mask inside the selected area.
const patchGeo=new T.PlaneGeometry(2,2,56,40),patchPos=patchGeo.attributes.position
const patchFlat=patchPos.array.slice()
const patchCloth=mesh(patchGeo,cloth.material.clone())
patchCloth.frustumCulled=false;patchCloth.visible=false
function drapePatch(fall,pull){
 if(!maskArea)return
 const {region,x:cx,y:cy,rx,ry}=maskArea
 if(patchCloth.material.map!==regionFabrics[region]){
  patchCloth.material.map=regionFabrics[region];patchCloth.material.needsUpdate=true
 }
 patchCloth.visible=true
 for(let i=0;i<patchPos.count;i++){
  const u=patchFlat[i*3],v=patchFlat[i*3+1]
  const x=cx+u*rx,y=cy+v*ry
  const loose=max(0,2*pull-(v+1))
  patchPos.setXYZ(i,x,y+fall*.24+loose*ry*.65,
   surface(x,y)+.055+.008*sin(x*24+y*19)+fall*.8+loose*ry*.9)
 }
 patchPos.needsUpdate=true;patchGeo.computeVertexNormals()
}
function drape(fall,pull){
 if(maskArea){drapePatch(fall,pull);return}
 cloth.visible=true
 for(let i=0;i<clothPos.count;i++){
 const a=flat[i*3]*2,b=flat[i*3+1]+.5
 const x=a*(2.2+1.2*sin(PI*b))
 const y=-4.32+8.31*b+.28*a*a-.06*cos(a*8)*(1-b)
 const loose=max(0,pull*8.4-(y+4.1))
 const z=surface(x,y)+.049+.014*sin(21*x+3*y)+.008*cos(38*y)+fall*2
 clothPos.setXYZ(i,x,y+fall*.82+loose*.89,z+loose*.94+.09*sin(loose*4))
 }
 clothPos.needsUpdate=true;clothGeo.computeVertexNormals()
}
function progress(n){
 const v=Math.round(clamp(n)*100)
 document.documentElement.style.setProperty('--done',v+'%');$('count').textContent=v+'%';$('bar').style.width=v+'%'
}
// One continuous, movement-controlled voice, released when motion stops.
let voice
function hush(){
 if(!voice)return
 const t=audio.currentTime
 voice.g.gain.cancelScheduledValues(t);voice.g.gain.setTargetAtTime(0,t,.024)
 voice.src.stop(t+.14);voice=null
}
function textureSound(kind,speed){
 const t=audio.currentTime
 if(!voice){
 const src=audio.createBufferSource(),g=audio.createGain(),filter=audio.createBiquadFilter()
 src.buffer=noise;src.loop=true;src.connect(filter);filter.connect(g);g.connect(master)
 filter.type=kind===2?'lowpass':'bandpass';filter.Q.value=kind===6?1.7:.65
 g.gain.value=0;src.start(t,rand());voice={src,g,filter}
 }
 const {g,filter,src}=voice
 const f=kind===0?1390:kind===2?365:920
 filter.frequency.setTargetAtTime(f*(.8+.53*speed+.14*sin(t*12)),t,.035)
 src.playbackRate.setTargetAtTime(.66+speed*.57,t,.026)
 g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime((kind===0?.095:kind===2?.33:.16)*(.46+speed),t,.025)
 g.gain.setTargetAtTime(0,t+.087,.068)
}
function phaseTo(n){
 hush()
 phase=n;elapsed=0;previous=null;owner=null;covered=0
 const index=n<2?0:n<4?1:2
 document.querySelectorAll('footer button').forEach((b,i)=>{
 b.classList.toggle('on',i===index)
 b.style.opacity=i>index?.55:1
 })
 document.querySelector('aside').firstChild.nodeValue=titles[index]
 progress(0)
 const area=careRegion<0?'全脸':regions[careRegion].name
 hint(n===0?'涂抹'+area+'洁面泡沫':n===2?'按摩'+area+'，推开护理液':['','正在冲洗泡沫','','护理液吸收中','轻触需要贴膜的位置','面膜贴合中','按住画面向上揭开面膜','皮肤正在恢复'][n])
 if(n===0||n===2)careTargets.forEach(p=>p.touched=false)
 if(n===1)note(2300,520,2.6,.37,true)
 if(n===2){spheres.material.color.setHex(0x9ce6ee);spheres.material.opacity=.48}
 if(n===5){note(390,120,.56,.28,true);buzz(55)}
 if(n===7){note(750,130,.32,.3,true);buzz([55,65,75])}
}
function beginCare(region=-1){
 careRegion=region;careTargets=region<0?points:points.filter(p=>p.region===region)
 peel=targetPeel=0;maskArea=null;cloth.visible=patchCloth.visible=false
 if(region>=0){
  careRestore={footer:document.querySelector('footer').innerHTML,mode:extra===2?2:mode,
   handlers:[canvas.onpointerdown,canvas.onpointermove,canvas.onpointerup,canvas.onpointercancel,canvas.onwheel]}
 }else careRestore=null
 stop();document.getElementById("zones").hidden=true;settle=1;border.hidden=true;if(region<0)home();tool.visible=shadow.visible=false;strands.count=0
 $('zoneCare').hidden=true;document.body.classList.remove('selecting')
 $u.contact.value.z=0;fingers.clear()
 document.querySelector('footer').innerHTML=titles.map((s,i)=>'<button>'+icon(i+4)+s+'</button>').join('')
 document.querySelectorAll('footer button').forEach((b,i)=>b.onclick=()=>{
 if(i===2&&phase===4){
  const r=careRegion>=0?careRegion:currentRegion
  if(chooseMask(r))phaseTo(5);else hint('轻触需要贴膜的位置')
 }
 else if(i===0&&phase===0||i===1&&phase===2)home()
 })
 $('zoom').hidden=true;phaseTo(0)
 canvas.onpointerdown=e=>{
 if(owner!=null)return
 initAudio();$('settings').hidden=true
 const p=world(loc(e))
 if(phase!==6&&(abs(p.x)>4.4||abs(p.y)>4.6))return
 if(careRegion>=0&&phase!==6){
  const r=regions[careRegion]
  if(sq((p.x-r.x)/r.rx)+sq((p.y-r.y)/r.ry)>1.25)return
 }
 canvas.setPointerCapture(e.pointerId);owner=e.pointerId
 if(phase===4){
  const ranked=regions.map((r,i)=>({i,d:sq((p.x-r.x)/r.rx)+sq((p.y-r.y)/r.ry)})).sort((a,b)=>a.d-b.d)
  const r=careRegion>=0?careRegion:ranked[0].i
  if(ranked.find(q=>q.i===r).d>1.25){owner=null;return}
  if(chooseMask(r,p))phaseTo(5)
  return
 }
 if(phase===6){previous=p;return}
 applyProduct(p)
 }
 canvas.onpointermove=e=>{
 if(owner!==e.pointerId)return
 const p=world(loc(e))
 if(phase===6&&previous){
 targetPeel=clamp(targetPeel+(p.y-previous.y)/(maskArea?maskArea.ry*1.8:5.1));previous=p
 if(performance.now()-lastFX>85){lastFX=performance.now();buzz(38)}
 }else applyProduct(p)
 }
 canvas.onpointercancel=canvas.onpointerup=e=>{if(owner===e.pointerId){if(phase!==6)hush();previous=null;owner=null}}
 canvas.onwheel=e=>e.preventDefault()
}
function endRegionalCare(){
 hush();spheres.count=0;cloth.visible=patchCloth.visible=false;settle=0;phase=0;owner=null;previous=null
 const saved=careRestore;careRestore=null
 careRegion=-1;careTargets=points;maskArea=null
 document.querySelector('footer').innerHTML=saved.footer
 $('pin').onclick=()=>select(0);$('vac').onclick=()=>select(1);$('loop').onclick=()=>select(2)
 ;[canvas.onpointerdown,canvas.onpointermove,canvas.onpointerup,canvas.onpointercancel,canvas.onwheel]=saved.handlers
 document.getElementById('zones').hidden=false;$('zoom').hidden=false;$('zoneCare').hidden=false
 select(saved.mode);show=false;tool.visible=shadow.visible=false
 document.querySelector('aside').firstChild.nodeValue='黑头清理'
 count();dirty=true;hint('本区护理完成')
 requestAnimationFrame(frame)
}
function applyProduct(b){
 if(phase!==0&&phase!==2)return
 const a=previous||b,dx=b.x-a.x,dy=b.y-a.y
 previous=b
 let hit=false
 for(let p of careTargets)if(!p.touched){
 const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy+.00001))
 if(sq(p.x-a.x-t*dx)+sq(p.y-a.y-t*dy)>.35)continue
 p.touched=true;p.start=elapsed;covered++;hit=true
 }
 if(hit||hypot(dx,dy)>.003)textureSound(phase,clamp(hypot(dx,dy)*3))
 if(hit&&performance.now()-lastFX>155){lastFX=performance.now();buzz(28)}
 const ratio=covered/(careTargets.length*.935)
 progress(ratio)
 if(ratio>=1)phaseTo(phase+1)
 else if(ratio>.69){
 const missing=careTargets.find(p=>!p.touched)
 if(missing)hint('再涂一下'+regions[missing.region].name)
 }
}
function productLayer(){
 spheres.count=0
 const serum=phase>=2
 for(const p of careTargets)if(p.touched){
 const k=phase%2?1-clamp((elapsed-(serum?.35:.25)*(.5+p.y*.22)-.16*sin(p.phase))/.89):clamp((elapsed-p.start)*6)
 if(k<=0)continue
 for(let i=0;i<(serum?1:3);i++){
 const r=k*(serum?.048:.086)*(.84+.32*sin(p.phase+i*7))
 tmp.position.set(p.x+.064*sin(i*2+p.phase),p.y+.061*cos(i*2+p.phase),p.z+r*.52+.05)
 tmp.rotation.set(0,0,p.phase);tmp.scale.set(r,r*(serum?1.44:1),r*.82);tmp.updateMatrix()
 spheres.setMatrixAt(spheres.count++,tmp.matrix)
 }
 }
 spheres.instanceMatrix.needsUpdate=true
}
let maskLiftTargets=null
function liftMask(amount){
 if(!maskArea)return false
 if(!maskLiftTargets)maskLiftTargets=careTargets.filter(p=>p.region===maskArea.region&&!p.done&&maskCovers(p,maskArea.region,maskArea))
 const bottom=maskArea.y-maskArea.ry,height=maskArea.ry*2
 const front=bottom+(height+.12)*amount
 let changed=false
 for(const p of maskLiftTargets){
  if(p.done)continue
  const k=clamp((front-p.y)/.095)
  if(k>=1){
   p.done=true;p.healed=true;p.opened=performance.now()
   total++;countsDirty=true;changed=true
  }
  cap(p,p.root,p.r*(1-k))
 }
 caps.instanceMatrix.needsUpdate=true
 return changed
}
function careFrame(dt){
 elapsed+=dt
 if(phase<=3)productLayer()
 if(phase===1){progress(elapsed/1.48);if(elapsed>=1.48)phaseTo(2)}
 if(phase===2&&careRegion<0)$u.wet.value=covered/careTargets.length
 if(phase===3){progress(elapsed/1.58);if(elapsed>=1.58){$u.wet.value=0;phaseTo(4)}}
 if(phase===5){
 drape(sq(1-clamp(elapsed/.61)),0);progress(elapsed/2.4)
 ;patchCloth.material.opacity=.65-.08*clamp(elapsed/2.4)
 if(elapsed>=2.4)phaseTo(6)
 }
 if(phase===6){
 const delta=clamp(targetPeel-peel,-dt*1.7,dt*1.7)
 if(abs(delta)>.0002){textureSound(6,clamp(abs(delta)/max(dt,.001)*.47));if(rand()<dt*10)note(410+rand()*720,155,.105,.135,true)}
 peel+=delta
 liftMask(peel)
 drape(0,peel);progress(peel);patchCloth.material.opacity=.57*(1-clamp((peel-.94)/.06))
 if(peel>=.999){
  liftMask(1);paint();finishMaskSpot();maskLiftTargets=null
  cloth.visible=patchCloth.visible=false;phaseTo(7)
 }
 }
 if(phase===7){
 const k=clamp(elapsed/3.6)
 if(careRegion>=0){
  progress(k)
  if(k===1){endRegionalCare();return}
 }else{
 $u.wet.value=0;progress(k)
 if(k===1){finish=1;compare();return}
 }
 }
 renderScene(camera);requestAnimationFrame(frame)
}
