scene.add(new T.HemisphereLight(0xfff6ed,0xc78a79,1.05))
let key=new T.DirectionalLight(0xfffafa,1.17);key.position.set(-3,6,5);scene.add(key)
const mat=(color,shine=32)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x292421})
const sphere=new T.SphereGeometry(1,24,16)
function oval(parent,m,x,y,z,a,b,c){
 let o=mesh(sphere,m,parent);o.position.set(x,y,z);o.scale.set(a,b,c);return o
}
const metal=new T.ShaderMaterial({vertexShader:`varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 n;void main(){vec3 v=normalize(n);float q=v.x*.8+v.y*.6;float a=.58+.24*sin(9.*q)+.14*sin(19.*q)+.32*exp(-90.*q*q);gl_FragColor=vec4(vec3(.93,.99,1.)*a+vec3(.13,.045,0.)*max(0.,-v.y),1.);}`})
let tool=new T.Group(),jaws=new T.Group(),sucker=new T.Group()
scene.add(tool);tool.add(jaws,sucker);tool.rotation.z=-.68
const mint=mat(0x205849), white=mat(0xe8e9de)
function shaft(group,m,a,b,r,R=r){
 let start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start)
 let o=mesh(new T.CylinderGeometry(R,r,d.length(),32),m,group)
 o.position.copy(start.lerp(end,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
}
let arms=[-1,1].map(s=>{
 let g=new T.Group();jaws.add(g)
 shaft(g,metal,[0,0,0],[s*.09,.52,.66],.033,.084)
 shaft(g,metal,[s*.09,.52,.66],[s*.07,2.76,3.1],.084,.128)
 shaft(g,mint,[s*.083,1.34,1.56],[s*.07,2.62,2.95],.122,.144)
 for(let j=0;j<6;j++)shaft(g,metal,[s*.08,1.44+j*.09,1.67+j*.098],[s*.08,1.465+j*.09,1.697+j*.098],.129)
 oval(g,metal,0,0,0,.036,.047,.037)
 return g
})
shaft(jaws,metal,[-.19,2.76,3.1],[.19,2.76,3.1],.125)
let shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128
let ctx=shadeCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
gradient.addColorStop(0,'#411709');gradient.addColorStop(1,'#41170900');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
let shadow=mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shadeCanvas),depthTest:false,depthWrite:false,opacity:.22}))
shadow.renderOrder=1
let audio,master,noise,muted=false
const $=id=>document.getElementById(id)
function initAudio(){
 if(!audio){
 audio=new AudioContext();master=audio.createGain();master.connect(audio.destination)
 noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 volume()
 }
 if(audio.state==='suspended')audio.resume()
}
function volume(){if(master)master.gain.setTargetAtTime(muted?0:$('vol').value/100,audio.currentTime,.015)}
function note(f,end,d,v,noisy=false,delay=0){
 let t=audio.currentTime+delay,g=audio.createGain(),src=noisy?audio.createBufferSource():audio.createOscillator(),out=src
 if(noisy){src.buffer=noise;out=audio.createBiquadFilter();out.type='bandpass';out.Q.value=1.6;src.connect(out)}
 out.frequency.setValueAtTime(f*(.955+Math.random()*.09),t);out.frequency.exponentialRampToValueAtTime(end,t+d)
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+min(.012,d*.15));g.gain.exponentialRampToValueAtTime(.0001,t+d)
 out.connect(g);g.connect(master);src.start(t,noisy?Math.random():0);src.stop(t+d);return g
}
function pop(p){let f=39/p.r;note(f*.48,f*1.6,.105,.29);note(1250,270,.15,.31,true);note(f,76,.18,.17,false,.034)}
function grip(){note(3500,900,.065,.24,true);note(1610,995,.055,.058,false,.009)}



