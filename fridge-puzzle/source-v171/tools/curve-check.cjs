const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),s=fs.readFileSync(path.join(root,'mobile170.html'),'utf8'),c={};vm.runInNewContext(s.slice(s.indexOf('<script>')+8,s.indexOf('const LEVELS=globalThis.FridgeLevels')),c);
const {FridgeLevels:L,FridgeLogic:G,FridgeSolutions:S,FridgeMechanics:M}=c,clone=x=>JSON.parse(JSON.stringify(x));
const alt=JSON.parse(fs.readFileSync(path.join(root,'reports/curve-alternatives.json'))),audit=JSON.parse(fs.readFileSync(path.join(root,'reports/curve-audit.json')));
let seed=7717;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const results=[];
for(const entry of L.slice(10)){
 const l=clone(entry);if(l.shelfOptions)l.zones.cold.shelves=l.shelfOptions.find(a=>a[0]===l.solutionRow);
 const full=S[l.id].map(p=>({...G.makePiece(l.items.find(i=>i.id===p.id),p.rotation),...p}));
 assert.ok(G.validBoard(l,alt[l.id],true),'alternative legal '+l.id);
 assert.ok(alt[l.id].some(p=>full.some(q=>q.id===p.id&&(q.x!==p.x||q.y!==p.y))),'alternative spatial layout '+l.id);
 const children=new Set(full.filter(p=>p.containedIn).map(p=>p.id));
 const groups=[];
 for(const spec of l.items.filter(i=>!children.has(i.id))){const q=full.find(p=>p.id===spec.id),same=groups.find(g=>g.spec.food===spec.food&&g.q.x===q.x&&g.q.y===q.y&&g.q.zone===q.zone);if(same&&M.stackConfig(l,spec.food))same.members.push(spec);else groups.push({spec,q,members:[spec]});}
 function greedy(order){const placed=[];for(const g of order){let found;const area=l.zones[g.spec.zone];outer:for(const rotation of g.spec.rotations||[0,90]){const piece=G.makePiece(g.spec,rotation);for(let y=0;y+piece.h<=area.rows;y++)for(let x=0;x+piece.w<=area.cols;x++)if(!G.placementError(l,placed,piece,piece.zone,x,y)){found={...piece,x,y};break outer;}}if(!found)return false;placed.push(found);for(const member of g.members.slice(1))placed.push({...G.makePiece(member,found.rotation),x:found.x,y:found.y});}return true;}
 let successes=0;for(let i=0;i<80;i++){const order=[...groups];for(let j=order.length-1;j>0;j--){const k=Math.floor(random()*(j+1));[order[j],order[k]]=[order[k],order[j]];}if(greedy(order))successes++;}
 const listGreedy=greedy(groups);
 const metrics=audit.find(a=>a.id===l.id);
 const cells=Object.fromEntries(Object.entries(l.zones).map(([zone,a])=>[zone,a.cols*a.rows-a.blocked.reduce((n,b)=>n+b.w*b.h,0)]));
 const stackArea=l.items.filter(i=>i.zone==='cold'&&!children.has(i.id)).reduce((n,i)=>n+i.w*i.h,0);
 const minimumContainerSavings=Math.max(0,l.items.filter(i=>i.zone==='cold').reduce((n,i)=>n+i.w*i.h,0)-cells.cold);
 results.push({id:l.id,title:l.title,alternateSpatialSolution:'PASS',listFirstFitCompletes:listGreedy,randomOrderFirstFitSuccess:successes+'/80',coldDensity:metrics.after.coldDensity,minimumContainerOrStackSavings:minimumContainerSavings,initialRelocation:!!l.initial.length,mechanisms:{stack:!!l.mechanics?.stack,basket:!!l.mechanics?.basket,shelf:!!l.shelfOptions},ratingConditions:l.scoring.conditions});
}
console.log('Early greedy fails',results.filter(r=>r.id<=30&&!r.listFirstFitCompletes).map(r=>r.id));
const check={result:'PASS',note:'Greedy packing is a reproducible diagnostic, not a human difficulty score. It optimistically groups stacks and preselects container contents; actual players must plan these operations.',levels:results};
fs.writeFileSync(path.join(root,'reports/curve-check.json'),JSON.stringify(check,null,2));
console.log('Two spatially different legal solutions per revised level: PASS');
for(let start=11;start<=91;start+=10){const group=results.filter(r=>r.id>=start&&r.id<start+10);console.log(start+'-'+(start+9),'list greedy failures',group.filter(r=>!r.listFirstFitCompletes).length+'/'+group.length,'mean random successes',Math.round(group.reduce((n,r)=>n+parseInt(r.randomOrderFirstFitSuccess),0)/group.length)+'/80');}

