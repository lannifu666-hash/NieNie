// Haptics stay optional on browsers without a vibration motor.
let vibration=localStorage.getItem('velia-haptic')!=='off',lastBuzz=-200
function buzz(ms){
 const t=performance.now()
 if(!vibration||!navigator.vibrate||t-lastBuzz<105)return
 lastBuzz=t
 try{navigator.vibrate(ms)}catch{}
}
function vibrationLabel(){
 $('vibe').textContent=navigator.vibrate?'震动　'+(vibration?'开启':'关闭'):'此浏览器不支持震动'
 $('vibe').disabled=!navigator.vibrate
}
$('vibe').onclick=()=>{
 vibration=!vibration
 localStorage.setItem('velia-haptic',vibration?'on':'off')
 vibrationLabel();if(vibration)buzz(36);else navigator.vibrate(0)
}
vibrationLabel()
let phase=0,elapsed=0,previous,owner,covered=0,peel=0,targetPeel=0,lastFX=0
const paths=['M8 25a11 11 0 1 0 22 0a11 11 0 1 0-22 0M26 11a6 6 0 1 0 12 0a6 6 0 1 0-12 0M14 24q0-5 5-5','M24 5Q5 26 13 36Q24 47 35 36Q43 26 24 5M17 29q0 6 6 7','M6 17Q24 3 42 17L39 34Q31 29 24 38Q17 29 9 34ZM12 21Q24 11 36 21']
const titles=['洁面泡沫','护理液','舒缓面膜']
const spheres=batch(new T.SphereGeometry(1,12,9),points.length*3,new T.MeshPhongMaterial({color:0xf9ffff,specular:0xffffff,shininess:66,transparent:true,opacity:.83,depthWrite:false}))
spheres.count=0
const clothGeo=new T.PlaneGeometry(1,1,76,58),clothPos=clothGeo.attributes.position,flat=clothPos.array.slice()
const cloth=mesh(clothGeo,new T.MeshPhongMaterial({color:0xbce6da,transparent:true,opacity:.79,side:T.DoubleSide,specular:0x404a49,shininess:24}))
cloth.frustumCulled=false;cloth.visible=false
function drape(fall,pull){
 cloth.visible=true
 for(let i=0;i<clothPos.count;i++){
 const a=flat[i*3]*2,b=flat[i*3+1]+.5
 const x=a*(2.25-1.37*b*b)*(.92+.08*sin(PI*b))
 const y=-1.65+3.89*b+.36*a*a-.1*cos(a*8)*(1-b)
 const loose=max(0,pull*4.75-(y+1.8))
 const z=surface(x,y)+.049+.014*sin(21*x+3*y)+.008*cos(38*y)+fall*2
 clothPos.setXYZ(i,x,y+fall*.82+loose*.89,z+loose*.94+.09*sin(loose*4))
 }
 clothPos.needsUpdate=true;clothGeo.computeVertexNormals()
}
function progress(n){
 const v=Math.round(clamp(n)*100)
 $('count').textContent=v+'%';$('bar').style.width=v+'%'
}
function phaseTo(n){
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
 if(n===5){note(390,120,.56,.28,true);buzz(28)}
 if(n===7){note(465,520,.69,.11);note(705,790,.78,.085,false,.15);buzz([20,60,25])}
}
function beginCare(){
 stop();settle=1;home();tool.visible=shadow.visible=false;strands.count=0
 $u.contact.value.z=0;fingers.clear()
 document.querySelector('footer').innerHTML=titles.map((s,i)=>'<button><svg viewBox="0 0 48 48"><path d="'+paths[i]+'"/></svg>'+s+'</button>').join('')
 document.querySelectorAll('footer button').forEach((b,i)=>b.onclick=()=>{
 if(i===2&&phase===4)phaseTo(5)
 else if(i===0&&phase===0||i===1&&phase===2)home()
 })
 $('zoom').hidden=true;phaseTo(0)
 canvas.onpointerdown=e=>{
 if(owner!=null)return
 initAudio();$('settings').hidden=true
 const p=world(loc(e))
 if(abs(p.x)>2.6||abs(p.y) >2.8)return
 canvas.setPointerCapture(e.pointerId);owner=e.pointerId
 if(phase===4){phaseTo(5);return}
 if(phase===6){previous=p;return}
 applyProduct(p)
 }
 canvas.onpointermove=e=>{
 if(owner!==e.pointerId)return
 const p=world(loc(e))
 if(phase===6&&previous){
 targetPeel=clamp(targetPeel+(p.y-previous.y)/2.16);previous=p
 if(performance.now()-lastFX>85){lastFX=performance.now();note(1600+rand()*560,410,.19,.22,true);buzz(10)}
 }else applyProduct(p)
 }
 canvas.onpointercancel=canvas.onpointerup=e=>{if(owner===e.pointerId){previous=null;owner=null}}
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
 if(hit&&performance.now()-lastFX>68){
 lastFX=performance.now();buzz(8)
 if(!phase){note(2000+rand()*1200,660,.23,.22,true);note(430,970,.065,.052)}
 else{note(680,250,.33,.22,true);note(230,580,.12,.058)}
 }
 const ratio=covered/(points.length*.935)
 progress(ratio)
 if(ratio>=1)phaseTo(phase+1)
 else if(ratio>.69){
 const missing=points.find(p=>!p.touched)
 hint('再涂一下'+(missing.y>.39?'鼻梁':missing.x<-.62?'左鼻翼':missing.x>.62?'右鼻翼':'鼻尖'))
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
 peel+=clamp(targetPeel-peel,-dt*1.7,dt*1.7)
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
