const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
let s=fs.readFileSync(path.join(root,'backup/mobile160.html'),'utf8');
function replace(a,b){const i=s.indexOf(a);if(i<0)throw Error('Patch target missing: '+a.slice(0,100));s=s.slice(0,i)+b+s.slice(i+a.length);}
const levels=JSON.parse(fs.readFileSync(path.join(root,'data/new-levels.json'))),solutions=JSON.parse(fs.readFileSync(path.join(root,'data/new-solutions.json'))),foods=require('./foods.cjs');
if(levels.length!==40)throw Error('Need all 40 validated levels');
replace('const FOODS=globalThis.FridgeFoods;',`// V1.7: append only; levels 1–60 and their food SVGs remain unchanged.\nglobalThis.FridgeFoods.push(...${JSON.stringify(foods)});\nglobalThis.FridgeLevels.push(...${JSON.stringify(levels)});\nObject.assign(globalThis.FridgeSolutions,${JSON.stringify(solutions)});\nconst FOODS=globalThis.FridgeFoods;`);
// Board validation must distinguish a hover over a basket from an item that
// has actually been committed into it. Existing legal saves remain valid.
replace("return placed.every(p=>!placementError(level,placed,p,p.zone,p.x,p.y));",`return placed.every(p=>{
    if(placementError(level,placed,p,p.zone,p.x,p.y))return false;
    const rule=globalThis.FridgeMechanics?.checkPlacement(level,placed,p,p.zone,p.x,p.y);
    if(p.containedIn){const bin=placed.find(q=>q.id===p.containedIn);return !!bin&&p.zone===bin.zone&&p.x===bin.x&&p.y===bin.y;}
    return !rule?.handled;
  });`);
replace('function loadProgress(){','function loadProgress(){return loadCompatibleProgress();}\nfunction originalLoadProgress(){');
replace('LEVELS.slice(0,index).every(l=>!!progress.levels[l.id])',"(index===0||!!progress.levels[LEVELS[index].id]||!!progress.levels[LEVELS[index-1].id])");
replace('function requestHint(){\n  if(gesture)return;', 'function requestHint(){\n  if(gesture)return;\n  if(level.id>60)return chapterHint();');
replace("const message='💡 '+(level.id>30&&index===0?", "const message='💡 '+(level.id>60&&index===0?level.description:level.id>30&&index===0?");
replace("level.chapter===5&&food.zone==='freezer'","(level.chapter===5||level.id>60)&&food.zone==='freezer'");
replace("size.textContent=food.w+' × '+food.h+' 格';", "size.textContent=food.w+' × '+food.h+' 格';if(level.id>60){const stacking=FridgeMechanics.stackConfig(level,food.food);if(stacking)size.textContent+=' · 可叠'+stacking.max+'件';else if(food.container)size.textContent+=' · 容量'+level.mechanics.basket.capacity;}");
replace("if(level.chapter===6)Object.assign(messages,", "if(level.id>60)Object.assign(messages,{'basket-food':'这个容器只收清单注明的小件食品','basket-size':'食品尺寸不适合容器，请检查方向','basket-full':'容器已满，请先取出一件','basket-missing':'请先放入容器'});if(level.chapter===6)Object.assign(messages,");
replace("if(existing?.containedIn)return showToast(level.chapter===6?", "if(existing?.containedIn)return showToast(level.id>60?'容器内食材请先取出，再旋转':level.chapter===6?");
replace('basketPanel.hidden=false;',`if(level.id>60){
    const bin=level.items.find(i=>i.id===id),name=FOODS.find(f=>f.id===bin.food).name;
    basketPanel.querySelector('#v15BasketTitle').textContent=name+' · 收纳';
    basketPanel.querySelector('p').textContent='点选一件，再拖到冷藏空位取出。容量 '+config.capacity+' 件。';
    basketPanel.querySelector('.v15-mechanic-note').textContent='可装：'+config.allowedFoods.map(id=>FOODS.find(f=>f.id===id).name).join('、')+'。';
    basketPanel.querySelector('.v15-basket-close').textContent='收好'+name;
  }
  basketPanel.hidden=false;`);
