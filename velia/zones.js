// Each module owns its distribution and its save namespace.
const treatment='blackheads'
const zones=[
 {id:'nose',holdExtra:0,name:'鼻部',size:640},
 {id:'left',holdExtra:0.15,name:'左脸颊',size:1000,rx:2.11,ry:1.96},
 {id:'right',holdExtra:0.55,name:'右脸颊',size:1000,rx:2.11,ry:1.96},
 {id:'brow',holdExtra:1.05,name:'额头',size:1200,rx:2.27,ry:1.83},
 {id:'chin',holdExtra:1.65,name:'下巴',size:800,rx:2.02,ry:1.49}
]
const zoneIndex=Math.max(0,zones.findIndex(z=>z.id===new URLSearchParams(location.search).get('zone')))
const zone=zones[zoneIndex],isNose=zoneIndex===0
const saveKey=z=>'velia.v12.'+treatment+'.'+z.id
function loadZone(z){
 try{
   const s=JSON.parse(localStorage.getItem(saveKey(z)))
   if(s&&Array.isArray(s.ids)&&s.ids.every(i=>Number.isInteger(i)&&i>=0&&i<z.size))return s
 }catch{}
 return {ids:[],stats:[0,0,0],phase:0}
}
const record=loadZone(zone),cleared=new Set(record.ids)
let saveTimer
function saveZone(){
 clearTimeout(saveTimer)
 record.stats=[tweezed,loops,scraped]
 try{localStorage.setItem(saveKey(zone),JSON.stringify(record))}
 catch{document.getElementById('sum').textContent='仅本页有效'}
}
function navigateZone(i){
 saveZone()
 location.replace('?zone='+zones[i].id)
}
function resetZone(){
 clearTimeout(saveTimer)
 window.removeEventListener('pagehide',saveZone)
 try{localStorage.removeItem(saveKey(zone))}catch{}
 location.reload()
}
const tabs=document.getElementById('zones'),labels=[]
let otherCount=0
zones.forEach((z,i)=>{
 const state=i===zoneIndex?record:loadZone(z)
 if(i!==zoneIndex)otherCount+=state.ids.length
 const btn=document.createElement('button')
 btn.innerHTML=z.name+'<small></small>'
 const label=btn.lastChild
 labels.push(label)
 label.textContent=state.phase===8?'✓ 已护理':state.ids.length+' / '+z.size
 if(i===zoneIndex)btn.setAttribute('aria-current','page')
 else btn.onclick=()=>navigateZone(i)
 tabs.append(btn)
})
function updateZone(){
 labels[zoneIndex].textContent=record.phase===8?'✓ 已护理':total+' / '+zone.size
 document.getElementById('sum').textContent='已清理 '+(total+otherCount)+' / '+zones.reduce((s,z)=>s+z.size,0)
}
function zoneSurface(x,y){
 if(zoneIndex===3)return 1.35-.037*x*x-.029*y*y
 if(zoneIndex===4)return 1.55*Math.exp(-.059*x*x-.102*(y+.39)**2)
 const side=zoneIndex===1?1:-1
 return 1.53*Math.exp(-.044*(x+.63*side)**2-.039*(y-.26)**2)+.45*Math.exp(-.9*(x-side*3.6)**2-.5*y*y)
}
function populateZone(){
 seed=7949+zoneIndex*8269
 for(let i=0;i<80000&&points.length<zone.size;i++){
   const u=2*rand()-1,v=2*rand()-1
   const side=zoneIndex===1?1:-1
   const edge=zoneIndex===3?u**4+v*v:zoneIndex===4?u*u+v*v:u*u+v*v+.34*side*u*v
   // Taper density at the edges and leave small, uneven gaps between clusters.
   const edgeWeight=clamp((1.11-edge)/.64)
   const cluster=.66+.29*cos(9*u+3*v)*sin(8*v)+.15*sin(13*v+4*u)
   if(rand()>edgeWeight*cluster)continue
   const x=u*zone.rx,y=v*zone.ry+(zoneIndex===4?-.31+.26*u*u:zoneIndex===3?-.14*u*u:0)
   const r=.018+.034*rand()**1.55*(.55+.45*edgeWeight)
   if(points.some(p=>sq(p.x-x)+sq(p.y-y)<sq(p.r+r+.019)))continue
   points.push({x,y,z:surface(x,y),r,len:.16+r*3.9+rand()*.19,delay:.19+r*3.6+.33*rand(),phase:rand()*6.28})
 }
}

