const sigils={egg:'◉',young:'✧',pearl:'●',skin:'≈',shell:'✶',strand:'∿'};
let rehearsing=null,aim=12,nurseryPortraits=[];
function activeNursery(){return rehearsing||s.nursery}
function openNursery(practice){
  if(practice)rehearsing=startNursery(cell(),true);
  else if(!s.nursery){s.nursery=startNursery(cell());save()}
  const g=activeNursery();
  aim=g.turn===1?12:g.actors[0].pos;
  $('nurseryDialog').showModal();showNursery();
}
function nurseryRecord(g){
  return g.objects.find(o=>o.genome)||g.actors.find(a=>a.id==='young'&&a.hp>0);
}
function rescuedGenome(g){
  const record=nurseryRecord(g);
  if(!record)return null;
  if(g.phase==='cleared'||record.owner==='you')return record;
  return null;
}
function leaveNursery(reward){
  const g=activeNursery();
  if(!g)return;
  if(!g.practice&&['reward','cleared'].includes(g.phase)){
    const veteran=s.cells.find(c=>c.id===g.cellId);
    const record=rescuedGenome(g);
    if(reward==='egg'&&!record)return;
    for(const strand of g.actors[0].proteins){
      if(!hasProtein(veteran,strand.id))veteran.proteins.push({...strand});
    }
    if(reward==='egg'){
      const genome=record.genome||{name:record.name,seed:record.seed,genes:record.genes,wildParents:record.wildParents,proteins:record.proteins};
      (s.clutch??=[]).push({genome,timer:record.timer||1});
      note(s,veteran.name+' brought '+genome.name+' home to the brood chamber.');
    }else if(reward==='reflex'||reward==='steal'){
      if(g.phase!=='cleared')return;
      if(!hasProtein(veteran,reward))veteran.proteins.push({id:reward,locus:reward==='reflex'?'head':'body',source:'Recovered in the egg nursery'});
      else s.food+=2;
      note(s,veteran.name+' recovered '+PROTEINS[reward].name+'.');
    }else note(s,veteran.name+' returned through the pore.');
  }
  if(!g.practice){s.nursery=null;save()}
  rehearsing=null;$('nurseryDialog').close();refresh();
}
function drawNurseryPortraits(t){
  for(const {cv,a,bag} of nurseryPortraits){
    const p=cv.getContext('2d');p.clearRect(0,0,120,120);drawSpec(p,a,60,56,107,t);
    bag.forEach((o,i)=>{
      p.font='bold 19px Georgia';p.textAlign='center';p.fillStyle='#fff1c9';p.strokeStyle='#293227';p.lineWidth=2.5;
      p.strokeText(sigils[o.type],bag.length===1?60:53+i*15,78);p.fillText(sigils[o.type],bag.length===1?60:53+i*15,78);
    });
  }
}
function showNursery(){
  const g=activeNursery(),a=g.actors[0],bag=held(g,a),egg=nurseryRecord(g);
  $('nurseryMode').textContent=g.practice?'PRACTICE ROOM':'CHALLENGE ROOM';
  $('nurseryTurn').textContent='TURN '+String(g.turn).padStart(2,'0');
  $('nurseryHealth').textContent=a.name+'  ·  '+a.hp+'/'+a.max+' HP';
  $('nurseryBag').textContent='Stomach '+bag.length+'/'+stomachSize(a)+(bag.length?' · '+bag.map(o=>objectNames[o.type]).join(' + '):'');
  const carrier=g.actors.find(b=>b.id===egg?.owner);
  $('eggClock').textContent=egg?(egg.type==='egg'?'Egg hatches in '+egg.timer+(egg.timer===1?' turn':' turns'):'Hatched')+' · '+(carrier?'inside '+carrier.name:tileName(egg.pos)):'Brood lost';
  const board=$('nurseryBoard');board.replaceChildren();nurseryPortraits=[];
  for(let pos=0;pos<nurserySize;pos++){
    const actor=resident(g,pos),objects=g.objects.filter(o=>o.pos===pos);
    const tile=button('',()=>{aim=pos;showNursery()});tile.className='well';
    tile.dataset.pos=pos;tile.setAttribute('aria-pressed',String(pos===aim));
    const names=objects.map(o=>objectNames[o.type]);
    tile.setAttribute('aria-label',[tileName(pos),pos===pore?'exit pore':'',actor?.name,...names].filter(Boolean).join(', '));
    if(pos===pore){tile.classList.add('pore');const tag=document.createElement('i');tag.textContent='PORE';tile.append(tag)}
    if(g.phase==='play'&&nurseryOptions(g,pos).some(v=>v.id==='move'))tile.classList.add('reachable');
    if(actor){
      const cv=document.createElement('canvas');cv.width=cv.height=120;tile.append(cv);
      nurseryPortraits.push({cv,a:actor,bag:held(g,actor)});
      const tag=document.createElement('small');tag.textContent=actor.id==='you'?'YOU':actor.id==='young'?'YOUNG':actor.id==='scav'?'MAW':'THIEF';tile.append(tag);
      tile.classList.add(actor.id==='you'?'own':'occupied');
    }
    if(objects.length){const tag=document.createElement('b');tag.className='objects';tag.textContent=objects.map(o=>sigils[o.type]).join(' ');tile.append(tag)}
    board.append(tile);
  }
  drawNurseryPortraits(0);
  const targets=$('nurseryActions');targets.replaceChildren();
  const controls=$('nurseryControls');controls.replaceChildren();
  if(g.phase==='play'){
    const b=resident(g,aim),floor=g.objects.filter(o=>o.pos===aim),contents=b?held(g,b):[];
    const details=[tileName(aim),b?b.name+' · '+b.hp+' HP':'',...floor.map(o=>objectNames[o.type]),aim===pore?'exit pore':''].filter(Boolean);
    if(contents.length)details.push('holding '+contents.map(o=>objectNames[o.type]).join(' + '));
    $('nurserySelection').textContent=details.join(' / ');
    const opts=nurseryOptions(g,aim);
    for(const opt of opts){
      const el=button(opt.label,()=>{
        finishNurseryTurn(g,opt);
        if(!g.practice)save();
        aim=a.pos;showNursery();
      });el.dataset.action=opt.id;targets.append(el);
    }
    if(!opts.length)targets.textContent='Select a nearer tile or a target within ability range.';
    const plans=living(g).slice(1).map(other=>other.name+' → '+enemyPlan(g,other).label);
    $('nurseryIntent').textContent=plans.join('  ·  ');
    controls.append(button(g.practice?'Restart practice':'Pause',()=>{
      if(g.practice){rehearsing=startNursery(s.cells.find(c=>c.id===g.cellId),true);aim=12;showNursery()}
      else $('nurseryDialog').close();
    }),button(g.practice?'Leave practice':'Retreat empty-handed',()=>leaveNursery()));
  }else{
    const cleared=g.phase==='cleared',success=g.phase!=='lost';
    $('nurserySelection').textContent=success?(cleared?'Room cleared':'Pore reached'):'Your cell escaped injured';
    $('nurseryIntent').textContent=g.practice?'Practice leaves your culture untouched.':success?'Acquired strands return with your veteran.':'Your veteran survived. This expedition’s finds stayed behind.';
    if(g.practice){targets.append(button('Try again',()=>{rehearsing=startNursery(s.cells.find(c=>c.id===g.cellId),true);aim=12;showNursery()}),button('Leave practice',()=>leaveNursery()))}
    else if(success){
      if(rescuedGenome(g))targets.append(button('Bring brood home',()=>leaveNursery('egg'),true));
      if(cleared)for(const id of ['steal','reflex']){
        const text=hasProtein(a,id)?'2 nutrients · '+PROTEINS[id].name:'Take '+PROTEINS[id].name;
        targets.append(button(text,()=>leaveNursery(id)));
      }
      if(!targets.childElementCount)targets.append(button('Return home',()=>leaveNursery()));
    }else targets.append(button('Return home',()=>leaveNursery()));
  }
  $('nurseryLog').textContent=g.history.slice(0,4).join(' ')||'The thief wants the egg. The scavenger is looking for a meal.';
}
