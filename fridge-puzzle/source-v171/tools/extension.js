// Additive V1.7 behavior. The original renderer, gestures, history and sound remain.
function loadCompatibleProgress(){
  const read=key=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&v.levels&&typeof v.levels==='object'?v:null}catch{return null}};
  const primary=read('fridgePuzzleProgress'),trial=read('fridgePuzzleTrial160');
  const result=primary?JSON.parse(JSON.stringify(primary)):{levels:{},rewards:[]};
  if(!primary){try{const old=JSON.parse(localStorage.getItem('fridgePuzzleLevel1')||'null');if(old)result.levels[1]=old}catch{}}
  // Merge only real completed records, never invent prior stars or erase old keys.
  for(const [id,record]of Object.entries(trial?.levels||{})){
    if(!Number.isInteger(+id)||+id<1||+id>60||!Number.isInteger(record?.stars)||record.stars<1||record.stars>3)continue;
    const old=result.levels[id];
    if(!old)result.levels[id]=JSON.parse(JSON.stringify(record));
    else result.levels[id]={...old,stars:Math.max(old.stars||0,record.stars),moves:Math.min(old.moves??Infinity,record.moves??Infinity),hints:Math.min(old.hints??Infinity,record.hints??Infinity)};
  }
  result.rewards=[...new Set([...(result.rewards||[]),...(trial?.rewards||[])])];
  if(!result.session&&trial?.session)result.session=JSON.parse(JSON.stringify(trial.session));
  return result;
}
function chapterHint(){
  if(validBoard(level,state.placed,true))return showToast('所有食材已合法放入');
  state.hints++;state.hint=null;
  const solution=(FridgeSolutions[level.id]||[]).map(p=>({...makePiece(level.items.find(i=>i.id===p.id),p.rotation),...p}));
  if(level.shelfOptions&&shelfRow()!==level.solutionRow){
    const target=snapshot(level);applyRow(target,level.solutionRow);
    const blocker=state.placed.find(p=>placementError(target,state.placed,p,p.zone,p.x,p.y));
    renderList();draw();saveSession();
    return showToast(blocker?'先移动'+foodLabel(blocker)+'，再调整隔板':'先点「调隔板」，为大件准备合适层高');
  }
  const same=(p,q)=>p&&p.x===q.x&&p.y===q.y&&p.rotation===q.rotation&&p.containedIn===q.containedIn;
  // A contained item follows its actual container, even if the player chose a
  // different valid basket position from the reference solution.
  for(const target of solution.filter(p=>p.containedIn)){
    if(state.placed.some(p=>p.id===target.id))continue;
    const bin=state.placed.find(p=>p.id===target.containedIn);if(!bin)continue;
    const piece=makePiece(level.items.find(i=>i.id===target.id),target.rotation);
    const special=FridgeMechanics.checkPlacement(level,state.placed,piece,bin.zone,bin.x,bin.y);
    if(special.valid){state.selected=target.id;state.rotation=target.rotation;state.hint={...target,x:bin.x,y:bin.y};renderList();draw();saveSession();return showToast('把'+foodLabel(piece)+'放入容器内');}
  }
  const candidates=solution.filter(q=>!same(state.placed.find(p=>p.id===q.id),q));
  candidates.sort((a,b)=>Number(!!state.placed.find(p=>p.id===b.id))-Number(!!state.placed.find(p=>p.id===a.id)));
  for(const q of candidates){
    if(q.containedIn&&!state.placed.some(p=>p.id===q.containedIn))continue;
    const p=makePiece(level.items.find(i=>i.id===q.id),q.rotation),current=state.placed.find(p=>p.id===q.id);
    const stack=current?FridgeMechanics.stackMembers(level,state.placed,current.id):[];
    if(stack.length>1)p.stackIds=stack.map(p=>p.id);
    if(placementError(level,state.placed,p,q.zone,q.x,q.y))continue;
    state.selected=q.id;state.rotation=q.rotation;state.hint=q;renderList();draw();saveSession();
    return showToast((current?'移动':'放入')+foodLabel(p)+(current&&current.rotation!==q.rotation?'，先调整方向':'')+'，绿色框是参考位置');
  }
  const result=solve(level,state.placed,10000,solution);
  const next=result.status==='solved'&&result.placed.find(p=>!state.placed.some(q=>q.id===p.id));
  if(next){state.selected=next.id;state.rotation=next.rotation;state.hint=next;}
  renderList();draw();saveSession();
  showToast(next?'绿色框是可完成当前布局的下一步':'当前布局需要腾挪空间，可撤销近期摆放后重新规划',!next);
}
function updateFinale(){
  const modal=document.querySelector('#winModal'),final=level.id===100;
  modal.classList.toggle('finale',final);
  modal.querySelector('h2').textContent=final?'恭喜完成100关！':'收纳得真棒！';
  modal.querySelector('.eyebrow').textContent=final?'冰箱收纳大师 · 最终挑战完成':'关卡完成';
  let summary=document.querySelector('#finalSummary');
  if(!summary){summary=document.createElement('p');summary.id='finalSummary';summary.className='final-summary';document.querySelector('#scoreText').after(summary);}
  summary.hidden=!final;
  if(final){
    const total=LEVELS.reduce((n,l)=>n+Math.min(3,Math.max(0,Number(progress.levels[l.id]?.stars)||0)),0);
    const completed=Object.values(progress.chapterProgress).filter(c=>c.completed===c.total).length;
    summary.textContent='累计星星 '+total+' / 300 · 完成章节 '+completed+' / 10';
    document.querySelector('#unlockText').textContent='已获得「冰箱收纳大师」纪念徽章';
    if(!progress.rewards.includes('master-100')){progress.rewards.push('master-100');saveSession();}
    document.querySelector('#nextLevelBtn').hidden=true;
  }else document.querySelector('#nextLevelBtn').hidden=false;
}
