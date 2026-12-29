// Reproducible spatial redesign of levels 11–100. The published 1.7 artifact is
// the input baseline; the patch is data-only except scoped hint/save compatibility.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),clone=x=>JSON.parse(JSON.stringify(x));
const raw=fs.readFileSync(path.join(root,'backup/mobile160.html'),'utf8'),c={};
vm.runInNewContext(raw.slice(raw.indexOf('<script>')+8,raw.indexOf('const LEVELS=globalThis.FridgeLevels')),c);
c.FridgeLevels.push(...JSON.parse(fs.readFileSync(path.join(root,'data/new-levels.json'))));
Object.assign(c.FridgeSolutions,JSON.parse(fs.readFileSync(path.join(root,'data/new-solutions.json'))));
const catalog=[...c.FridgeFoods,...require('./foods.cjs')],logic=c.FridgeLogic;
const packSource=fs.readFileSync(path.join(root,'tools/build-levels.cjs'),'utf8');
// The original search is augmented with fixed blocked cells, permitted rotations
// and a deterministic choice order. It packs groups, not individual stacked art.
const bit=(p,cols)=>{let m=0n;for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)m|=1n<<BigInt(y*cols+x);return m;};
function pack(groups,area,seed=1,accept=null){
 if(groups.reduce((n,g)=>n+g.spec.w*g.spec.h,0)>area.cols*area.rows-(area.blocked||[]).reduce((n,b)=>n+b.w*b.h,0))return null;
 let nodes=0;const options=groups.map((g,i)=>{let a=[];for(const rotation of g.spec.rotations|| (g.spec.w===g.spec.h?[0]:[0,90])){const p=logic.makePiece(g.spec,rotation);for(let y=0;y+p.h<=area.rows;y++)for(let x=0;x+p.w<=area.cols;x++)if(!area.shelves.some(r=>y<r&&y+p.h>r)){const q={...p,x,y};a.push({q,m:bit(q,area.cols),order:((x*17+y*31+i*7+seed*13)%29)});}}return a.sort((a,b)=>a.order-b.order);});
 const blocked=(area.blocked||[]).reduce((m,p)=>m|bit(p,area.cols),0n),memo=new Set(),result=[];
 function rec(todo,used){if(!todo.length)return !accept||accept(result);if(++nodes>18000)return false;const key=todo.join(',')+':'+used;if(!accept&&memo.has(key))return false;let selected,choices;
  for(const i of todo){const a=options[i].filter(o=>!(o.m&used));if(!a.length)return false;if(!choices||a.length<choices.length){selected=i;choices=a;}}
  for(const a of choices){result[selected]=a.q;if((!accept||accept(result,true))&&rec(todo.filter(i=>i!==selected),used|a.m))return true;result[selected]=undefined;}memo.add(key);return false;
 }
 return rec(groups.map((_,i)=>i),blocked)?{placed:result,nodes}:null;
}
function firstFit(groups,area){
 let used=area.blocked.reduce((m,p)=>m|bit(p,area.cols),0n);
 for(const {spec}of groups){let spot;outer:for(const rotation of spec.rotations||[0,90]){const p=logic.makePiece(spec,rotation);for(let y=0;y+p.h<=area.rows;y++)for(let x=0;x+p.w<=area.cols;x++)if(!area.shelves.some(r=>y<r&&y+p.h>r)){const m=bit({...p,x,y},area.cols);if(!(used&m)){spot=m;break outer;}}}if(!spot)return false;used|=spot;}return true;
}
function estimate(groups,area,id){let successes=0;for(let n=0;n<16;n++){let seed=937+id*71+n*101;const order=[...groups];for(let k=order.length-1;k>0;k--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(k+1);[order[k],order[j]]=[order[j],order[k]];}if(firstFit(order,area))successes++;}return {successes,list:firstFit(groups,area)};}
function makeGroups(l,old){
 const containers=l.items.filter(i=>i.container),stored=new Map(),assigned=new Set();
 for(const bin of containers){const cfg=l.mechanics.basket;const candidates=l.items.filter(i=>cfg.allowedFoods.includes(i.food)&&!assigned.has(i.id)).sort((a,b)=>b.w*b.h-a.w*a.h);const count=Math.min(cfg.capacity,candidates.length);const children=candidates.slice(0,count);stored.set(bin.id,children);children.forEach(i=>assigned.add(i.id));}
 const groups=[];
 for(const i of l.items.filter(i=>!assigned.has(i.id))){const cfg=c.FridgeMechanics.stackConfig(l,i.food),existing=cfg&&groups.find(g=>g.spec.food===i.food&&g.members.length<cfg.max);if(existing)existing.members.push(i);else groups.push({spec:i,members:[i]});}
 return {groups,stored};
}
function materialize(gs,placements,stored){let result=[];for(let n=0;n<gs.length;n++){const p=placements[n];if(!p)continue;for(const item of gs[n].members)result.push({...logic.makePiece(item,p.rotation),x:p.x,y:p.y});}for(const [id,items]of stored){const bin=result.find(p=>p.id===id);if(!bin)continue;for(const i of items)result.push({...logic.makePiece(i),x:bin.x,y:bin.y,containedIn:id});}return result;}
const curve=[.80,.82,.84,.86,.88,.88,.89,.90,.915,.93,.90,.91,.92,.925,.935,.93,.94,.945,.95,.96];
function target(id){if(id<=30)return curve[id-11];const chapter=Math.floor((id-1)/10),step=(id-1)%10;return Math.min(1,.93+(chapter-3)*.008+step*.0038);}
const patches=[],solutions={},alts={},audits=[];
for(const source of c.FridgeLevels.slice(10)){
 const l=clone(source),old=c.FridgeSolutions[l.id],id=l.id,phase=Math.floor((id-1)/10),boss=id%10===0;
 const before={items:l.items.length,conditions:clone(l.scoring.conditions||[]),restrictions:l.items.filter(i=>i.rotations?.length===1).length};
 l.initial=[];delete l.shelfOptions;delete l.solutionRow;
 // Reserve hard orientation rules for an occasional egg carton or real bottle.
 for(const i of l.items){delete i.rotations;if(id>=16&&id%3===0&&i.food==='eggCarton')i.rotations=[0];if(id>=31&&id<=40&&['spark','sport','popBottle'].includes(i.food))i.rotations=[0];}
 if(id<=15){delete l.mechanics;const max=12+(id>=14?1:0);const priority=l.items.filter(i=>i.zone==='cold').sort((a,b)=>(b.w!==b.h?4:0)+b.w*b.h-((a.w!==a.h?4:0)+a.w*a.h));const keep=new Set(priority.slice(0,max).map(i=>i.id));l.items=l.items.filter(i=>i.zone!=='cold'||keep.has(i.id));if(id===13)l.title='长条早餐';}
 if(id>=16&&id<=20){l.mechanics={stack:{foods:['toast'],max:id<=17?2:3}};const toast=l.items.filter(i=>i.food==='toast');while(toast.length<(id<=17?2:3)){const n=toast.length+1,f=catalog.find(f=>f.id==='toast'),p={id:'toast-'+n,food:'toast',w:f.w,h:f.h,zone:'cold'};l.items.push(p);toast.push(p);}if(id<=17){const extra=toast.slice(2).map(i=>i.id);l.items=l.items.filter(i=>!extra.includes(i.id));}}
 if(id>=21&&id<=25&&!l.mechanics?.basket){
  l.mechanics={basket:{capacity:4,innerW:2,innerH:1,allowedFoods:['kiwi','cherries']}};
  l.items.push({id:'basket',food:'basket',w:3,h:2,zone:'cold',container:true});
  for(const food of ['kiwi','cherries'])if(!l.items.some(i=>i.food===food)){const f=catalog.find(f=>f.id===food);l.items.push({id:food,food,w:f.w,h:f.h,zone:'cold'});}
  if(id===21){const remove=l.items.filter(i=>i.zone==='cold'&&!i.container&&!['kiwi','cherries'].includes(i.food)).sort((a,b)=>a.w*a.h-b.w*b.h).slice(0,2);l.items=l.items.filter(i=>!remove.includes(i));}
 }
 if(id>=26&&id<=30){l.mechanics.stack={foods:['toast'],max:id<29?2:3};let ts=l.items.filter(i=>i.food==='toast');if(!ts.length){const replace=l.items.find(i=>i.zone==='cold'&&i.w===2&&i.h===1&&!['cherries'].includes(i.food));if(replace){replace.food='toast';replace.id='toast';ts=[replace];}else{const p={id:'toast',food:'toast',w:2,h:1,zone:'cold'};l.items.push(p);ts=[p];}}while(ts.length<(id<29?2:3)){const p={id:'toast-'+(ts.length+1),food:'toast',w:2,h:1,zone:'cold'};l.items.push(p);ts.push(p);}}
 // Discard only repetitive filler added by the previous packing generator.
 // Core thematic foods and every food illustration remain in use.
 if(id>=61){const maxSmall=id<81?3:2;for(const food of ['butter','yeastSachet']){const excess=l.items.filter(i=>i.food===food).slice(maxSmall);l.items=l.items.filter(i=>!excess.includes(i));}}
 // Containers are a chapter lesson and occasional combination, not the default
 // answer to every puzzle. Fruit and vegetable chapters alternate open layouts.
 const containerLevels=new Set([21,25,30,51,56,60,62,70,77,82,96,100]);
 if(l.mechanics?.basket&&!containerLevels.has(id)){
  l.items=l.items.filter(i=>!i.container);delete l.mechanics.basket;
  if(!Object.keys(l.mechanics).length)delete l.mechanics;
 }
 if(id===22)l.title='草莓拼图';
 if(id===59)l.title='蔬菜错位挑战';
 // The freezer develops its own shape vocabulary, rather than repeating three
 // default fillers for ninety levels. Preserve later thematic frozen products.
 if(id<=60){
  const menus=[['fish','dumpling','ice'],['shrimp','ice'],['buns','fish','iceSandwich'],['pops','dumpling','iceCubeTray'],['fries','fish','frozenPeas'],['frozenPeas','shrimp','mackerelPack'],['tub','iceSandwich','dumpling'],['wontonBag','shrimp','fish'],['pizza','frozenBerries','pops'],['pizza','fries','mackerelPack']];
  let menu=menus[(id-11)%10];
  if(id>20)menu=[...menus[(id-11+Math.floor(id/10))%10]];
  if(id>=31)menu.push(['frozenPeas','frozenBerries','iceSandwich','wontonBag','mackerelPack','iceCubeTray'][Math.floor(id/3)%6]);
  if(id>=41&&id%2===0)menu.push(['shrimp','pops','buns'][id%3]);
  l.items=l.items.filter(i=>i.zone!=='freezer');const counts={};
  for(const food of menu){const f=catalog.find(f=>f.id===food);counts[food]=(counts[food]||0)+1;l.items.push({id:food+(counts[food]>1?'-'+counts[food]:''),food,w:f.w,h:f.h,zone:'freezer'});}
 }else{
  const removable=l.items.filter(i=>i.zone==='freezer'&&['butter','ice','dumpling'].includes(i.food));
  if(removable.length){l.items=l.items.filter(i=>!removable.includes(i));const food=['frozenPeas','frozenBerries','iceSandwich','wontonBag','mackerelPack','iceCubeTray'][id%6],f=catalog.find(f=>f.id===food);l.items.push({id:food,food,w:f.w,h:f.h,zone:'freezer'});}
 }
 // Real chapter goals; checked by the running game, not just bonus text.
 const rules=[];
 const cold=l.items.filter(i=>i.zone==='cold'&&!i.container&&!l.mechanics?.basket?.allowedFoods.includes(i.food));
 const byFood=(names)=>names.map(food=>cold.find(i=>i.food===food)).filter(Boolean);
 const pairIds=new Set([14,19,24,36,43,54,64,72,79,85,92,100]);
 const separateIds=new Set([18,29,39,46,59,66,74,83,89,97,100]);
 const accessIds=new Set([27,34,48,53,54,57,58,59,60,63,69,75,81,88,93,98,100]);
 const flexibleIds=new Set([33,38,44,49,58,65,68,73,78,84,87,91,94,96,99,100]);
 if(pairIds.has(id)){
  const candidates=byFood(['milk','oats','creamCheese','chocolateBar','cream','butter','mango','kiwi','soy','tea','cheeseBoard','saladBowl','deliPlatter','cheeseSlices']);
  const a=candidates[0]||cold[0],b=candidates.find(i=>i.food!==a.food)||cold.find(i=>i.food!==a.food);
  if(a&&b)rules.push({type:'pair',ids:[a.id,b.id]});
 }
 if(separateIds.has(id)){
  const a=cold.find(i=>i.w*i.h<=4),b=cold.find(i=>i.id!==a?.id&&i.food!==a?.food&&i.w*i.h<=4);
  if(a&&b)rules.push({type:'separate',ids:[a.id,b.id]});
 }
 if(accessIds.has(id)){
  const candidates=cold.filter(i=>i.w*i.h<=4&&!l.mechanics?.stack?.foods.includes(i.food)).sort((a,b)=>a.h-b.h||a.w-b.w);const a=candidates[0];if(a)rules.push({type:'access',id:a.id});
 }
 if(flexibleIds.has(id)){
  const flexible=l.items.filter(i=>i.zone==='freezer'&&['frozenPeas','frozenBerries','iceSandwich','wontonBag','mackerelPack','iceCubeTray','steakPack','puffBox'].includes(i.food)).slice(0,id>=71?2:1);
  for(const item of flexible)item.allowedZones=['cold','freezer'];
 }
 l.goal.rules=rules;
 function ruleCheck(rule,board,area){
  const a=board.find(p=>p.id===(rule.id||rule.ids?.[0])),b=board.find(p=>p.id===rule.ids?.[1]);
  if(rule.type==='pair')return !!a&&!!b&&logic.meetsCondition({type:'adjacent',id:a.id,other:b.id},board);
  if(rule.type==='separate')return !!a&&!!b&&(a.zone!==b.zone||a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y);
  if(rule.type==='access')return !!a&&!board.some(p=>p.id!==a.id&&!p.containedIn&&p.zone===a.zone&&p.x>=a.x+a.w&&p.y<a.y+a.h&&p.y+p.h>a.y)&&!(area.blocked||[]).some(p=>p.x>=a.x+a.w&&p.y<a.y+a.h&&p.y+p.h>a.y);
  return true;
 }
 const {groups,stored}=makeGroups(l,old);let witness=[],searchNodes=0;
 const desired=target(id);
 for(const zone of ['cold','freezer']){
  const gs=groups.filter(g=>g.spec.zone===zone),footprint=gs.reduce((n,g)=>n+g.spec.w*g.spec.h,0),density=zone==='cold'?desired:Math.min(.99,.80+(id-11)*.0025);
  const variants=[];
  const widths=zone==='cold'?[5,6,7]:id<91?[4,5,6,7]:[4,5,6,7,8];
  for(const cols of widths)for(let rows=zone==='cold'?5:2;rows<=(zone==='cold'?8:5);rows++){
   const bands=zone==='cold'?[[2,4],[2],[3],[2,5],[3,5],[1,4],[1,5]]:[[],[1],[2]];
   for(const shelves of bands.filter(a=>a.every(v=>v<rows))){
    const cells=cols*rows;if(cells<footprint||cells>footprint/density+(zone==='freezer'?14:7))continue;
    const targetBlocked=Math.max(0,Math.min(4,Math.round(cells-footprint/density)));
    const actual=footprint/(cells-targetBlocked);
    if(zone==='cold'&&id<=30&&Math.abs(actual-density)>.035)continue;
    variants.push({cols,rows,shelves,blocked:[],targetBlocked,cost:Math.abs(actual-density)*100+Math.abs(rows-(zone==='cold'?7:4))*.05+(id<16?shelves.length*.02:0)});
   }
  }
  variants.sort((a,b)=>a.cost-b.cost);
  let chosen=null,bestCost=Infinity,tried=0;
  const randomTarget=id<=15?.7-(id-11)*.11:id<=20?.25-(id-16)*.035:id<=30?.10-(id-21)*.006:Math.max(.012,.07-(id-31)*.0008);
  for(const area of variants){
   if(tried++>=30&&chosen)break;
   area.blocked=Array.from({length:area.targetBlocked},(_,n)=>({x:rules.some(r=>r.type==='access')&&zone==='cold'?0:area.cols-1,y:area.rows-1-n,w:1,h:1}));
   const activeRules=zone==='cold'?rules:[];
   const accept=activeRules.length?(positions,partial=false)=>{const board=materialize(gs,positions,new Map());return activeRules.every(r=>partial&&!(r.ids||[r.id]).every(id=>board.some(p=>p.id===id))||ruleCheck(r,board,area));}:null;
   const p=pack(gs,area,id,accept);if(!p)continue;
   const proxy=estimate(gs,area,id),cost=area.cost*.24+Math.abs(proxy.successes/16-randomTarget)*8+(proxy.list&&id>=12?1.2:0);
   if(cost<bestCost){chosen={area,p};bestCost=cost;}
  }
  if(!chosen)throw Error('Cannot redesign '+id+' '+zone+' footprint '+footprint);
  const {area,p}=chosen;searchNodes+=p.nodes;
  const used=p.placed.reduce((m,q)=>m|bit(q,area.cols),0n);
  // Obstacles are confined to natural side edges. Never draw a maze around art.
  const free=[];for(let y=area.rows-1;y>=0;y--)for(const x of [area.cols-1,0])if(!(used&bit({x,y,w:1,h:1},area.cols)))free.push({x,y,w:1,h:1});
  delete area.targetBlocked;delete area.cost;
  l.zones[zone]=area;witness.push(...materialize(gs,p.placed,new Map()));
 }
 for(const [binId,items]of stored){const bin=witness.find(p=>p.id===binId);for(const i of items)witness.push({...logic.makePiece(i),x:bin.x,y:bin.y,containedIn:binId});}
 // Adjustable shelves retain their established two-position control from ch4.
 if(id>=31&&source.shelfOptions){
  const solutionShelves=clone(l.zones.cold.shelves);let wrong=[[2,4],[1,4],[2,5],[3,5],[3]].find(a=>a.every(v=>v<l.zones.cold.rows)&&JSON.stringify(a)!==JSON.stringify(solutionShelves)&&!logic.validBoard({...l,zones:{...l.zones,cold:{...l.zones.cold,shelves:a}}},witness,true));
  if(wrong&&wrong[0]!==solutionShelves[0]){l.shelfOptions=[wrong,solutionShelves];l.solutionRow=solutionShelves[0];l.zones.cold.shelves=wrong;}
 }
 const solved=clone(l);if(l.shelfOptions)solved.zones.cold.shelves=l.shelfOptions[1];
 assert.ok(logic.validBoard(solved,witness,true),'solution '+id);
 assert.ok(rules.every(r=>ruleCheck(r,witness,solved.zones.cold)),'goal solution '+id);
 // Mirror all footprints and obstacles: a second independently checked solution
 // is searched against the actual board, not accepted on symmetry assumptions.
 let alternative=witness.map(p=>({...p,x:l.zones[p.zone].cols-p.x-p.w}));
 for(const child of alternative.filter(p=>p.containedIn)){const bin=alternative.find(p=>p.id===child.containedIn);child.x=bin.x;child.y=bin.y;}
 if(!logic.validBoard(solved,alternative,true)||!rules.every(r=>ruleCheck(r,alternative,solved.zones.cold))){
  alternative=null;
  for(const q of witness.filter(p=>!p.containedIn&&!p.container)){
   if(c.FridgeMechanics.stackMembers(solved,witness,q.id).length>1)continue;
   const spec=l.items.find(i=>i.id===q.id);
   for(const rotation of spec.rotations||[0,90,180,270]){const item=logic.makePiece(spec,rotation);for(let y=0;y<l.zones[q.zone].rows;y++)for(let x=0;x<l.zones[q.zone].cols;x++){
    if(x===q.x&&y===q.y)continue;const next=witness.map(p=>p.id===q.id?{...item,x,y}:p);
    if(logic.validBoard(solved,next,true)&&rules.every(r=>ruleCheck(r,next,solved.zones.cold))){alternative=next;break;}
   }if(alternative)break;}if(alternative)break;
  }
 }
 if(!alternative){
  let second=[];
  for(const zone of ['cold','freezer']){const gs=groups.filter(g=>g.spec.zone===zone),accept=zone==='cold'&&rules.length?(positions,partial=false)=>{const board=materialize(gs,positions,new Map());return rules.every(r=>partial&&!(r.ids||[r.id]).every(id=>board.some(p=>p.id===id))||ruleCheck(r,board,solved.zones[zone]));}:null,packed=pack(gs,solved.zones[zone],id+101,accept);if(packed)second.push(...materialize(gs,packed.placed,new Map()));}
  for(const [binId,items]of stored){const bin=second.find(p=>p.id===binId);if(bin)for(const i of items)second.push({...logic.makePiece(i),x:bin.x,y:bin.y,containedIn:binId});}
  if(logic.validBoard(solved,second,true)&&rules.every(r=>ruleCheck(r,second,solved.zones.cold))&&second.some(p=>witness.some(q=>q.id===p.id&&(q.x!==p.x||q.y!==p.y))))alternative=second;
 }
 if(!alternative)throw Error('Need multiple legal layouts '+id);
 if(flexibleIds.has(id)){
  for(const item of l.items)delete item.allowedZones;
  const safe=new Set(['milk','yogurt','cheese','cream','butter','box','toast','sandwich','bagel','cheeseSlices','creamCheese','chocolateBar','cookieBox','donutBox','cakeBox','partyCake','tofuBag','wholeHam','deliPlatter']);
  const involved=new Set(rules.flatMap(r=>r.ids||[r.id]));let pair;
  for(const a of witness.filter(p=>p.zone==='cold'&&!p.containedIn&&safe.has(p.food)&&!involved.has(p.id)&&c.FridgeMechanics.stackMembers(l,witness,p.id).length<2)){
   const b=witness.find(p=>p.zone==='freezer'&&!p.containedIn&&!involved.has(p.id)&&c.FridgeMechanics.stackMembers(l,witness,p.id).length<2&&((p.w===a.w&&p.h===a.h)||(p.h===a.w&&p.w===a.h)));
   if(b){pair=[a,b];break;}
  }
  if(pair){
   const [a,b]=pair;for(const p of pair)l.items.find(i=>i.id===p.id).allowedZones=['cold','freezer'];
   const rotatedAt=(p,spot)=>{const spec=l.items.find(i=>i.id===p.id),rotation=[0,90,180,270].find(r=>{const q=logic.makePiece(spec,r);return q.w===spot.w&&q.h===spot.h});return {...logic.makePiece(spec,rotation),zone:spot.zone,x:spot.x,y:spot.y};};
   const dual=witness.map(p=>p.id===a.id?rotatedAt(a,b):p.id===b.id?rotatedAt(b,a):p);
   const test=clone(solved);for(const p of pair)test.items.find(i=>i.id===p.id).zone=p.zone==='cold'?'freezer':'cold';
   if(logic.validBoard(test,dual,true)&&rules.every(r=>ruleCheck(r,dual,test.zones.cold))){alternative=dual;l.design={...(l.design||{}),dualZoneChoice:true};}
   else throw Error('Dual zone alternative '+id);
  }
 }
 // Later chapters include small, legal initial placements that obstruct a large
 // reference footprint. A replay must actively move them, not just fill a list.
 if(id>=26&&[8,9,0].includes(id%10)){
  const small=l.items.find(i=>i.zone==='cold'&&i.w*i.h<=2&&!c.FridgeMechanics.stackConfig(l,i.food)&&!witness.find(p=>p.id===i.id)?.containedIn);
  if(small){const large=witness.filter(p=>p.zone==='cold'&&!p.containedIn&&p.w*p.h>=6);let found;
   for(const big of large){const p={...logic.makePiece(small),x:big.x,y:big.y};if(!logic.placementError(l,[],p,'cold',p.x,p.y)&&!witness.some(q=>q.id===small.id&&q.x===p.x&&q.y===p.y)){found=p;break;}}
   if(found)l.initial=[{id:found.id,zone:'cold',rotation:0,x:found.x,y:found.y}];
  }
 }
 const maxMoves=l.items.length+(l.shelfOptions?1:0)+(l.initial.length?2:0)+Math.max(1,6-Math.floor((id-11)/18));
 const storedCount=witness.filter(p=>p.containedIn).length;
 const stackedCount=witness.filter(p=>!p.containedIn&&c.FridgeMechanics.stackMembers(l,witness,p.id).length>1).length;
 const conditions=[];
 if(id%4===0&&storedCount)conditions.push({type:'stored',count:Math.max(1,storedCount-(id<26?1:0))});
 else if(id%4===1&&witness.some(p=>!p.containedIn&&p.w!==p.h&&p.rotation%180===90))conditions.push({type:'turned',count:1});
 else if(id%4===2){let pair;for(const a of witness.filter(p=>!p.containedIn))for(const b of witness.filter(p=>!p.containedIn&&p.id!==a.id))if(logic.meetsCondition({type:'adjacent',id:a.id,other:b.id},witness)&&a.food!==b.food){pair={type:'adjacent',id:a.id,other:b.id};break;}if(pair)conditions.push(pair);}
 l.scoring={threeMaxHints:0,twoMaxHints:2,threeMaxMoves:maxMoves,twoMaxMoves:maxMoves+5,conditions};
 l.difficulty=+(2+(id-11)*3/89).toFixed(2);
 const actions=[];if(l.mechanics?.stack)actions.push('同类包装最多叠'+l.mechanics.stack.max+'件');if(l.mechanics?.basket)actions.push('每'+(l.items.some(i=>i.food==='crate')?'筐':'篮')+'容量'+l.mechanics.basket.capacity+'件');if(l.shelfOptions)actions.push('先调隔板为高包装留层');if(l.initial.length)actions.push('先移动挡住大件的已放小包装');
 const name=id=>catalog.find(f=>f.id===l.items.find(i=>i.id===id)?.food)?.name||id;
 for(const rule of rules){if(rule.type==='pair')actions.push(rule.ids.map(name).join('与')+'要相邻');if(rule.type==='separate')actions.push(rule.ids.map(name).join('与')+'之间至少隔一格');if(rule.type==='access')actions.push(name(rule.id)+'右侧留出取用通道');}
 if(l.items.some(i=>i.allowedZones))actions.push(l.items.filter(i=>i.allowedZones).map(i=>name(i.id)).join('、')+'可自选冷藏或冷冻');
 const stage=id<=15?'先为大包装和长条留完整空间，再用小件填空':id<=20?'规划叠放地点，再安排长条与方盒':id<=25?(l.mechanics?.basket?'先规划果篮和大果，再选择哪些小果入篮':'大果需要连续空间，长水果转向后再填入小果'):id<=30?(l.mechanics?.basket?'叠放、果篮与大小水果共同规划':'利用叠放节省空间，为大果和转向水果保留整块位置'):id<=40?'高瓶与矮罐分层，避免零散占位切断长边':id<=50?'冷藏与冷冻同步规划，大件优先保留连续空间':id<=60?'长蔬菜与大南瓜交错，保留整段长边':id<=70?'大包装采购需要先留整块空间，再安排叠放与小件':id<=80?'烘焙大盒与原料分层，选好叠放位再补细缝':id<=90?'派对宽拼盘交错摆放，预留大件的完整长边':'终章综合规划：大件连续空间、分区和组合机制缺一不可';
 const brief=require('./challenge-briefs.cjs')[l.chapter]?.[(id-1)%10]||stage;
 l.description=(boss?'章节挑战。':'')+brief+'。'+actions.join('；')+(actions.length?'。':'');
 const density=zone=>{const a=l.zones[zone],gs=groups.filter(g=>g.spec.zone===zone);return gs.reduce((n,g)=>n+g.spec.w*g.spec.h,0)/(a.cols*a.rows-a.blocked.length);};
 l.design={...(l.design||{}),revision:'curve-1',targetDensity:desired,coldDensity:density('cold'),freezerDensity:density('freezer'),planningStage:id<=15?'长条与空间预留':id<=20?'叠放教学与组合':id<=25?'容器容量规划':id<=30?'叠放容器综合':'章节组合进阶',initialNeedsRelocation:!!l.initial.length};
 assert.ok(logic.validBoard(l,logic.initialBoard(l)),'initial '+id);
 patches.push(l);solutions[id]=witness.map(({id,zone,x,y,rotation,containedIn})=>({id,zone,x,y,rotation,...(containedIn?{containedIn}:{})}));alts[id]=alternative;
 audits.push({id,title:l.title,before,after:{items:l.items.length,coldDensity:l.design.coldDensity,freezerDensity:l.design.freezerDensity,restrictions:l.items.filter(i=>i.rotations?.length===1).length,stackedCount,storedCount,initial:l.initial.length,scoring:conditions},searchNodes,solutions:2,description:l.description});
 console.log(id,l.title,l.items.length,Math.round(density('cold')*100)+'%',l.initial.length?'move-first':'',l.shelfOptions?'shelf':'');
}
for(const [dir,data]of [['curve-levels',patches],['curve-solutions',patches.map(l=>({id:l.id,placements:solutions[l.id]}))]]){fs.mkdirSync(path.join(root,'data',dir),{recursive:true});for(const d of data)fs.writeFileSync(path.join(root,'data',dir,String(d.id).padStart(3,'0')+'.json'),JSON.stringify(dir==='curve-levels'?d:d.placements,null,2));}
fs.writeFileSync(path.join(root,'data/curve-levels.json'),JSON.stringify(patches,null,2));fs.writeFileSync(path.join(root,'data/curve-solutions.json'),JSON.stringify(solutions,null,2));fs.writeFileSync(path.join(root,'reports/curve-alternatives.json'),JSON.stringify(alts));fs.writeFileSync(path.join(root,'reports/curve-audit.json'),JSON.stringify(audits,null,2));
