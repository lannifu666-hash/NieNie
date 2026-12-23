const T=THREE, scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,4,-4,.01,40)
const renderer=new T.WebGLRenderer({antialias:true}), canvas=renderer.domElement, stage=document.querySelector('main')
stage.prepend(canvas)
const {exp,sin,cos,abs,sqrt,hypot,min,max,PI}=Math, clamp=(x,a=0,b=1)=>max(a,min(b,x)),sq=x=>x*x
let seed=887
function rand(){seed=16807*seed%2147483647;return seed/2147483647}
function mesh(g,m,parent=scene){let obj=new T.Mesh(g,m);parent.add(obj);return obj}
function surface(x,y){
 const a=sqrt(x*x+.028),t=y+.76
 return 1.39*exp(-sq(x/(1.09+.26*exp(-sq(t/1.5))))-sq((y-1)/4.1))/(1+exp(-6*(y+1.93)))+
 1.16*exp(-sq(x/1.18)-sq(t/1.03))+
 1.15*exp(-sq((a-1.65)/.72)-sq((t+.41)/.83))-
 .62*exp(-sq((a-1.14)/.48)-sq((t+1.01-.18*(a-1))/.25))+
 .58*exp(-sq(x/.46)-sq((t+1.25)/.47))+
 .43*exp(-sq((a-3.7)/1.7)-sq(y/2.6))-.12*exp(-sq(x/.24)-sq((y+3)/.9))
}

const regions=[
 {name:'鼻部',x:0,y:-.91,rx:1.12,ry:1.15,n:900},
 {name:'左颊',x:-2.05,y:-.8,rx:1.18,ry:1.42,n:900},
 {name:'右颊',x:2.05,y:-.8,rx:1.18,ry:1.42,n:900},
 {name:'额头',x:0,y:2.73,rx:2.15,ry:1.02,n:900},
 {name:'下巴',x:0,y:-3.63,rx:1.52,ry:.60,n:900}
]
const points=[],cells=new Map(),cellSize=.14
function cellKey(x,y){return x+","+y}
function crowded(x,y,r,stretch){
 const X=Math.floor(x/cellSize),Y=Math.floor(y/cellSize)
 for(let a=X-2;a<=X+2;a++)for(let b=Y-2;b<=Y+2;b++)for(const p of cells.get(cellKey(a,b))||[]){
  if(sq(p.x-x)+sq(p.y-y)<sq((p.r*max(1,p.stretch)+r*max(1,stretch))*.55+.003))return true
 }
 return false
}
for(let region=0;region<regions.length;region++){
 const q=regions[region],clusters=Array.from({length:7},()=>({x:(rand()*1.5-.75),y:(rand()*1.5-.75),r:.17+rand()*.39}))
 let count=0
 for(let i=0;i<250000&&count<q.n;i++){
  let u=rand()*2-1,v=rand()*2-1
  if(rand()<.62){let c=clusters[rand()*clusters.length|0];u=c.x+(rand()+rand()-1)*c.r*2;v=c.y+(rand()+rand()-1)*c.r*2}
  if(u*u+v*v>1)continue
  let x=q.x+u*q.rx,y=q.y+v*q.ry
  if(region===0&&y< -1.65&&abs(x)>.42)continue
  let big=rand()<.16,r=(big?.024+rand()*.012:.0075+.017*rand()**1.7)
  let stretch=big?1.7+rand()*.8:.78+rand()*.85
  let angle=(rand()-.5)*1.25+(region===1?-.34:region===2?.34:0)
  if(crowded(x,y,r,stretch))continue
  points.push({x,y,z:surface(x,y),r,region,stretch,angle,len:.23+r*4.3+rand()*.22+(big?.16+rand()*.38:0),delay:.26+r*4+rand()*.35,phase:rand()*6.28})
  const key=cellKey(Math.floor(x/cellSize),Math.floor(y/cellSize));if(!cells.has(key))cells.set(key,[]);cells.get(key).push(points[points.length-1])
  count++
 }
}
const mapCanvas=document.createElement('canvas');mapCanvas.width=mapCanvas.height=2048
const brush=mapCanvas.getContext('2d'),mask=new T.CanvasTexture(mapCanvas)
mask.generateMipmaps=false;mask.minFilter=T.LinearFilter
function stamp(p,open){
 let x=1024+p.x*204.8,y=1024-p.y*204.8,r=p.r*204.8
 brush.save();brush.translate(x,y);brush.rotate(-p.angle);brush.scale(1,p.stretch);x=y=0
 let g=brush.createRadialGradient(x,y,0,x,y,r*3)
 g.addColorStop(0,open?'#bdaf00':'#00ff00')
 g.addColorStop(.21,open?'#996500':'#00c400')
 g.addColorStop(.32,open?'#792400':'#009500')
 g.addColorStop(.38,open?'#651038':'#004246')
 g.addColorStop(.47,open?'#460023':'#120265')
 g.addColorStop(.63,open?'#230000':'#00000000')
 g.addColorStop(1,'#00000000')
 brush.fillStyle=g;brush.fillRect(x-r*3,y-r*3,r*6,r*6);brush.restore();mask.needsUpdate=true
}
function paint(all=false){brush.clearRect(0,0,2048,2048);points.forEach(p=>stamp(p,!all&&p.done))}
paint()
// Tiled relief field with irregular pores, fine grain and pigment
let n=1024, field=new Float32Array(n*n), data=new Uint8Array(n*n*4)
for(let i=0;i<n*n;i++)field[i]=rand()*.095
for(let j=0;j<5200;j++){
 let x=rand()*n|0,y=rand()*n|0,r=1+rand()*3.6
 for(let u=-9;u<=9;u++)for(let v=-9;v<=9;v++){
 let d=(sq(u+v*.24)+sq(v*.83))/sq(r)
 field[((y+v)&1023)*n+((x+u)&1023)]+= .21*exp(-d*.46)-.76*exp(-d*2.4)
 }}
