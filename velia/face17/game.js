let W,H,scale,zoom=1,cx=0,cy=0,mode=0,active=null,total=0,tweezed=0,pan,gesture,dirty=true,finish=0,hover
const fingers=new Map()
camera.position.z=18
function view(){
 scale=min(W/7.05,H/8.8)*zoom
 let w=W/scale/2,h=H/scale/2
 if(zoom>1){
  cx=clamp(cx,-4.38,4.38);cy=clamp(cy,-4.24,4.24)
 }else{
  cx=clamp(cx,-max(0,4.38-w),max(0,4.38-w));cy=clamp(cy,-max(0,4.24-h),max(0,4.51-h))
 }
 Object.assign(camera,{left:cx-w,right:cx+w,top:cy+h,bottom:cy-h})
 camera.updateProjectionMatrix();dirty=true
}
function resize(){
 W=stage.clientWidth;H=stage.clientHeight
 renderer.setPixelRatio(min(devicePixelRatio,2,1500/max(W,H)))
 renderer.setSize(W,H);view()
}
function home(){cx=cy=0;zoom=1;view()}
function world(a){return {x:cx+(a.x-W/2)/scale,y:cy-(a.y-H/2)/scale}}
function magnify(z,a={x:W/2,y:H/2},origin=world(a)){
 zoom=clamp(z,1,3.6);view()
 let b=world(a);cx+=origin.x-b.x;cy+=origin.y-b.y;view()
}
function count(){
 document.documentElement.style.setProperty('--done',total/points.length*100+'%')
 $('count').textContent=total+' / '+points.length
 $('bar').style.width=total/points.length*100+'%'
}
$('gear').onclick=()=>$('settings').hidden=!$('settings').hidden
$('vol').oninput=volume
$('mute').onclick=()=>{muted=!muted;$('wave').setAttribute('d',muted?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 4Q26 12 19 20');volume()}
$('pin').onclick=()=>select(0);$('vac').onclick=()=>select(1)
$('home').onclick=home;$('plus').onclick=()=>magnify(zoom*1.28);$('minus').onclick=()=>magnify(zoom/1.28)
$('again').onclick=$('reset').onclick=()=>location.reload()
$('split').oninput=()=>$('before').style.clipPath='inset(0 '+(100-$('split').value)+'% 0 0)'
function loc(e){let r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
