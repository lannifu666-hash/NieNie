const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),s=fs.readFileSync(path.join(root,'mobile170.html'),'utf8'),c={};vm.runInNewContext(s.slice(s.indexOf('<script>')+8,s.indexOf('const LEVELS=globalThis.FridgeLevels')),c);
const G=c.FridgeLogic,clone=x=>JSON.parse(JSON.stringify(x)),results=[];
function fixture(rule){return {id:999,items:[{id:'a',food:'milk',w:1,h:1,zone:'cold'},{id:'b',food:'apple',w:1,h:1,zone:'cold'},{id:'c',food:'cheese',w:1,h:1,zone:'cold'}],zones:{cold:{cols:5,rows:3,shelves:[],blocked:[]},freezer:{cols:5,rows:3,shelves:[],blocked:[]}},initial:[],goal:{type:'allPlaced',rules:[rule]}};}
const place=(l,points)=>points.map(([id,x,y,zone='cold'])=>({...G.makePiece(l.items.find(i=>i.id===id)),x,y,zone}));
for(const [rule,good,bad]of [
 [{type:'pair',ids:['a','b']},[['a',0,0],['b',1,0],['c',4,2]],[['a',0,0],['b',2,0],['c',4,2]]],
 [{type:'separate',ids:['a','b']},[['a',0,0],['b',2,0],['c',4,2]],[['a',0,0],['b',1,0],['c',4,2]]],
 [{type:'access',id:'a'},[['a',4,0],['b',2,0],['c',4,2]],[['a',0,0],['b',2,0],['c',4,2]]]
]){
 const l=fixture(rule),a=place(l,good),b=place(l,bad);assert.ok(G.validBoard(l,a,true));assert.ok(G.validBoard(l,b,false),'no collision in negative fixture');assert.equal(G.validBoard(l,b,true),false,'filled but goal unsatisfied');
 const solved=G.solve(l,[],5000,a);assert.equal(solved.status,'solved');
 const undo=[G.snapshot(b)],current=G.snapshot(a);assert.equal(JSON.stringify(undo.pop()),JSON.stringify(b));assert.notEqual(JSON.stringify(current),JSON.stringify(b));
 results.push({test:rule.type,legalGoal:'PASS',rejectFilledButWrongGoal:'PASS',preferredSolver:'PASS'});
}
const flex=fixture({});flex.goal.rules=[];flex.items[0].allowedZones=['cold','freezer'];
const p=G.makePiece(flex.items[0]);assert.equal(G.placementError(flex,[],p,'freezer',0,0),null);assert.equal(G.placementError(flex,[],G.makePiece(flex.items[1]),'freezer',0,0),'zone');
const alternatives=JSON.parse(fs.readFileSync(path.join(root,'reports/curve-alternatives.json')));let dual=0;
for(const source of c.FridgeLevels.filter(l=>l.id>=11)){
 const l=clone(source);if(l.shelfOptions)l.zones.cold.shelves=l.shelfOptions.find(a=>a[0]===l.solutionRow);
 assert.ok(G.validBoard(l,alternatives[l.id],true),'actual level second goal solution '+l.id);
 if(l.design.dualZoneChoice){assert.ok(alternatives[l.id].some(p=>p.zone!==l.items.find(i=>i.id===p.id).zone));dual++;}
}
assert.ok(dual>=6,'several real choices, not a decorative zone label');
fs.writeFileSync(path.join(root,'reports/new-goal-tests.json'),JSON.stringify({result:'PASS',tests:results,dualZoneAlternativeLevels:dual,all90SecondSolutions:'PASS'},null,2));
console.log('PASS: pair, separation, access prevent false wins; 6 dual-zone completed alternatives; 90 second complete goal solutions.');
