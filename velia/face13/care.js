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
const titles=['洁面泡沫','护理液','舒缓面膜']
const spheres=batch(new T.SphereGeometry(1,12,9),points.length*3,new T.MeshPhongMaterial({color:0xf9ffff,specular:0xffffff,shininess:66,transparent:true,opacity:.83,depthWrite:false}))
spheres.count=0
const clothGeo=new T.PlaneGeometry(1,1,76,58),clothPos=clothGeo.attributes.position,flat=clothPos.array.slice()
const cloth=mesh(clothGeo,new T.MeshPhongMaterial({color:0xbce6da,transparent:true,opacity:.79,side:T.DoubleSide,specular:0x404a49,shininess:24}))
// Openings for the closed eyes and lips.
const clothIndices=[],indices=clothGeo.index.array
for(let i=0;i<indices.length;i+=3){
 const u=(flat[indices[i]*3]+flat[indices[i+1]*3]+flat[indices[i+2]*3])/3*2
 const b=(flat[indices[i]*3+1]+flat[indices[i+1]*3+1]+flat[indices[i+2]*3+1])/3+.5
 const x=u*(2.2+1.2*sin(PI*b)),y=-4.06+8.05*b+.28*u*u
 const eye=sq((abs(x)-1.9)/1.18)+sq((y-.52)/.46)
 const mouth=sq(x/1.25)+sq((y+2.69)/.48)
 if(eye>1&&mouth>1)clothIndices.push(indices[i],indices[i+1],indices[i+2])
}
clothGeo.setIndex(clothIndices)
cloth.frustumCulled=false;cloth.visible=false
function drape(fall,pull){
 cloth.visible=true
 for(let i=0;i<clothPos.count;i++){
 const a=flat[i*3]*2,b=flat[i*3+1]+.5
 const x=a*(2.2+1.2*sin(PI*b))
 const y=-4.06+8.05*b+.28*a*a-.06*cos(a*8)*(1-b)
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
 hint(['打圈涂满鼻尖、鼻翼和鼻梁','正在冲洗泡沫','滑动按摩，推开护理液','护理液吸收中','轻触鼻尖，贴上舒缓面膜','面膜贴合中','按住面膜向上揭开','皮肤正在恢复'][n])
 if(n===0||n===2)points.forEach(p=>p.touched=false)
 if(n===1)note(2300,520,2.6,.37,true)
 if(n===2){spheres.material.color.setHex(0x9ce6ee);spheres.material.opacity=.48}
 if(n===5){note(390,120,.56,.28,true);buzz(55)}
 if(n===7){note(750,130,.32,.3,true);buzz([55,65,75])}
}
function beginCare(){
 stop();document.getElementById("zones").hidden=true;settle=1;border.hidden=true;home();tool.visible=shadow.visible=false;strands.count=0
 $u.contact.value.z=0;fingers.clear()
 document.querySelector('footer').innerHTML=titles.map((s,i)=>'<button>'+icon(i+4)+s+'</button>').join('')
 document.querySelectorAll('footer button').forEach((b,i)=>b.onclick=()=>{
 if(i===2&&phase===4)phaseTo(5)
 else if(i===0&&phase===0||i===1&&phase===2)home()
 })
 $('zoom').hidden=true;phaseTo(0)
 canvas.onpointerdown=e=>{
 if(owner!=null)return
 initAudio();$('settings').hidden=true
 const p=world(loc(e))
 if(abs(p.x)>3.4||abs(p.y)>4.22)return
 canvas.setPointerCapture(e.pointerId);owner=e.pointerId
 if(phase===4){phaseTo(5);return}
 if(phase===6){previous=p;return}
 applyProduct(p)
 }
 canvas.onpointermove=e=>{
 if(owner!==e.pointerId)return
 const p=world(loc(e))
 if(phase===6&&previous){
 targetPeel=clamp(targetPeel+(p.y-previous.y)/5.1);previous=p
 if(performance.now()-lastFX>85){lastFX=performance.now();buzz(38)}
 }else applyProduct(p)
 }
 canvas.onpointercancel=canvas.onpointerup=e=>{if(owner===e.pointerId){if(phase!==6)hush();previous=null;owner=null}}
 canvas.onwheel=e=>e.preventDefault()
}
function applyProduct(b){
 if(phase!==0&&phase!==2)return
 const a=previous||b,dx=b.x-a.x,dy=b.y-a.y
 previous=b
 let hit=false
 for(let p of points)if(!p.touched){
 const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy+.00001))
 if(sq(p.x-a.x-t*dx)+sq(p.y-a.y-t*dy)>.35)continue
 p.touched=true;p.start=elapsed;covered++;hit=true
 }
 if(hit||hypot(dx,dy)>.003)textureSound(phase,clamp(hypot(dx,dy)*3))
 if(hit&&performance.now()-lastFX>155){lastFX=performance.now();buzz(28)}
 const ratio=covered/(points.length*.935)
 progress(ratio)
 if(ratio>=1)phaseTo(phase+1)
 else if(ratio>.69){
 const missing=points.find(p=>!p.touched)
 hint('再涂一下'+regions[missing.region].name)
 }
}
function productLayer(){
 spheres.count=0
 const serum=phase>=2
 for(const p of points)if(p.touched){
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
function careFrame(dt){
 elapsed+=dt
 if(phase<=3)productLayer()
 if(phase===0)$u.heal.value=.24*covered/points.length
 if(phase===1){progress(elapsed/1.48);$u.heal.value=.23+.18*clamp(elapsed/1.48);if(elapsed>=1.48)phaseTo(2)}
 if(phase===2)$u.wet.value=covered/points.length
 if(phase===3){progress(elapsed/1.58);$u.heal.value=.41+.21*clamp(elapsed/1.58);if(elapsed>=1.58)phaseTo(4)}
 if(phase===5){
 drape(sq(1-clamp(elapsed/.61)),0);progress(elapsed/2.4)
 cloth.material.opacity=.79-.25*clamp(elapsed/2.4)
 if(elapsed>=2.4)phaseTo(6)
 }
 if(phase===6){
 const delta=clamp(targetPeel-peel,-dt*1.7,dt*1.7)
 if(abs(delta)>.0002){textureSound(6,clamp(abs(delta)/max(dt,.001)*.47));if(rand()<dt*10)note(410+rand()*720,155,.105,.135,true)}
 peel+=delta
 drape(0,peel);progress(peel);cloth.material.opacity=.54*(1-clamp((peel-.74)/.26))
 if(peel>=.999){cloth.visible=false;phaseTo(7)}
 }
 if(phase===7){
 const k=clamp(elapsed/3.6)
 $u.wet.value=.94*(1-k);$u.heal.value=.62+.38*k;progress(k)
 if(k===1){finish=1;compare();return}
 }
 renderer.render(scene,camera);requestAnimationFrame(frame)
}
