// Region views share one set of targets and one cleaning state.

const zoneNav=$('zones')
function updateZones(){
 for(const b of zoneNav.querySelectorAll('button')){
  const i=Number(b.dataset.region)
  const list=i<0?points:points.filter(p=>p.region===i)
  const remaining=list.reduce((n,p)=>n+!p.done,0)
  b.querySelector('small').textContent='剩 '+remaining
  b.classList.toggle('on',i===currentRegion)
  b.classList.toggle('done',i>=0&&points.filter(p=>p.region===i).every(p=>p.done))
 }
}
function regionView(i){
 if(pressed||active||loopBatch||flight.length||settle)return
 currentRegion=i;document.body.classList.toggle("overview",i<0)
 if(i<0)home()
 else{
  const q=regions[i]
  zoom=clamp(min(W/(q.rx*(i===4?2.25:2.85)),H/(q.ry*2.85))/min(W/7.05,H/8.8),1,3.6)
  cx=q.x;cy=q.y;view();place(q.x,q.y)
 }
 updateZones();dirty=true
}
;[{name:'全脸'},...regions].forEach((q,j)=>{
 const b=document.createElement('button')
 b.innerHTML='<span>'+q.name+'</span><small></small>';b.dataset.region=j-1;b.onclick=()=>regionView(j-1);zoneNav.append(b)
})
updateZones()


const down=canvas.onpointerdown
canvas.onpointerdown=e=>{
 if(currentRegion<0&&!settle){
  const p=world(loc(e))
  const best=regions.map((r,i)=>({i,d:sq((p.x-r.x)/r.rx)+sq((p.y-r.y)/r.ry)})).sort((a,b)=>a.d-b.d)[0]
  regionView(best.i)
  return
 }
 down(e)
}

document.body.classList.add("overview");hint("选择区域放大护理")

const originalCount=count
count=function(){originalCount();updateZones()}
