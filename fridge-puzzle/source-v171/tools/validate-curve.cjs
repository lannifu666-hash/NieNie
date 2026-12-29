const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
function read(file){const s=fs.readFileSync(path.join(root,file),'utf8'),c={};vm.runInNewContext(s.slice(s.indexOf('<script>')+8,s.indexOf('const LEVELS=globalThis.FridgeLevels')),c);return {s,c};}
const base=read('backup/mobile160.html'),built=read('mobile170.html'),{FridgeLevels:L,FridgeFoods:F,FridgeSolutions:S,FridgeLogic:logic,FridgeMechanics:M}=built.c;
const clone=x=>JSON.parse(JSON.stringify(x));
assert.equal(L.length,100);assert.equal(new Set(L.map(l=>l.id)).size,100);
assert.equal(JSON.stringify(L.slice(0,10)),JSON.stringify(base.c.FridgeLevels.slice(0,10)),'original level data unchanged');
assert.equal(JSON.stringify(F.slice(0,base.c.FridgeFoods.length)),JSON.stringify(base.c.FridgeFoods),'original artwork unchanged');
assert.equal(built.s.match(/new Audio\('data:audio[^\n]+/)[0],base.s.match(/new Audio\('data:audio[^\n]+/)[0],'embedded music unchanged');
assert.ok(!built.s.includes('fridgePuzzleTrial160\',JSON.stringify'),'do not write trial storage');
const reports=[];
for(const entry of L){
 const l=clone(entry);if(l.shelfOptions)l.zones.cold.shelves=l.shelfOptions.find(a=>a[0]===l.solutionRow);
 const sol=S[l.id].map(p=>({...logic.makePiece(l.items.find(i=>i.id===p.id),p.rotation||0),...p}));
 assert.ok(logic.validBoard(l,sol,true),'legal complete witness '+l.id);
 assert.ok(logic.validBoard(entry,logic.initialBoard(entry)),'initial '+l.id);
 assert.equal(logic.score(0,l.scoring,{moves:l.items.length+(l.shelfOptions?1:0),placed:sol}),3,'3-star possible '+l.id);
 assert.equal(logic.score(99,l.scoring,{moves:999,placed:sol}),1,'assistance downgrades '+l.id);
 assert.equal(logic.validBoard(l,sol.slice(1),true),false,'missing food cannot win '+l.id);
 const moved=clone(sol),normal=moved.find(p=>!p.containedIn);normal.x=-10;
 assert.equal(logic.validBoard(l,moved,true),false,'out of bounds cannot win '+l.id);
 const unshaped=clone(sol);unshaped[0].w+=1;assert.equal(logic.validBoard(l,unshaped,true),false,'mismatched visual footprint '+l.id);
 // Legal solution is independently replayed through placement decisions in a
 // fresh board, including stack depth and each container's committed children.
 const placed=[];for(const p of [...sol.filter(p=>!p.containedIn),...sol.filter(p=>p.containedIn)]){
   assert.equal(logic.placementError(l,placed,p,p.zone,p.x,p.y),null,'step '+l.id+'/'+p.id);placed.push(p);
 }
 assert.ok(logic.validBoard(l,placed,true),'replayed '+l.id);
 for(const spec of l.items){for(const r of [0,90,180,270]){const p=logic.makePiece(spec,r);assert.equal(p.w,r%180?spec.h:spec.w);assert.equal(p.h,r%180?spec.w:spec.h);}}
 if(sol.some(p=>p.containedIn)){
  const fake=clone(sol),child=fake.find(p=>p.containedIn);child.x+=1;assert.equal(logic.validBoard(l,fake,true),false,'container coordinates '+l.id);
  const uncommitted=clone(sol);delete uncommitted.find(p=>p.containedIn).containedIn;assert.equal(logic.validBoard(l,uncommitted,true),false,'hover is not stored '+l.id);
 }
 reports.push({id:l.id,title:l.title,items:l.items.length,witness:'PASS',replayedCollisionChecks:'PASS',threeStars:'PASS',rejectMissingOutOfBoundsAndShape:'PASS',rotationDimensions:'PASS'});
}
for(const chapter of [7,8,9,10]){const newFoods=F.filter(f=>f.chapter===chapter);assert.ok(newFoods.length>=6);for(const f of newFoods){assert.ok(L.some(l=>l.chapter===chapter&&l.items.some(i=>i.food===f.id)),'new food used '+f.id);assert.ok(f.svg.includes('<svg'));}}
const signatures=L.map(l=>JSON.stringify([l.zones,l.items.map(i=>[i.food,i.w,i.h,i.zone]),l.mechanics]));assert.equal(new Set(signatures).size,100,'100 distinct configurations');
fs.writeFileSync(path.join(root,'reports/logic-tests.json'),JSON.stringify({result:'PASS',levels:reports,preserved:{levels1to10:true,oldSVGs:true,embeddedMusic:true},newFoods:F.length-base.c.FridgeFoods.length},null,2));
console.log('PASS: 100 complete witnesses, sequential collision checks, 3-star feasibility, 4 rotations, invalid board rejection; original 10 levels and all artwork/music unchanged.');

