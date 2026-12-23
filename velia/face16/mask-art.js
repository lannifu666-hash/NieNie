// Fabric patterns are drawn in normalized face coordinates, with Y pointing up.
function maskFabric(outline,cutouts=()=>{}){
 const c=document.createElement('canvas');c.width=c.height=768
 const g=c.getContext('2d'),s=c.width
 g.setTransform(s/2,0,0,-s/2,s/2,s/2)
 g.beginPath();outline(g);g.closePath();g.fillStyle='#e9e3d6';g.fill()
 g.globalCompositeOperation='destination-out'
 g.beginPath();cutouts(g);g.fill()
 g.setTransform(1,0,0,1,0,0)
 g.globalCompositeOperation='source-atop'
 g.setTransform(s/2,0,0,-s/2,s/2,s/2)
 g.beginPath();outline(g);g.closePath()
 g.strokeStyle='rgba(132,116,96,.22)';g.lineWidth=.012;g.stroke()
 g.setTransform(1,0,0,1,0,0)
 let seed=371
 function grain(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<6000;i++){
  const x=grain()*s,y=grain()*s
  g.strokeStyle=i%3?'rgba(255,255,246,.20)':'rgba(105,100,86,.10)'
  g.lineWidth=.65;g.beginPath();g.moveTo(x,y)
  g.lineTo(x+1+grain()*3,y+(grain()-.5)*2);g.stroke()
 }
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t
}
const faceFabric=maskFabric(g=>{
 g.moveTo(0,.985);g.bezierCurveTo(.48,1,.68,.83,.75,.65)
 g.bezierCurveTo(.91,.43,.95,.12,.92,-.16)
 g.bezierCurveTo(.87,-.48,.72,-.70,.48,-.89)
 g.quadraticCurveTo(0,-1.03,-.48,-.89)
 g.bezierCurveTo(-.72,-.70,-.87,-.48,-.92,-.16)
 g.bezierCurveTo(-.95,.12,-.91,.43,-.75,.65)
 g.bezierCurveTo(-.68,.83,-.48,1,0,.985)
},g=>{
 for(const x of [-.528,.528]){
  g.moveTo(x-.30,.19);g.quadraticCurveTo(x,.41,x+.30,.19)
  g.quadraticCurveTo(x,.015,x-.30,.19);g.closePath()
 }
 g.moveTo(-.35,-.54);g.quadraticCurveTo(0,-.47,.35,-.54)
 g.quadraticCurveTo(0,-.67,-.35,-.54);g.closePath()
 for(const x of [-.157,.157]){
  g.moveTo(x-.064,-.32);g.quadraticCurveTo(x,-.279,x+.064,-.32)
  g.quadraticCurveTo(x,-.345,x-.064,-.32);g.closePath()
 }
})
const regionFabrics=[
 maskFabric(g=>{ // Bridge and nose wings
  g.moveTo(-.29,.97);g.quadraticCurveTo(0,1.02,.29,.97)
  g.bezierCurveTo(.35,.5,.44,.05,.82,-.19)
  g.quadraticCurveTo(1,-.32,.94,-.65)
  g.quadraticCurveTo(.55,-.98,0,-.91)
  g.quadraticCurveTo(-.55,-.98,-.94,-.65)
  g.quadraticCurveTo(-1,-.32,-.82,-.19)
  g.bezierCurveTo(-.44,.05,-.35,.5,-.29,.97)
 },g=>{for(const x of [-.62,.62]){g.moveTo(x+.19,-.63);g.ellipse(x,-.63,.19,.09,0,0,PI*2)}}),
 ...[-1,1].map(side=>maskFabric(g=>{
  const x=v=>v*side
  g.moveTo(x(-.94),.35);g.quadraticCurveTo(x(-.65),.94,x(-.12),.90)
  g.quadraticCurveTo(x(.57),.79,x(.96),.40)
  g.quadraticCurveTo(x(.98),-.22,x(.50),-.70)
  g.quadraticCurveTo(x(.05),-1.01,x(-.43),-.79)
  g.quadraticCurveTo(x(-.83),-.48,x(-.94),.35)
 })),
 maskFabric(g=>{
  g.moveTo(-.97,-.40);g.quadraticCurveTo(-.86,.42,-.47,.77)
  g.quadraticCurveTo(0,1.03,.47,.77);g.quadraticCurveTo(.86,.42,.97,-.40)
  g.quadraticCurveTo(.6,-.70,0,-.65);g.quadraticCurveTo(-.6,-.70,-.97,-.40)
 }),
 maskFabric(g=>{ // Chin edge follows the lower lip and jaw
  g.moveTo(-.95,.24);g.quadraticCurveTo(-.66,.88,0,.68)
  g.quadraticCurveTo(.66,.88,.95,.24)
  g.quadraticCurveTo(.86,-.51,.35,-.88)
  g.quadraticCurveTo(0,-1,-.35,-.88)
  g.quadraticCurveTo(-.86,-.51,-.95,.24)
 })
]
const fabricPixels=new Map()
function maskCovers(p,region){
 let u,v,t
 if(region<0){
  u=p.x/7.2+.5;v=(p.y+.15)/8.6+.5;t=faceFabric
 }else{
  const r=regions[region],cy=region===4?-3.70:r.y
  u=(p.x-r.x)/(r.rx*.94)*.5+.5
  v=(p.y-cy)/(region===4?.47:r.ry*.94)*.5+.5
  t=regionFabrics[region]
 }
 if(u<0||u>=1||v<0||v>=1)return false
 if(!fabricPixels.has(t)){
  const c=t.image
  fabricPixels.set(t,c.getContext('2d').getImageData(0,0,c.width,c.height).data)
 }
 const s=t.image.width,x=Math.floor(u*s),y=Math.floor((1-v)*s)
 return fabricPixels.get(t)[(y*s+x)*4+3]>128
}