replace("showToast('附近空间不足，无法拆分这叠吐司',true)","showToast('附近空间不足，无法拆分这叠食品',true)");
replace("showToast('吐司已拆分，可以重新摆放')","showToast('食品已拆分，可以重新摆放')");
replace("button.textContent='拆分吐司'","button.textContent='拆分叠放'");
replace("document.querySelector('#winModal').classList.remove('hidden');\n  playTone", "updateFinale();\n  document.querySelector('#winModal').classList.remove('hidden');\n  playTone");
replace('initMechanicControls();\nrestoreSession();', fs.readFileSync(path.join(root,'tools/extension.js'),'utf8')+'\ninitMechanicControls();\nrestoreSession();');
replace('</style>',`/* Final milestone uses the existing dialog and respects reduced motion. */
.final-summary{color:#8255b5;font-weight:800;padding:12px;border-radius:16px;background:#fff3cb;line-height:1.6}
.finale .win-badge{color:#f3b72f;box-shadow:0 0 32px #ffd76980;animation:master-glow 1.7s ease-in-out infinite alternate}
.finale .confetti{color:#d8a12c;animation:master-rise 1.5s ease-out both}
@keyframes master-glow{to{transform:scale(1.1);box-shadow:0 0 50px #ffcf7180}}
@keyframes master-rise{from{transform:translateY(35px) scale(.5);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.finale .win-badge,.finale .confetti{animation:none}}
</style>`);
replace('<title>', '<title>100关 · ');
// Optional difficulty revision: replaces only level records, witnesses and the
// scoped compatibility paths that consume them. First ten records stay intact.
const curveFile=path.join(root,'data/curve-levels.json');
if(fs.existsSync(curveFile)){
 const curve=JSON.parse(fs.readFileSync(curveFile)),proofs=JSON.parse(fs.readFileSync(path.join(root,'data/curve-solutions.json')));
 if(curve.length!==90)throw Error('Expected 90 revised levels');
 replace('const FOODS=globalThis.FridgeFoods;',fs.readFileSync(path.join(root,'tools/goals.js'),'utf8')+`\nfor(const next of ${JSON.stringify(curve)}){const index=globalThis.FridgeLevels.findIndex(l=>l.id===next.id);globalThis.FridgeLevels[index]=next;}\nObject.assign(globalThis.FridgeSolutions,${JSON.stringify(proofs)});\nconst FOODS=globalThis.FridgeFoods;`);
 replace("if(!area||!spec||spec.zone!==zone)return 'zone';","if(!area||!spec||!(spec.allowedZones||[spec.zone]).includes(zone))return 'zone';");
 replace('return placed.every(p=>{','const valid=placed.every(p=>{');
 replace('return !rule?.handled;\n  });','return !rule?.handled;\n  });return valid&&(!complete||!globalThis.FridgeGoals?.check(level,placed));');
 replace('if(index===remaining.length)return true;', 'if(index===remaining.length)return validBoard(level,board,true);');
 replace('const spec=remaining[index],area=level.zones[spec.zone];','const spec=remaining[index];for(const zone of spec.allowedZones||[spec.zone]){const area=level.zones[zone];');
 replace('if(placementError(level,board,piece,spec.zone,x,y))continue;', 'if(placementError(level,board,piece,zone,x,y))continue;');
 replace('board.push({...piece,x,y});if(search(index+1))return true;', 'board.push({...piece,zone,x,y});if(search(index+1))return true;');
 replace('    return false;\n  }\n  return search(0)', '    }return false;\n  }\n  return search(0)');
 replace('if(level.id>60)return chapterHint();','if(level.id>=11)return chapterHint();');
 replace("level.id>60&&index===0?level.description", "level.id>=11&&index===0?level.description");
 replace("if(level.id>60){const stacking=", "if(level.id>=11){const stacking=");
 replace("copy.append(title,size,quantity);", "if(food.allowedZones)size.textContent+=' · 双区可选';copy.append(title,size,quantity);");
 replace("    }\n  }\n}\nfunction closePanel16", "    }\n    for(const rule of level.goal.rules||[])rules.textContent+=' 通关：'+FridgeGoals.describe(level,rule)+'。';\n  }\n}\nfunction closePanel16");
 replace("if(validBoard(level,state.placed,true)){clearTimeout(winTimer);winTimer=setTimeout(showWin,350)}", "if(validBoard(level,state.placed,true)){clearTimeout(winTimer);winTimer=setTimeout(showWin,350)}else if(state.placed.length===level.items.length){const missing=FridgeGoals.check(level,state.placed);if(missing)showToast(FridgeGoals.describe(level,missing),true);}");
 replace("level.zones.cold.shelves.concat(7)","level.zones.cold.shelves.concat(level.zones.cold.rows)");
 replace("if(!validBoard(LEVELS[index],saved.placed))return;",`if(!validBoard(LEVELS[index],saved.placed)){
    level=LEVELS[index];applyRow(level,level.shelfOptions?.[0]?.[0]);
    state.placed=initialBoard(level);state.moves=0;state.hints=0;state.undo=[];
    setTimeout(()=>showToast('关卡布局已更新，本关摆放已重置；通关和星级记录已保留'),500);return;
  }`);
 // Use the actual chapter's supported container/stack names in existing controls.
 replace("'篮内水果请先取出，再旋转'","'容器内食材请先取出，再旋转'");
}
fs.writeFileSync(path.join(root,'mobile170.html'),s);
fs.writeFileSync(path.join(root,'reports/build.json'),JSON.stringify({version:fs.existsSync(curveFile)?'1.7.1':'1.7.0',levels:100,newFoods:foods.length,baseSHA256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'backup/mobile160.html'))).digest('hex'),outputSHA256:crypto.createHash('sha256').update(s).digest('hex')},null,2));
console.log('Built mobile170.html ('+Buffer.byteLength(s)+' bytes)');
