const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..');
const base=fs.readFileSync(path.join(root,'backup/mobile160.html'),'utf8'),ctx={};
vm.runInNewContext(base.slice(base.indexOf('<script>')+8,base.indexOf('const LEVELS=globalThis.FridgeLevels')),ctx);
const foods=[...ctx.FridgeFoods,...require('./foods.cjs')],designs=require('./designs.cjs');
const names=[['采购车满了','家庭囤货日','大包装危机','冷藏补给','奶酪堆成山','肉类收纳挑战','冰箱大扫荡','满载而归','家庭采购清单','超级采购王'],['烘焙开始','曲奇小屋','巧克力时间','奶油危机','蛋糕盒去哪了','面粉大作战','泡芙派对','烘焙大采购','甜品收纳挑战','烘焙大师'],['派对准备中','寿司派对','披萨之夜','饮料大集合','芝士盛宴','沙拉时间','甜甜圈派对','节日大采购','冰箱快爆了','派对收纳王'],['最后的挑战','冰箱空间大师','冷藏室危机','冷冻室挑战','隔板大考验','全能收纳','超级大采购','极限空间','最后一格','冰箱收纳大师']];
const chapters=['家庭大采购','烘焙实验室','节日派对','终极收纳大师'];
const make=ctx.FridgeLogic.makePiece;
function mask(p,cols){let b=0n;for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)b|=1n<<BigInt(y*cols+x);return b;}
function pack(groups,area){
 if(groups.reduce((n,g)=>n+g.spec.w*g.spec.h,0)>area.cols*area.rows)return {ok:false,nodes:0}; let nodes=0;const opts=groups.map(g=>{const a=[];for(const rotation of g.spec.w===g.spec.h?[0]:[0,90]){const p=make(g.spec,rotation);for(let y=0;y+p.h<=area.rows;y++)for(let x=0;x+p.w<=area.cols;x++)if(!area.shelves.some(r=>y<r&&y+p.h>r)){const q={...p,x,y};a.push({q,m:mask(q,area.cols)});}}return a;});
 const memo=new Set(),result=[];
 function rec(todo,used){if(!todo.length)return true;if(++nodes>250000)return false;const key=todo.join(',')+':'+used;if(memo.has(key))return false;
  let next=todo[0],choices=null;for(const i of todo){const available=opts[i].filter(o=>!(o.m&used));if(!available.length)return false;if(!choices||available.length<choices.length){next=i;choices=available;}}
  const rest=todo.filter(i=>i!==next);for(const o of choices){result[next]=o.q;if(rec(rest,used|o.m))return true;}memo.add(key);return false;
 }
 const ok=rec(groups.map((_,i)=>i),0n);return {ok,result,nodes};
}
const generated=[],solutions={},metrics=[];
designLoop: for(const d of designs){
 const chapter=Math.floor((d.id-1)/10)+1,idx=(d.id-1)%10,counts={};
 const l={id:d.id,chapter,chapterTitle:chapters[chapter-7],title:names[chapter-7][idx],description:d.brief,difficulty:idx===3||idx===6?3:idx===9?5:idx<3?3:4,items:[],zones:{cold:{cols:7,rows:7,shelves:d.bands,blocked:[]},freezer:{cols:d.id>=91?8:6,rows:4,shelves:[],blocked:[]}},initial:[],goal:{type:'allPlaced'},scoring:{threeMaxHints:0,twoMaxHints:2,conditions:[]},mechanics:{},design:{theme:chapters[chapter-7],challenge:d.brief,targetDensity:d.density,relief:idx===3||idx===6}};
 function add(food,zone){const f=foods.find(f=>f.id===food);if(!f)throw Error('unknown '+food);counts[food]=(counts[food]||0)+1;const p={id:food+(counts[food]>1?'-'+counts[food]:''),food,w:f.w,h:f.h,zone,...(['basket','crate'].includes(food)?{container:true}:{})};l.items.push(p);return p;}
 function list(text,zone){for(const token of text.split(' ').filter(Boolean)){const [food,n='1']=token.split('*');for(let j=0;j<+n;j++)add(food,zone);}}
 list(d.c,'cold');list(d.f,'freezer');
 if(d.s?.length)l.mechanics.stack={foods:d.s,max:d.max||2};
 if(d.b)l.mechanics.basket=d.b==='veg'?{capacity:3,innerW:2,innerH:1,allowedFoods:['pepper','mushrooms']}:{capacity:4,innerW:2,innerH:1,allowedFoods:['kiwi','cherries']};
 const bins=l.items.filter(i=>i.container),children=new Map(),stored=new Set();
 for(const bin of bins){const eligible=l.items.filter(i=>l.mechanics.basket.allowedFoods.includes(i.food)&&!stored.has(i.id)).sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,l.mechanics.basket.capacity);children.set(bin.id,eligible);eligible.forEach(i=>stored.add(i.id));}
 const groups=[];for(const i of l.items.filter(i=>!stored.has(i.id))){const existing=d.s?.includes(i.food)?groups.find(g=>g.spec.food===i.food&&g.members.length<(d.max||2)):null;if(existing)existing.members.push(i);else groups.push({spec:i,members:[i]});}
 let witness=[],nodes=0;
 for(const zone of ['cold','freezer']){const gs=groups.filter(g=>g.spec.zone===zone),result=pack(gs,l.zones[zone]);nodes+=result.nodes;if(!result.ok){console.log('FAILED',d.id,zone,'area',gs.reduce((n,g)=>n+g.spec.w*g.spec.h,0));continue designLoop;}
  for(let n=0;n<gs.length;n++){const p=result.result[n];for(const member of gs[n].members)witness.push({...make(member,p.rotation),x:p.x,y:p.y});}
 }
 for(const [id,items]of children){const bin=witness.find(p=>p.id===id);for(const i of items)witness.push({...make(i),x:bin.x,y:bin.y,containedIn:id});}
 // Curated small-package pool fills residual cavities only; all core lists above
 // are authored separately. The same dimension/collision code verifies each fill.
 for(const zone of ['cold','freezer']){
  const area=l.zones[zone],used=()=>witness.filter(p=>p.zone===zone&&!p.containedIn).reduce((m,p)=>m|mask(p,area.cols),0n);
  const countBits=m=>m.toString(2).replace(/0/g,'').length;
  const target=Math.ceil(area.cols*area.rows*d.density),pool=(zone==='cold'?d.fill:'dumpling ice butter').split(' ');
  let rounds=0;
  while(countBits(used())<target&&rounds++<24){let added=false;for(const food of pool){const f=foods.find(f=>f.id===food);if(countBits(used())+f.w*f.h>target&&food!==pool.at(-1))continue;const probe={...f,id:'probe',food,zone};let spot=null;for(const rot of f.w===f.h?[0]:[0,90]){const p=make(probe,rot);for(let y=0;y+p.h<=area.rows&&!spot;y++)for(let x=0;x+p.w<=area.cols&&!spot;x++)if(!area.shelves.some(r=>y<r&&y+p.h>r)&&!(used()&mask({...p,x,y},area.cols)))spot={rotation:rot,x,y};}if(spot){const item=add(food,zone);witness.push({...make(item,spot.rotation),x:spot.x,y:spot.y});added=true;break;}}
   if(!added)break;
  }
  l.design[zone+'Density']=countBits(used())/(area.cols*area.rows);
 }
 if(d.shelf){l.shelfOptions=[[2,4],d.bands];l.solutionRow=d.bands[0];l.zones.cold.shelves=[2,4];}
 const solved=JSON.parse(JSON.stringify(l));if(d.shelf)solved.zones.cold.shelves=d.bands;
 if(!ctx.FridgeLogic.validBoard(solved,witness,true))throw Error('Invalid witness '+d.id+' '+witness.map(p=>p.id+':'+ctx.FridgeLogic.placementError(solved,witness,p,p.zone,p.x,p.y)).join(','));
 if(d.initial){const simple=l.items.find(i=>i.w*i.h<=2&&!d.s?.includes(i.food)&&!stored.has(i.id)&&i.zone==='cold');if(simple){const target=witness.find(p=>p.id===simple.id);outer:for(let y=0;y<7;y++)for(let x=0;x<7;x++){const p={...make(simple),x,y};if((x!==target.x||y!==target.y)&&!ctx.FridgeLogic.placementError(l,[],p,'cold',x,y)){l.initial=[{id:p.id,rotation:0,zone:'cold',x,y}];break outer;}}}}
 if(stored.size)l.scoring.conditions=[{type:'stored',count:stored.size}];
 l.scoring.threeMaxMoves=l.items.length+(d.shelf?1:0)+(idx===9?1:idx===3||idx===6?5:3);
 l.scoring.twoMaxMoves=l.scoring.threeMaxMoves+6;
 const board=JSON.parse(JSON.stringify(l));if(d.shelf)board.zones.cold.shelves=d.bands;
 if(ctx.FridgeLogic.score(0,l.scoring,{moves:l.items.length+(d.shelf?1:0),placed:witness})!==3)throw Error('No 3star '+d.id);
 generated.push(l);solutions[l.id]=witness.map(({id,zone,x,y,rotation,containedIn})=>({id,zone,x,y,rotation,...(containedIn?{containedIn}:{})}));
 metrics.push({id:l.id,title:l.title,items:l.items.length,coldDensity:l.design.coldDensity,freezerDensity:l.design.freezerDensity,stack:d.s||[],stored:stored.size,shelf:!!d.shelf,searchNodes:nodes});
 console.log(l.id,l.title,l.items.length,'cold',Math.round(l.design.coldDensity*100)+'%','frozen',Math.round(l.design.freezerDensity*100)+'%',nodes+' nodes');
}
for(const [dir,data]of [['levels',generated],['solutions',Object.entries(solutions).map(([id,placements])=>({id:+id,placements}))]]){fs.mkdirSync(path.join(root,'data',dir),{recursive:true});for(const d of data)fs.writeFileSync(path.join(root,'data',dir,String(d.id).padStart(3,'0')+'.json'),JSON.stringify(dir==='levels'?d:d.placements,null,2));}
fs.writeFileSync(path.join(root,'data/new-levels.json'),JSON.stringify(generated,null,2));fs.writeFileSync(path.join(root,'data/new-solutions.json'),JSON.stringify(solutions,null,2));fs.writeFileSync(path.join(root,'reports/design-metrics.json'),JSON.stringify(metrics,null,2));