for(let i=0;i<field.length;i++){
 let h=field[i]
 data.set([clamp(128+210*(field[(i+1)%field.length]-h),0,255),clamp(128+210*(field[(i+n)%field.length]-h),0,255),clamp(128+h*190,0,255),255],i*4)
}
const grain=new T.DataTexture(data,n,n)
grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true
const geo=new T.PlaneGeometry(28,20,560,400), pos=geo.attributes.position
let base=[]
for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i);base[i]=surface(x,y);pos.setZ(i,base[i])}
geo.computeVertexNormals()
const portrait=new T.TextureLoader().load(portraitURL,()=>{dirty=true})
const skin=mesh(geo,new T.ShaderMaterial({
 uniforms:{face:{value:portrait},grain:{value:grain},mask:{value:mask},contact:{value:new T.Vector3(0,0,0)},wet:{value:0},heal:{value:0},zoneHeal:{value:new Float32Array(5)},glow:{value:0},zoneGlow:{value:new Float32Array(5)}},
 vertexShader:`uniform vec3 contact;varying vec3 P,N;void main(){
 P=position;N=normal;
 vec2 d=P.xy-contact.xy;float l=length(d);
 float bump=exp(-dot(d,d)*5.);float lip=exp(-140.*(l-.63)*(l-.63));
 P.z+=contact.z*(.18*bump-.056*lip);
 N=normalize(N+vec3(contact.z*d*(1.65*bump-18.*(l-.63)*lip),0.));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);}`,
 fragmentShader:`varying vec3 P,N;uniform sampler2D face;uniform sampler2D grain;uniform sampler2D mask;uniform vec3 contact;uniform float heal;uniform float wet;uniform float zoneHeal[5];uniform float glow;uniform float zoneGlow[5];
 float bell(vec2 p){return exp(-dot(p,p));}
 void main(){
 vec2 p=P.xy;float x=abs(p.x),y=p.y;
 vec3 m=texture2D(grain,p*.128).rgb-.5;
 vec3 b=texture2D(grain,p*.47).rgb-.5;
 vec3 normal=normalize(N-vec3(m.xy*.83+b.xy*.38,0.));
 float nost=bell(vec2((x-1.13)/.49,(y+1.77-.29*(x-1.))/ .235));
 float shade=bell(vec2((x-1.35)/1.15,(y+1.86)/.45))+.55*bell(vec2((x-2.29)/.25,(y+1.31)/.74));
 float blush=bell(vec2(x*.48,(y+.84)*.69));
 vec3 color=mix(vec3(1.,.778,.666),vec3(.971,.587,.49),.72*blush+.2*shade);
 color+=.032*sin(4.*x+sin(y*8.))*sin(6.*y+x)*vec3(.25,.6,.6)+.32*m.z+.09*b.z;
 vec3 L=normalize(vec3(-.52,.76,1.));
 float diff=dot(normal,L);
 float s=max(0.,dot(normal,normalize(L+vec3(0,0,1))));
 color*=.78+.245*diff+.055*normal.x;
 color+=vec3(1.,.94,.89)*(.075*pow(s,10.)+.085*pow(s,58.))*(1.+m.z);
 color=mix(color,vec3(.31,.115,.085),clamp(shade*.49,0.,1.));
 color=mix(color,vec3(.125,.046,.038),smoothstep(.13,.73,nost));

 vec3 h=texture2D(mask,p/10.+.5).rgb;
 float dist=length(p-contact.xy);
 float pressure=exp(-dist*dist*2.9)*contact.z;
 vec2 uv=vec2(p.x/8.8+.5,p.y/8.8+.485);
 uv+=(p-contact.xy)*pressure*.007;
 color=texture2D(face,uv).rgb+.12*m.z+.065*b.z;
 color+=vec3(.84,.76,.68)*dot(m.xy+b.xy*.42,vec2(-.27,.42));
 color+=vec3(.032,.027,.024)*(pow(s,24.)-.22)*(1.+m.z);
 color+=pressure*(diff-.72)*.24;
 color+=vec3(.06,-.105,-.074)*pressure;
 color-=.16*contact.z*exp(-pow(abs(dist-.63)*19.,2.));
 float localHeal=max(
 zoneHeal[0]*(1.-smoothstep(.76,1.16,length((p-vec2(0.,-.91))/vec2(1.12,1.15)))),
 max(zoneHeal[1]*(1.-smoothstep(.76,1.16,length((p-vec2(-2.05,-.8))/vec2(1.18,1.42)))),
 max(zoneHeal[2]*(1.-smoothstep(.76,1.16,length((p-vec2(2.05,-.8))/vec2(1.18,1.42)))),
 max(zoneHeal[3]*(1.-smoothstep(.76,1.16,length((p-vec2(0.,2.73))/vec2(2.15,1.02)))),
 zoneHeal[4]*(1.-smoothstep(.76,1.16,length((p-vec2(0.,-3.63))/vec2(1.52,.60))))))));
 float healed=max(heal,localHeal);
 float faceSkin=1.-smoothstep(.86,1.02,length((p-vec2(0.,-.15))/vec2(3.43,4.14)));
 float eyes=length((vec2(abs(p.x),p.y)-vec2(1.9,.67))/vec2(1.14,.54));
 float lips=length((p-vec2(0.,-2.55))/vec2(1.27,.48));
 faceSkin*=smoothstep(.85,1.18,eyes)*smoothstep(.85,1.18,lips);
 float finishGlow=max(glow*faceSkin,max(
 zoneGlow[0]*(1.-smoothstep(.72,1.03,length((p-vec2(0.,-.91))/vec2(1.05,1.08)))),
 max(zoneGlow[1]*(1.-smoothstep(.72,1.03,length((p-vec2(-2.05,-.8))/vec2(1.11,1.33)))),
 max(zoneGlow[2]*(1.-smoothstep(.72,1.03,length((p-vec2(2.05,-.8))/vec2(1.11,1.33)))),
 max(zoneGlow[3]*(1.-smoothstep(.72,1.03,length((p-vec2(0.,2.73))/vec2(2.02,.96)))),
 zoneGlow[4]*(1.-smoothstep(.72,1.03,length((p-vec2(0.,-3.70))/vec2(1.43,.47)))))))));
 // Preserve the photographed contours while softening fine uneven texture.
 float g=finishGlow;
 if(g>.001){
 vec2 d=vec2(.0032,.0032);
 vec3 soft=(texture2D(face,uv+vec2(d.x,0)).rgb+
            texture2D(face,uv-vec2(d.x,0)).rgb+
            texture2D(face,uv+vec2(0,d.y)).rgb+
            texture2D(face,uv-vec2(0,d.y)).rgb+
            texture2D(face,uv+d).rgb+texture2D(face,uv-d).rgb+
            texture2D(face,uv+vec2(d.x,-d.y)).rgb+
            texture2D(face,uv+vec2(-d.x,d.y)).rgb)*.125;
 color=mix(color,soft,g*.66);
 float lum=dot(color,vec3(.299,.587,.114));
 color=mix(color,vec3(lum*1.08,lum*1.025,lum*.99),g*.16);
 color+=g*(vec3(.022,.029,.026)+vec3(.025,.029,.026)*pow(s,20.));
 }
 healed=max(healed,g*.94);
 color-=vec3(.035,.156,.126)*h.r*(1.-healed);
 vec2 delta=vec2(-.0011,.0015);
 float bevel=texture2D(mask,p/10.+.5+delta).b-texture2D(mask,p/10.+.5-delta).b;
 color+=vec3(.86,.68,.56)*(h.b*.075+bevel*.34)*(1.-healed);
 color=mix(color,vec3(.19,.083,.046),h.g*.76*(1.-healed));
 float zone=bell(vec2(p.x*.62,(p.y+.36)*.63));
 color+=vec3(.03,-.09,-.066)*zone*h.r*(1.-healed);
 color+=localHeal*vec3(.025,.032,.029)*(.4+pow(s,24.));
 color+=wet*zone*(.05+.28*pow(s,26.)+.11*m.z);
 float edge=max(1.-smoothstep(-4.66,-4.18,p.y),
            max(smoothstep(4.48,4.86,p.y),smoothstep(4.30,4.75,abs(p.x))));
 color=mix(color,vec3(.86,.78,.69),edge);
 gl_FragColor=vec4(color,1.);
 }`
}))
function deform(p,k){
 let col=Math.round((p.x+14)*20),row=Math.round((10-p.y)*20)
 for(let j=row-12;j<=row+12;j++)for(let a=col-12;a<=col+12;a++){
 let i=j*561+a,d=(sq(pos.getX(i)-p.x)+sq(pos.getY(i)-p.y))/sq(p.r)
 pos.setZ(i,base[i]+k*exp(-d*.22))
 }
  let norm=geo.attributes.normal
 for(let j=row-13;j<=row+13;j++)for(let a=col-13;a<=col+13;a++){
 let i=j*561+a,x=pos.getZ(i-1)-pos.getZ(i+1),y=pos.getZ(i+561)-pos.getZ(i-561),l=hypot(x,y,.1)
 norm.setXYZ(i,x/l,y/l,.1/l)
 }
 norm.needsUpdate=pos.needsUpdate=true
}
let hair=[]
for(let i=0;i<1800;i++){
 let x=rand()*10-5,y=rand()*8-4,l=(.024+rand()*.065)*(abs(x)<2?.54:1)
 let dx=l*(sin(y*3)*.4+Math.sign(x)*.65+rand()*.5)
 hair.push(x,y,surface(x,y)+.006,x+dx,y-l,surface(x+dx,y-l)+.026)
}
let fuzz=new T.BufferGeometry()
fuzz.setAttribute('position',new T.Float32BufferAttribute(hair,3))
scene.add(new T.LineSegments(fuzz,new T.LineBasicMaterial({color:0x733e26,transparent:true,opacity:.046})))


