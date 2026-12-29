// These chapter rules read the same authoritative placements as collision/undo.
(()=>{
 const overlapsY=(a,b)=>a.y<b.y+b.h&&a.y+a.h>b.y;
 function check(level,placed){
  for(const rule of level.goal.rules||[]){
   const a=placed.find(p=>p.id===(rule.id||rule.ids?.[0])),b=placed.find(p=>p.id===rule.ids?.[1]);
   if(rule.type==='pair'&&(!a||!b||a.containedIn||b.containedIn||!FridgeLogic.meetsCondition({type:'adjacent',id:a.id,other:b.id},placed)))return rule;
   if(rule.type==='separate'&&(!a||!b||(a.zone===b.zone&&!(a.x+a.w<b.x||b.x+b.w<a.x||a.y+a.h<b.y||b.y+b.h<a.y))))return rule;
   if(rule.type==='access'){
    if(!a||a.containedIn)return rule;
    if(placed.some(p=>p.id!==a.id&&!p.containedIn&&p.zone===a.zone&&p.x>=a.x+a.w&&overlapsY(a,p)))return rule;
    if((level.zones[a.zone].blocked||[]).some(p=>p.x>=a.x+a.w&&overlapsY(a,p)))return rule;
   }
  }
  return null;
 }
 function describe(level,rule){
  const name=id=>{const i=level.items.find(i=>i.id===id);return FridgeFoods.find(f=>f.id===i?.food)?.name||id};
  if(rule.type==='pair')return rule.ids.map(name).join('与')+'要相邻';
  if(rule.type==='separate')return rule.ids.map(name).join('与')+'之间至少隔一格';
  if(rule.type==='access')return name(rule.id)+'右侧需留出取用通道';
  return '';
 }
 globalThis.FridgeGoals={check,describe};
})();
