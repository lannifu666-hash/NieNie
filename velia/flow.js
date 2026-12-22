const $u=skin.material.uniforms, tmp=new T.Object3D(), col=new T.Color()
function batch(geo,num,material,parent=scene){
 const b=new T.InstancedMesh(geo,material,num);b.frustumCulled=false;parent.add(b);return b
}
const caps=batch(new T.SphereGeometry(1,26,18),points.length,new T.MeshPhongMaterial({color:0xe9d3bb,specular:0x0b0806,shininess:17}))
const vertices=caps.geometry.attributes.position
for(let i=0;i<vertices.count;i++){
 let x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
 let a=1+.092*sin(7*x+5*z)*cos(9*y)+.045*sin(y*12)
 vertices.setXYZ(i,x*a,y*a,z*a*(1-.26*z*z)+.054*sin(14*x)*cos(12*y))
}
caps.geometry.computeVertexNormals()
const flecks=new Float32Array(vertices.count*3)
for(let i=0;i<vertices.count;i++){
 const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
 const v=.85+.1*sin(23*x+11*y)+.14*cos(29*y+8*x)+.12*cos(z*42)
 flecks.set([v,v*.97,v*.94],3*i)
}
caps.geometry.setAttribute('color',new T.BufferAttribute(flecks,3))
caps.material.vertexColors=true
const taper=new T.CylinderGeometry(.96,1,1,10)
const strands=batch(taper,points.length*8,mat(0xe5b053,29))
const axis=new T.Vector3(0,1,0),dv=new T.Vector3()
function rod(b,i,a,d,r){
 dv.subVectors(d,a);tmp.position.copy(a).lerp(d,.5)
 tmp.scale.set(r,dv.length()+r*.56,r)
 tmp.quaternion.setFromUnitVectors(axis,dv.normalize())
 tmp.updateMatrix();b.setMatrixAt(i,tmp.matrix)
}
function cap(p,v,r){
 tmp.quaternion.copy(p.orientation)
 tmp.position.copy(v);tmp.scale.set(r,r*(.82+.13*sin(p.phase)),r*p.height)
 tmp.updateMatrix();caps.setMatrixAt(p.i,tmp.matrix)
}
points.forEach((p,i)=>{
 p.i=i;p.root=new T.Vector3(p.x,p.y,p.z+.003)
 const dx=surface(p.x+.01,p.y)-surface(p.x-.01,p.y),dy=surface(p.x,p.y+.01)-surface(p.x,p.y-.01)
 p.orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-dx,-dy,.02).normalize())
 p.orientation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),p.phase))
 p.height=.35+.43*(.5+.5*cos(p.phase))
 p.tip=p.root.clone();p.bend=p.root.clone()
 caps.setColorAt(i,col.set([0x21120d,0x35180f,0x50271a,0x160c0a,0x452114][i%5]))
 cap(p,p.root,p.done?0:p.r)
})
strands.count=0
// Surface-of-revolution profiles in the handpiece's local coordinates.
function buildExtractor(){
 const add=(geometry,material,z=.61)=>{
  const part=mesh(geometry,material,sucker);part.position.z=z;return part
 }
 function finish(base,shine,glassy=false){
  return new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color(base)},gloss:{value:shine}},
   transparent:glassy,depthWrite:!glassy,side:T.DoubleSide,
   vertexShader:`varying vec3 N;void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 N;uniform vec3 tint;uniform float gloss;
   void main(){
    vec3 n=normalize(N);
    float q=n.x*.946+n.y*.324;
    float edge=pow(1.-abs(n.z),1.6);
    float key=exp(-pow(abs(q+.57)*11.,2.));
    float strip=exp(-pow(abs(q-.77)*32.,2.));
    float broad=exp(-pow(abs(q+.29)*2.6,2.));
    float dark=exp(-pow(abs(q-.49)*6.,2.));
    vec3 spec=vec3(.94,.99,1.)*(key*.69+strip*.98+.27*broad);
    vec3 c=tint*(.71+.37*broad-.32*edge-.18*dark+.15*n.y)+spec*gloss;
    gl_FragColor=gloss<0.?vec4(mix(vec3(.46,.67,.72),vec3(1.),min(1.,.22+key+strip+edge)),.045+.34*edge+.49*key+.65*strip):vec4(c,1.);
   }`
  })
 }
 const pearl=finish(0xfffaf0,.26),gold=finish(0xeab578,1.12)
 const glass=finish(0xffffff,-1,true)
 
 function turn(mat,path){
  const g=new T.LatheGeometry(path.map(([y,r])=>new T.Vector2(r,y)),96)
  const o=add(g,mat);if(mat===glass)o.renderOrder=4
  return o
 }
 const cup=add(new T.SphereGeometry(.651,64,32,0,PI*2,0,PI/2),glass,0)
 cup.rotation.x=PI/2;cup.renderOrder=3
 for(const r of [.587,.638]){
  const lip=add(new T.TorusGeometry(r,.018,12,80),glass,.03);lip.renderOrder=4
 }
 const jade=finish(0x70f4d3,.39)
 turn(glass,[[.19,.288],[.38,.276],[.68,.236],[.97,.267],[1.19,.38],[1.31,.456],[2.27,.469]])
 turn(glass,[[1.29,.437],[2.26,.443]])
 turn(gold,[[2.18,.467],[2.22,.498],[2.29,.508],[2.31,.5]])
 turn(pearl,[[2.302,.496],[2.35,.507],[2.69,.51],[2.73,.498]])
 turn(gold,[[2.694,.513],[2.766,.519],[2.792,.47]])
 turn(jade,[[2.78,.47],[2.85,.487],[3.19,.5],[4.71,.448],[4.96,.421],[5.13,.357],[5.25,.23],[5.3,0]])
 turn(gold,[[4.88,.44],[4.92,.434]])
 const vents=batch(new T.SphereGeometry(1,10,6),21,new T.MeshBasicMaterial({color:0x674327}),sucker)
 for(let i=0;i<21;i++){
  const a=i*PI*2/21
  tmp.position.set(.498*sin(a),2.246,.61+.498*cos(a))
  tmp.scale.set(.024,.023,.024);tmp.rotation.set(0,0,0);tmp.updateMatrix()
  vents.setMatrixAt(i,tmp.matrix)
 }
}
buildExtractor()
const deposits=batch(taper,points.length*8,mat(0xe5b053,29),sucker)
const ends=batch(new T.SphereGeometry(1,10,7),points.length,mat(0x462716),sucker)
deposits.count=ends.count=0
const localA=new T.Vector3(),localB=new T.Vector3(),localC=new T.Vector3()
function wallPoint(f,t,out,slip){
 const angle=f.angle+(t-.5)*f.arc+.19*slip
 const y=f.height+(t-.5)*f.length+.048*slip+.017*sin(t*PI)
 return out.set(.408*sin(angle),y,.61+.408*cos(angle))
}
function stick(f){
 const p=f.p
 wallPoint(f,0,localA,0)
 for(let j=1;j<=8;j++){
  wallPoint(f,j/8,localB,0)
  const i=deposits.count++
  rod(deposits,i,localA,localB,p.r*.55*(.55+.34*sin(j*.36)))
  deposits.setColorAt(i,col.set(0xfff7dd).lerp(ochre,(j/8)**7))
  localA.copy(localB)
 }
 tmp.position.copy(localA);tmp.scale.setScalar(.51*p.r);tmp.updateMatrix()
 ends.setMatrixAt(ends.count++,tmp.matrix)
 ends.instanceMatrix.needsUpdate=deposits.instanceMatrix.needsUpdate=deposits.instanceColor.needsUpdate=true
}
function travel(f,v,tail){
 const p=f.p
 if(!f.length){
  f.angle=p.phase*5.75
  f.height=1.392+.65*(.5+.5*sin(p.i*13.74))
  f.length=.12+p.len*.21;f.arc=.48*cos(p.phase*7)
 }
 const lift=clamp(v/.74),push=clamp((v-.48)/.31),settling=clamp((v-.79)/.21)
 const slip=sq(1-settling)
 function along(t,out){
  const h=.32+lift*(f.height-.32)+t*f.length
  const q=p.phase+lift*6-t*.42
  out.set(.105*sin(q),h,.61+.106*cos(q))
  const w=clamp(push+t*.1*sin(PI*push))
  out.lerp(wallPoint(f,t,localC,slip),w*w*(3-2*w))
  out.applyQuaternion(tool.quaternion).add(tool.position)
 }
 along(0,localA);along(1,localB)
 const entry=clamp(v/.19)
 tail.lerp(localA,entry);p.tip.lerp(localB,entry)
 p.bend.copy(tail).lerp(p.tip,.5)
 p.bend.x+=.032*sin(v*13+p.phase)*(1-push)
 strand(p,tail,p.bend,p.tip,p.r*(1-.45*clamp(v*2)))
}

