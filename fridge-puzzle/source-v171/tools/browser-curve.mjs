import {spawn} from 'node:child_process';
import {mkdir,writeFile,mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'reports/browser-curve');await mkdir(out,{recursive:true});
const server=http.createServer(async(req,res)=>{try{const file=req.url.startsWith('/base')?'backup/mobile160.html':'mobile170.html';res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await readFile(path.join(root,file)))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const profile=await mkdtemp(path.join(tmpdir(),'fridge100-test-'));
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let id=0,buf='',sid;const pending=new Map(),errors=[];
child.stdio[4].on('data',c=>{buf+=c.toString();let i;while((i=buf.indexOf('\0'))>=0){const raw=buf.slice(0,i);buf=buf.slice(i+1);if(!raw)continue;const m=JSON.parse(raw);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(pending.has(m.id)){const {r,j,t}=pending.get(m.id);clearTimeout(t);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}}});
const send=(method,params={},session=sid)=>new Promise((r,j)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);j(Error('CDP timeout '+method))},45000);pending.set(n,{r,j,t});child.stdio[3].write(JSON.stringify({id:n,method,params,...(session?{sessionId:session}:{})})+'\0')});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function ev(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
async function ready(){for(let i=0;i<100;i++){if(await ev("document.readyState==='complete'&&typeof FridgeLogic!=='undefined'&&!!document.querySelector('.food-item')")){await ev('Promise.all(Object.values(images).map(i=>i.decode().catch(()=>{})))');return}await sleep(80)}throw Error('load timeout')}
async function shot(name){await sleep(100);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(path.join(out,name+'.png'),Buffer.from(r.data,'base64'))}
const results={browser:null,levels:[],interactions:[],viewports:[],errors};
async function navigate(route){await send('Page.navigate',{url:url+route});await ready();}
const center=sel=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error('missing '+${JSON.stringify(sel)});e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
const mouse=(type,p,down=false)=>send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:type==='mouseMoved'?'none':'left',buttons:down?1:0,clickCount:type==='mouseMoved'?0:1});
async function click(sel){const p=await center(sel);await mouse('mouseMoved',p);await mouse('mousePressed',p,true);await mouse('mouseReleased',p);await sleep(30)}
async function drag(a,b,touch=false){if(touch){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x,y:a.y-10,id:1}]});for(let i=1;i<=8;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8,id:1}]});await sleep(20)}await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await mouse('mouseMoved',a);await mouse('mousePressed',a,true);for(let i=1;i<=5;i++){await mouse('mouseMoved',{x:a.x+(b.x-a.x)*i/5,y:a.y+(b.y-a.y)*i/5},true);await sleep(20)}await mouse('mouseReleased',b)}await sleep(80)}
async function spot(p,touch=false){return ev(`(()=>{const p=${JSON.stringify(p)},spec=level.items.find(i=>i.id===p.id),piece=makePiece(spec,p.rotation||0),r=canvases[p.zone].getBoundingClientRect(),g=layout(p.zone);return {x:r.left+g.ox+(p.x+piece.w/2)*g.cell,y:r.top+g.oy+(p.y+piece.h/2)*g.cell+(${touch}?Math.min(50,30+piece.h*g.cell*.13):0)}})()`)}
try{
 results.browser=await send('Browser.getVersion');const target=await send('Target.createTarget',{url:'about:blank'});await send('Target.activateTarget',{targetId:target.targetId});sid=(await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId;
 console.log('Target attached');await send('Page.enable');console.log('Page enabled');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await navigate('/base.html');await shot('before-level001');
 // Fixture storage lives only on this random loopback port in a temporary profile.
 const primary={levels:{1:{stars:2,moves:12,hints:1}},rewards:['level-1']},trial={levels:{1:{stars:3,moves:8,hints:0},60:{stars:2,moves:30,hints:2}},rewards:['level-60']};
 await ev(`localStorage.setItem('fridgePuzzleProgress',${JSON.stringify(JSON.stringify(primary))});localStorage.setItem('fridgePuzzleTrial160',${JSON.stringify(JSON.stringify(trial))});true`);
 await navigate('/mobile170.html');assert.equal(await ev('progress.levels[1].stars'),3);assert.equal(await ev('progress.levels[60].stars'),2);assert.equal(await ev('isUnlocked(60)'),true);assert.equal(await ev('isUnlocked(61)'),false);assert.equal(await ev("localStorage.getItem('fridgePuzzleTrial160')"),JSON.stringify(trial));
 results.interactions.push({test:'原正式存档与60关试玩存档合并，最高星级保留、不清空旧键、60解锁61',result:'PASS'});
 // Start a separate fresh test save; no user browser profile is ever opened.
 await ev("localStorage.removeItem('fridgePuzzleProgress');localStorage.removeItem('fridgePuzzleTrial160');true");await navigate('/mobile170.html');
 await shot('after-level001');assert.equal(await ev('isUnlocked(0)&&!isUnlocked(1)'),true);
 // Real mouse drag, 90-degree rotation, undo, invalid overlap, and reset on old level.
 const milk={id:'milk',zone:'cold',x:0,y:0,rotation:0};await drag(await center('[data-id="milk"]'),await spot(milk));assert.equal(await ev("state.placed.some(p=>p.id==='milk')"),true);
 await click('#rotateBtn');assert.equal(await ev('state.placed[0].rotation'),90);await click('#undoBtn');assert.equal(await ev('state.placed[0].rotation'),0);
 const old=await ev('JSON.stringify(state.placed)');await drag(await center('[data-id="apple"]'),await spot({...milk,id:'apple'}));assert.equal(await ev('JSON.stringify(state.placed)'),old);
 await click('#restartBtn');assert.equal(await ev('state.placed.length'),0);
 results.interactions.push({test:'第一关真实鼠标拖动、旋转、撤销、重叠拒绝、重新开始',result:'PASS'});
 // Each level executes the production commit/undo/save/win code inside Chrome.
 // This is engine-level browser replay, distinguished from pointer tests above/below.
 for(let n=1;n<=100;n++){
  const r=await ev(`(()=>{
   openLevel(${n-1});if(level.id!==${n})throw Error('locked '+${n});
   const sol=FridgeSolutions[level.id].map(p=>({...makePiece(level.items.find(i=>i.id===p.id),p.rotation||0),...p}));
   if(level.shelfOptions){
     const final=snapshot(level);applyRow(final,level.solutionRow);
     for(const existing of [...state.placed])if(placementError(final,state.placed,existing,existing.zone,existing.x,existing.y)){
       const q=sol.find(p=>p.id===existing.id);if(!placementError(level,state.placed,q,q.zone,q.x,q.y))commitPlacement(q,q,null);
       else {let moved=false;for(let y=0;y<7&&!moved;y++)for(let x=0;x<7&&!moved;x++)if(!placementError(level,state.placed,existing,'cold',x,y)&&!placementError(final,state.placed,existing,'cold',x,y)){commitPlacement(existing,{zone:'cold',x,y},null);moved=true;}if(!moved)throw Error('shelf staging');}
     }
     if(shelfRow()!==level.solutionRow)document.querySelector('#adjustShelf').click();
     if(shelfRow()!==level.solutionRow)throw Error('shelf blocked '+level.id);
   }
   const existingIds=new Set(state.placed.map(p=>p.id));
   const order=[...sol.filter(p=>existingIds.has(p.id)),...sol.filter(p=>!existingIds.has(p.id)&&!p.containedIn),...sol.filter(p=>!existingIds.has(p.id)&&p.containedIn)];
   for(const q of order){const piece=makePiece(level.items.find(i=>i.id===q.id),q.rotation);state.selected=q.id;state.rotation=q.rotation;commitPlacement(piece,q,null);const actual=state.placed.find(p=>p.id===q.id);if(!actual||actual.x!==q.x||actual.y!==q.y||actual.containedIn!==q.containedIn)throw Error('commit '+level.id+'/'+q.id+' '+JSON.stringify(actual));}
   clearTimeout(winTimer);if(!validBoard(level,state.placed,true))throw Error('invalid completion '+level.id);
   return {id:level.id,title:level.title,items:state.placed.length,moves:state.moves,stars:score(state.hints,level.scoring,{moves:state.moves,placed:state.placed}),type:'production engine replay in Chrome'};
  })()`);
  if(n>=11||[1,10,20,30,40,50,60].includes(n))await shot('level-'+String(n).padStart(3,'0')+'-board');
  await ev('showWin();true');assert.equal(await ev(`!!progress.levels[${n}]`),true);
  if(n<100)assert.equal(await ev(`isUnlocked(${n})`),true);if(n<99)assert.equal(await ev(`isUnlocked(${n+1})`),false);
  assert.equal(r.stars,3,'three stars '+n);results.levels.push({...r,result:'PASS'});
  if(n===60||n===70||n===80||n===90||n===100)await shot('win-'+n);
  if(n%10===0)console.log('Browser replay passed '+n+'/100');
 }
 assert.equal(await ev("document.querySelector('#winModal h2').textContent"),'恭喜完成100关！');assert.equal(await ev("document.querySelector('#finalSummary').textContent"),'累计星星 300 / 300 · 完成章节 10 / 10');
 const allRecords=await ev('JSON.stringify(progress.levels)');await navigate('/mobile170.html');assert.equal(await ev('JSON.stringify(progress.levels)'),allRecords);assert.equal(await ev('level.id'),100);await sleep(400);
 results.interactions.push({test:'100关结算、300星及10章统计、刷新后全记录和会话恢复',result:'PASS'});
 await click('#winChapterBtn');await shot('chapters100');await click('#closeChapterBtn');
 // Real browser pointer checks on four new chapters, with undo and save refresh.
 for(const n of [61,71,81,91]){
  await ev(`openLevel(${n-1});true`);
  const p=await ev('FridgeSolutions[level.id].find(p=>!p.containedIn&&p.rotation===0)');
  await drag(await center(`[data-id="${p.id}"]`),await spot(p));assert.equal(await ev(`state.placed.some(p=>p.id===${JSON.stringify(p.id)})`),true,'new mouse drag '+n);
  await shot('mouse-'+n);const before=await ev('JSON.stringify(state.placed)');await navigate('/mobile170.html');assert.equal(await ev('JSON.stringify(state.placed)'),before);await click('#undoBtn');assert.equal(await ev('state.placed.length'),0);
  results.interactions.push({test:'第'+n+'关真实鼠标拖动、刷新恢复、撤销',result:'PASS'});
 }
 // Production commits exercise real cross-zone choices, rather than merely
 // checking an allowed-zone flag in the data.
 const alternateBoards=JSON.parse(await readFile(path.join(root,'reports/curve-alternatives.json'),'utf8'));
 for(const n of [44,68,73,87,91,99]){
  const alt=alternateBoards[n];
  await ev(`(()=>{openLevel(${n-1});const proof=${JSON.stringify(alt)};if(level.shelfOptions){applyRow(level,level.solutionRow);shelfControl();}const initial=new Set(state.placed.map(p=>p.id));const order=[...proof.filter(p=>initial.has(p.id)),...proof.filter(p=>!initial.has(p.id)&&!p.containedIn),...proof.filter(p=>!initial.has(p.id)&&p.containedIn)];for(const q of order){const piece=makePiece(level.items.find(i=>i.id===q.id),q.rotation);state.selected=q.id;state.rotation=q.rotation;commitPlacement(piece,q,null);}clearTimeout(winTimer);if(!validBoard(level,state.placed,true))throw Error('dual zone commit '+level.id);return true;})()`);
  assert.equal(await ev('state.placed.some(p=>p.zone!==level.items.find(i=>i.id===p.id).zone)'),true);
  await shot('dual-zone-'+n);
 }
 results.interactions.push({test:'6关双区交换方案通过真实放置函数完成',result:'PASS'});
 await ev(`(()=>{openLevel(15);const targets=FridgeSolutions[16].filter(p=>level.items.find(i=>i.id===p.id).food==='toast').slice(0,2);for(const q of targets)commitPlacement(makePiece(level.items.find(i=>i.id===q.id),q.rotation),q,null);if(FridgeMechanics.stackMembers(level,state.placed,targets[0].id).length!==2)throw Error('stack');undo();if(state.placed.length!==1)throw Error('stack undo');restart();if(state.placed.length)throw Error('stack reset');return true;})()`);
 await ev(`(()=>{openLevel(20);const proof=FridgeSolutions[21],bin=proof.find(p=>level.items.find(i=>i.id===p.id).container),child=proof.find(p=>p.containedIn===bin.id);for(const q of [bin,child])commitPlacement(makePiece(level.items.find(i=>i.id===q.id),q.rotation),q,null);openBasketPanel(bin.id);if(!document.querySelector('#v15BasketCount').textContent.startsWith('1/'))throw Error('basket UI');closeBasketPanel();undo();if(state.placed.some(p=>p.containedIn))throw Error('basket undo');restart();return true;})()`);
 results.interactions.push({test:'新16关叠放/撤销/重置、新21关装篮/数量反馈/撤销',result:'PASS'});
 // Invalid old in-progress placements reset that session only; earned records
 // survive. Fixture state is isolated from the user's actual browser storage.
 const savedRecords=await ev('JSON.stringify(progress.levels)');
 await ev("progress.session={levelId:28,placed:[{id:'removed-old-food',food:'apple',w:99,h:99,x:0,y:0,zone:'cold',rotation:0}],moves:6,hints:1,undo:[]};localStorage.setItem('fridgePuzzleProgress',JSON.stringify(progress));true");
 await navigate('/mobile170.html');assert.equal(await ev('level.id'),28);assert.equal(await ev('JSON.stringify(progress.levels)'),savedRecords);assert.equal(await ev('JSON.stringify(state.placed)===JSON.stringify(initialBoard(level))'),true);
 results.interactions.push({test:'旧布局失效时仅重置当前摆放，原100关星级和通关记录完整保留',result:'PASS'});
 // Emulated mobile touch and viewport checks; these are NOT physical devices.
 const sizes=[[320,568],[360,800],[375,812],[390,844],[393,852],[412,915],[430,932],[768,1024],[820,1180],[1280,720],[1920,1080],[844,390]];
 for(const [width,height]of sizes){
  const mobile=width<1000;await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
  await ev('openLevel(60);window.scrollTo(0,0);true');await sleep(200);
  const measure=await ev(`(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};return {w:innerWidth,h:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,fridge:rect('.fridge-card'),cold:rect('#fridgeCanvas'),nav:rect('.mobile-actions')}})()`);
  assert.ok(measure.scrollW<=width+1,'horizontal overflow '+width);assert.ok(measure.cold.width>50&&measure.cold.height>50);
  await shot('viewport-'+width+'x'+height);
  if(mobile&&width<height){
   const p=await ev('FridgeSolutions[61].find(p=>p.id===level.items[0].id)');assert.equal(p.rotation,0);
   const a=await center(`[data-id="${p.id}"]`),b=await spot(p,true);await drag(a,b,true);
   assert.equal(await ev(`state.placed.some(p=>p.id===${JSON.stringify(p.id)})`),true,'touch drag '+width);
   await shot('touch-'+width+'x'+height);
  }
  results.viewports.push({width,height,environment:'Chromium emulation',result:'PASS',measure});
 }
 assert.equal(errors.length,0,'no browser exceptions');results.result='PASS';
}catch(e){results.result='FAIL';results.failure=e.stack;console.error(e.stack);try{await shot('failure')}catch{}process.exitCode=1;}
finally{await writeFile(path.join(out,'results.json'),JSON.stringify(results,null,2));try{await send('Browser.close')}catch{}child.kill();server.close();}