const flight=[],head=new T.Vector2(-.42,-.26)
let contactForce=0,pressed=false,drag,oldSpot,settle=0,streak=0,queued=[],nextSound=0,show=true
const loopTool=new T.Group(),bladeTool=new T.Group()
tool.add(loopTool,bladeTool)
const ring=mesh(new T.TorusGeometry(.127,.021,14,48),metal,loopTool)
ring.scale.y=1.33
shaft(loopTool,metal,[0,.16,0],[0,.77,.46],.028,.063)
shaft(loopTool,metal,[0,.76,.46],[0,3,2.4],.094,.112)
shaft(loopTool,mint,[0,.88,.56],[0,2.35,1.84],.104,.113)
const plate=mesh(new T.BoxGeometry(.65,.51,.05),metal,bladeTool)
plate.position.set(0,.219,.12);plate.rotation.x=.51
shaft(bladeTool,metal,[-.328,0,0],[.328,0,0],.029)
shaft(bladeTool,white,[0,.38,.21],[0,2.5,1.89],.268,.34)
shaft(bladeTool,mint,[0,.68,.44],[0,2.2,1.65],.29,.345)
let extra=0,loops=record.stats[1],scraped=record.stats[2],stroke=0
$('loop').onclick=()=>select(2);$('blade').onclick=()=>select(3)
function hint(msg){$('hint').textContent=msg||(extra===2?'对准黑头按住，等它挤出':extra===3?'按住上下滑动，沿铲边清理':mode?(navigator.maxTouchPoints?'手指放在黑头下方 · 向上对准吸口':'按住慢移 · 顽固黑头需停留吸出'):'对准一颗黑头，按住向上拉')}
function select(m){
 if(pressed||active||flight.length||queued.length)return
 extra=m>1?m:0;mode=m===1||m===3?1:0
 jaws.visible=m===0;sucker.visible=m===1;loopTool.visible=m===2;bladeTool.visible=m===3
 $('loop').classList.toggle('on',m===2);$('blade').classList.toggle('on',m===3)
 $('pin').classList.toggle('on',m===0);$('vac').classList.toggle('on',m===1)
 show=!!mode;if(m===1)place(head.x,head.y);hover=null;dirty=true;hint()
}
function place(x,y){
 head.set(x,y)
 tool.position.set(x,y,5)
 tool.rotation.z=extra===3?0:mode?.52:-.68
 tool.scale.setScalar(1)
 shadow.position.set(x+.062,y-.054,4);shadow.scale.setScalar(extra===3?.84:mode?1.85:.52)
 shadow.material.opacity=mode?.23:.18
 $u.contact.value.set(x,y,pressed&&mode?1:0)
}
function nearest(a){
 let b=world(a),best,d=Infinity
 for(let p of points)if(!p.done&&!p.busy){
 let l=hypot(p.x-b.x,p.y-b.y)
 if(l<d&&l<max(16/scale,p.r+.03)){best=p;d=l}
 }
 return best
}
function sweep(b){
 let a=oldSpot||b,dx=b.x-a.x,dy=b.y-a.y
 for(let p of points)if(!p.busy&&!p.done){
 let t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy+.000001))
 const edge=extra===3
 if(edge&&abs(dy)<.002)continue
 const along=clamp((p.y-a.y)/(dy||.001))
 if(edge?abs(p.x-a.x-along*dx)<.31&&abs(p.y-a.y-along*dy)<.063:sq(p.x-a.x-t*dx)+sq(p.y-a.y-t*dy)<.319){
 p.busy=true;flight.push({p,t:0,edge})
 }
 }
 oldSpot=b
}
function startPin(p,a){
 active={p,a,k:0,target:0,time:0};p.busy=true;if(extra===2){note(380,110,.29,.2,true);hint('保持按压')}else{grip();hint('向上拉 ↑')}
}
function stop(cancel=false){

 pressed=false;if(!queued.length)oldSpot=null;drag=null;dirty=true
 if(active&&(cancel||active.target<1)){active.ret=true;active.target=0}
 $u.contact.value.z=0
}
function pair(){
 let [a,b]=fingers.values()
 return {mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},d:max(1,hypot(a.x-b.x,a.y-b.y))}
}
// Touch-only remote tip. Keep the lower edge reachable even when zoomed in.
let remote=false,largeView=false,folded=false
const lens=camera.clone(),border=document.createElement('div')
border.id='detail'
border.innerHTML='<span>吸嘴微距</span><button id="expand" aria-label="放大微距窗">⛶</button><button id="fold" aria-label="收起微距窗">×</button><small id="closeCount"></small>'
stage.append(border);border.hidden=true
$('expand').onclick=()=>{largeView=!largeView;dirty=true;$('expand').textContent=largeView?'−':'⛶'}
$('fold').onclick=()=>{folded=!folded;dirty=true;$('fold').textContent=folded?'＋':'×';$('fold').setAttribute('aria-label',folded?'打开微距窗':'收起微距窗')}
function tipPoint(a){
 const d=min(82,H*.16,a.y*.56,(H-a.y)*.54)
 return world({x:a.x,y:a.y-d})
}
function drawLens(){
 const live=mode===1&&!extra&&!settle
 border.hidden=!live
 if(!live){$('zoom').style.top='9px';return}
 const w=Math.round(min(W*(largeView?.56:.37),H*(largeView?.56:.37),largeView?315:212))
 const h=Math.round(w*.86),x=W-w-10,y=10
 border.classList.toggle('folded',folded)
 Object.assign(border.style,{left:x+'px',top:y+'px',width:w+'px',height:(folded?32:h)+'px'})
 $('zoom').style.top=(folded?49:h+17)+'px'
 $('closeCount').textContent='连续吸出 '+streak+' 颗'
 if(folded)return
 const depth=surface(head.x,head.y)
 lens.position.set(head.x+.28,head.y-3.2,depth+15)
 lens.up.set(-.82,.58,0)
 lens.lookAt(head.x,head.y,depth+1.4)
 const half=largeView?1.31:1.42
 Object.assign(lens,{left:-half+.22,right:half+.22,top:half*h/w+.47,bottom:-half*h/w+.47})
 lens.updateProjectionMatrix()
 renderer.setViewport(x,H-y-h,w,h);renderer.setScissor(x,H-y-h,w,h);renderer.setScissorTest(true)
 renderer.render(scene,lens)
 renderer.setScissorTest(false);renderer.setViewport(0,0,W,H)
}
canvas.onpointerdown=e=>{
 if(finish||settle)return
 initAudio();$('settings').hidden=true
 const a=loc(e);canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,a)
 if(fingers.size>1){stop(true);let g=pair();gesture={o:world(g.mid),ratio:zoom/g.d};return}
 if(active)return
 remote=e.pointerType==="touch"&&mode===1&&!extra
 const b=remote?tipPoint(a):world(a)
 if(e.button===2){drag=b;return}
 if(mode){
 oldSpot=b;pressed=true;show=true;streak=0;place(b.x,b.y);dirty=true;hint(extra?'上下滑动清理':'持续按住 · 等黑头松脱')
 }else{
 let p=nearest(a);if(p)startPin(p,a);else drag=b
 }
}
canvas.onpointermove=e=>{
 if(finish||settle)return
 const a=loc(e),b=world(a)
 if(!fingers.has(e.pointerId)){
 if(!active&&!flight.length&&e.pointerType==='mouse'){remote=false;
 if(mode){show=true;place(b.x,b.y)}else hover=nearest(a)
 dirty=true
 }
 return
 }
 fingers.set(e.pointerId,a)
 if(gesture&&fingers.size>=2){let g=pair();magnify(g.d*gesture.ratio,g.mid,gesture.o);return}
 if(drag){magnify(zoom,a,drag);return}
 if(pressed){if(extra)queued.push(b);const target=remote?tipPoint(a):b;place(target.x,target.y)}
 if(active&&extra===2&&hypot(a.x-active.a.x,a.y-active.a.y)>28)stop(true)
 if(active&&!extra&&!active.ret)active.target=clamp((active.a.y-a.y)/min(115,scale*(active.p.len+.25)))
}
function end(e){
 if(audio?.state==="suspended")audio.resume()
 fingers.delete(e.pointerId);gesture=null
 if(pressed&&queued.length)queued.push(world(loc(e)))
 stop(e.type!=='pointerup')
}
canvas.onpointerup=canvas.onpointercancel=end
canvas.onpointerleave=()=>{if(!pressed){hover=null;show=mode===1&&!extra;dirty=true}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{e.preventDefault();if(!active&&!pressed)magnify(zoom*exp(-e.deltaY*.0015),loc(e))}
window.onblur=()=>{stop(true);fingers.clear();gesture=null}
const ochre=new T.Color(0x71513a)
const v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3()
function strand(p,a,b,c,r){
 v0.copy(a)
 for(let i=1;i<=8;i++){
 const t=i/8
 v1.copy(a).multiplyScalar(sq(1-t)).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t)
 let w=.43+.39*sin(t*2.48)+.085*cos(p.phase+10*t)
 rod(strands,strands.count,v0,v1,r*w)
 strands.setColorAt(strands.count++,col.set(0xfff7dd).lerp(ochre,t**7))
 v0.copy(v1)
 }
 cap(p,c,r*.94)
}
function collect(p){
 p.opened=performance.now()
 buzz(extra===2?85:mode?62:75);p.done=true;stamp(p,true);total++;record.ids.push(p.i);count()
 clearTimeout(saveTimer);saveTimer=setTimeout(saveZone,180)
 if(mode){
 if(extra===3)scraped++
 streak++;hint((extra?'连续铲出　':'连续吸出　')+streak+' 颗')
 let t=audio.currentTime
 if(t>nextSound){
 nextSound=t+.022+rand()*.02
 if(extra){note(1800,510,.14,.31,true);return}
 let f=190+rand()*250
 note(f*.48,f*1.85,.073,.146);note(1550,400,.079,.21,true);note(f,94,.092,.07,false,.024)
 }
 }else{if(extra)loops++;else tweezed++;pop(p)}
}
// Increase time under suction only. Relaxation, travel and other tools keep their old timing.
function suctionThreshold(p){
 return .24+p.delay*.82+sq((p.len-.2)/.35)*.52+zone.holdExtra
}
function suction(dt){
 if(queued.length){for(let b of queued)sweep(b);queued=[]}
 if(pressed&&!extra){
 oldSpot=head.clone();sweep(oldSpot)
 const load=flight.filter(f=>!f.p.done).length


 if(load&&performance.now()-lastBuzz>340)buzz(42)
 if(load)hint('吸附中 '+load+' 颗　·　已吸出 '+streak+' 颗')
 }
 if(!pressed)oldSpot=null
 for(let i=flight.length-1;i>=0;i--){
 const f=flight[i],p=f.p
 if(f.edge){f.t+=dt;scrape(f,i);continue}
 const resistance=suctionThreshold(p)
 const distance=hypot(head.x-p.x,head.y-p.y)
 if(p.done)f.t+=dt
 else if(pressed&&distance<.566){
   f.t+=dt*(1-.39*sq(distance/.566))
 }else{
   f.t-=dt*3.6
   if(f.t<=0){
     cap(p,p.root,p.r);p.busy=false;flight.splice(i,1);continue
   }
 }
 let t=f.t/resistance,u=clamp((f.t-resistance)/.31),v=clamp((f.t-resistance-.31)/(.88+.24*p.len))
 const tension=clamp(t)
 const k=.37*sqrt(tension)+.63*tension**4+.023*sin(29*tension+p.phase)*sin(PI*tension)
 if(t>=1&&!p.done)collect(p)
 if(v>=1){cap(p,p.tip,0);stick(f);flight.splice(i,1);continue}
 const a=p.phase+u*3.1,r=.37*(1-u*u),x=head.x+r*cos(a),y=head.y+r*sin(a)
 const tail=v2.copy(p.root)
 let dist=hypot(head.x-p.x,head.y-p.y)
 tail.z+=contactForce*(.18*exp(-5*dist*dist)-.056*exp(-140*sq(dist-.63)))
 p.tip.copy(tail);p.tip.x+=k*(.105*cos(a)-.052);p.tip.y+=p.len*k*.73;p.tip.z+=k*p.len*1.31
 if(u>0){
 const w=u*(2-u)
 tail.x+=(x-tail.x)*w;tail.y+=(y-tail.y)*w;tail.z+=(5.33-tail.z)*w
 p.tip.x+=(x+.18*cos(a+2)-p.tip.x)*w;p.tip.y+=(y+.17*sin(a+2)-p.tip.y)*w;p.tip.z+=(5.42-p.tip.z)*w
 }
 if(v>0){travel(f,v,tail);continue}
 p.bend.copy(tail).lerp(p.tip,.5);p.bend.x+=k*(1-v)*.086*sin(a);p.bend.y-=k*(1-v)*.06
 strand(p,tail,p.bend,p.tip,p.r*(1-.42*v))
 }
}
function scrape(f,i){
 const p=f.p,k=clamp(f.t/.21),u=clamp((f.t-.21)/.38)
 if(k>=1&&!p.done)collect(p)
 if(u>=1){cap(p,p.tip,0);flight.splice(i,1);return}
 const root=v2.copy(p.root)
 root.y-=u*.29;root.z+=.16+u*.25
 p.tip.copy(root);p.tip.x+=k*.14*cos(p.phase+u*3);p.tip.y-=k*p.len*.54;p.tip.z+=k*.32
 p.bend.copy(root).lerp(p.tip,.5);p.bend.x+=.07*k
 strand(p,root,p.bend,p.tip,p.r*(1-u*u))
}
function pinStep(dt){
 const q=active,p=q.p
 q.time+=dt;if(extra&&!q.ret)q.target=clamp((q.time-.065)/(.38+p.delay))
 q.k+=clamp(q.target-q.k,-dt*4,dt*2.95)
 if(q.k>=.999&&!p.done){collect(p);q.fly=.001}
 if(q.fly)q.fly+=dt
 const f=clamp((q.fly||0)/.45),k=q.k,l=p.len*k*1.54
 const lift=(extra?-.088*sin(k*PI):.12*k-.043*(1-k)*min(1,q.time*10))*(1-clamp(f*4))
 deform({...p,r:.084},lift)
 const root=v2.copy(p.root);root.z+=lift+f*.58;root.y+=f*.69
 p.tip.copy(root);p.tip.y+=l*.75;p.tip.z+=l*.84
 p.bend.copy(root).lerp(p.tip,.5);p.bend.x+=sin(k*3.14)*.067
 const fade=clamp((1-f)*4)
 strand(p,root,p.bend,p.tip,p.r*fade)
 place(p.tip.x,p.tip.y);tool.position.z=p.tip.z+.024
 if(extra){place(p.x,p.y);tool.position.z=p.z+.07+lift;ring.scale.x=1-.26*sin(k*PI)}
 tool.scale.setScalar(fade);arms.forEach((o,i)=>o.position.x=(i?1:-1)*(p.r+.012+.102*clamp(1-q.time*10)))
 if(f>=1||q.ret&&k<.001){
 deform({...p,r:.084},0);p.busy=false;active=null;hover=null;tool.visible=shadow.visible=false;hint()
 }
}
function compare(){
 record.phase=8;saveZone();updateZone()
 document.querySelector('#report h1').textContent=zone.name+'护理完成'
 let next=(zoneIndex+1)%zones.length
 for(let k=1;k<zones.length;k++){
   const i=(zoneIndex+k)%zones.length
   if(loadZone(zones[i]).phase!==8){next=i;break}
 }
 $('next').textContent='前往'+zones[next].name
 $('next').onclick=()=>navigateZone(next)
 home();tool.visible=shadow.visible=false;$u.contact.value.z=0
 function shot(){renderer.render(scene,camera);return canvas.toDataURL('image/jpeg',.95)}
 $('after').src=shot()
 points.forEach(p=>cap(p,p.root,p.r));caps.instanceMatrix.needsUpdate=true;paint(true);$u.heal.value=0
 $('before').src=shot()
 $('split').oninput();$('stats').textContent=['吸附仪 '+(total-tweezed-loops-scraped),'精细镊 '+tweezed,'粉刺圈 '+loops,'护理铲 '+scraped].join(' · ')
 $('report').hidden=false
}
let last=performance.now(),lastHeal=0
function recovery(t){
 if(t-lastHeal<110||!total||settle)return
 lastHeal=t
 let changed=false
 for(let p of points)if(p.done&&!p.healed){
 let age=t-p.opened
 if(age<860)continue
 p.healed=age>2290
 let x=512+p.x*204.8,y=512-p.y*204.8,r=p.r*204.8
 brush.globalCompositeOperation='destination-out'
 brush.fillStyle='rgba(0,0,0,0.068)'
 brush.beginPath();brush.arc(x,y,r*2.3,0,PI*2);brush.fill()
 brush.globalCompositeOperation='source-over';changed=true
 }
 if(changed){mask.needsUpdate=true;dirty=true}
}

function frame(t){
 recovery(t);let dt=min(.06,(t-last)/1000);last=t
 if(!dirty&&!pressed&&contactForce<.002&&!flight.length&&!active&&!settle&&!queued.length){requestAnimationFrame(frame);return}
 if(settle){careFrame(dt);return}
 strands.count=0
 if(strands.instanceColor)strands.instanceColor.needsUpdate=true
 tool.visible=shadow.visible=mode?(show||pressed||flight.length>0):!!(active||hover)
 if(mode){
 contactForce+=((pressed?1:0)-contactForce)*min(1,dt*14)
 $u.contact.value.z=contactForce
 suction(dt)

 }else contactForce=0
 if(!mode&&active)pinStep(dt)

 else if(hover){place(hover.x,hover.y);arms.forEach((o,i)=>o.position.x=(i?1:-1)*.115)}
 if(total===points.length&&!flight.length&&!active){
 beginCare()
 }
 caps.instanceMatrix.needsUpdate=strands.instanceMatrix.needsUpdate=true
 renderer.render(scene,camera);drawLens();dirty=false;requestAnimationFrame(frame)
}
if(navigator.maxTouchPoints){
 const unlock=document.createElement('button');unlock.textContent=navigator.vibrate&&localStorage.getItem('velia-haptic')!=='off'?'轻触开启声音与震动':'轻触开启 ASMR'
 unlock.style.cssText='position:absolute;bottom:12%;left:50%;transform:translateX(-50%);background:#244d42;color:white;padding:14px 24px;white-space:nowrap;z-index:4'
 stage.append(unlock)
 unlock.onclick=()=>{initAudio();buzz(85);note(395,565,.18,.095);unlock.remove()}
 window.addEventListener('pointerup',e=>{initAudio();if(e.target===unlock)buzz(85);unlock.remove()},{once:true})
}
window.addEventListener('pagehide',saveZone)
document.querySelector('aside').firstChild.nodeValue=zone.name+'清理'
window.onresize=resize;resize();select(1);place(head.x,head.y);count();window.addEventListener("load",()=>requestAnimationFrame(frame),{once:true})
