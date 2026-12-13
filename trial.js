// Each pore opens onto a seven-space chamber. Both sides use the same health,
// loose pearls and contact rules. Victories recover a protein for the lineage.
let battlePortraits=[];
function animateBattle(time){
  for(const {canvas,cell} of battlePortraits){
    const p=canvas.getContext('2d');p.clearRect(0,0,128,128);drawSpec(p,cell,64,64,128,time);
  }
}
const WILD = {
  sentry:{name:'Gate grazer',genes:['pearl'],seed:524,hp:4,proteins:[{id:'reserve'}]},
  hook:{name:'Hookworm',genes:['cilia'],seed:312,hp:6,proteins:[{id:'hook'}]},
  spill:{name:'Pearl blister',genes:['lobe'],seed:421,hp:7,proteins:[{id:'spill'}]}
};
function chamber(foe,hp=9){
  return {foe,hp,enemyHp:WILD[foe].hp,pos:1,rival:5,pearls:[3],moult:false,leaked:false,foeLeaked:false,turn:1,message:'A loose pearl floats between you.'};
}
function openTrial(){
  if(!s.trial)s.trial={cellId:cell().id,room:chamber('sentry'),phase:'fight'};
  save();renderTrial();if(!$('trial').open)$('trial').showModal();
}
function playTurn(run,actor,id){
  if(run.phase!=='fight')return;
  const room=run.room,has=id=>actor.proteins.some(p=>p.id===id),msg=[];
  const distance=()=>Math.abs(room.pos-room.rival);
  const toward=Math.sign(room.rival-room.pos);
  const free=x=>x>=0&&x<=6&&x!==room.rival;
  const loseHp=n=>{room.enemyHp-=n;msg.push('Hit for '+n+'.')};
  if(id==='left'||id==='right'){
    const next=room.pos+(id==='left'?-1:1);if(!free(next))return;
    if(has('trail')&&!room.moult){room.pearls.push(room.pos);room.moult=true;msg.push('Moult shed a pearl.')}
    room.pos=next;
  }else if(id==='eat'){
    const i=room.pearls.indexOf(room.pos);if(i<0)return;
    room.pearls.splice(i,1);const amount=has('reserve')?4:2;room.hp=Math.min(9,room.hp+amount);msg.push('Ate a pearl.');
  }else if(id==='bite'){
    if(distance()!==1)return;loseHp(2);
    if(room.foe==='spill'&&!room.foeLeaked){room.pearls.push(room.rival);room.foeLeaked=true;msg.push('The blister shed a pearl.')}
  }else if(!has(id))return;
  else if(id==='ram'&&distance()===1){
    const next=room.rival+toward;
    if(next<0||next>6){loseHp(4);msg.push('Wall collision.')}else{room.rival=next;loseHp(2)}
  }else if(id==='siphon'&&distance()<=2){loseHp(1);room.hp=Math.min(9,room.hp+1);msg.push('Siphon healed 1.')}
  else if(id==='lance'&&distance()<=3){loseHp(2)}
  else if(id==='hook'){if(distance()>1)room.rival-=toward;loseHp(2)}
  else return;
  if(room.enemyHp>0){
    if(distance()===1){
      room.hp-=2;msg.push('Bitten for 2.');
      if(has('spines')){room.enemyHp--;msg.push('Bristles returned 1.')}
      if(has('spill')&&!room.leaked){room.pearls.push(room.pos);room.leaked=true;msg.push('Pearl Leak shed a pearl.')}
    }else if(room.foe==='hook'&&room.turn%2===0){
      room.pos+=toward;room.hp-=2;msg.push('Hook pulled you in for 2.');
    }else if(room.foe==='sentry'&&room.pearls.includes(room.rival)&&room.enemyHp<WILD.sentry.hp){
      room.pearls.splice(room.pearls.indexOf(room.rival),1);room.enemyHp=Math.min(WILD.sentry.hp,room.enemyHp+4);msg.push('The grazer ate a pearl.');
    }else{room.rival-=toward;msg.push('The rival advanced.')}
  }
  room.message=msg.join(' ');room.turn++;
  if(room.hp<=0){run.phase='lost';note(s,actor.name+' retreated from the challenge route.')}
  else if(room.enemyHp<=0){
    if(room.foe==='sentry')run.phase='fork';
    else{
      run.phase='won';
      const protein=PROTEINS[room.foe];
      if(!has(room.foe)){actor.proteins.push({id:room.foe,source:'Recovered from '+WILD[room.foe].name});note(s,actor.name+' obtained '+protein.name+'.')}
      else{ s.food+=2;note(s,actor.name+' recovered 2 nutrients from a familiar strain.')}
    }
  }
}
function renderTrial(){
  const run=s.trial,actor=s.cells.find(c=>c.id===run.cellId),room=run.room,enemy=WILD[room.foe];
  $('trialTitle').textContent=run.phase==='fork'?'Choose a pore':enemy.name;
  $('trialStats').textContent=actor.name+' · '+Math.max(0,room.hp)+'/9 health     /     '+enemy.name+' · '+Math.max(0,room.enemyHp)+'/'+enemy.hp;
  battlePortraits=[];
  $('trialBoard').replaceChildren();
  for(let i=0;i<7;i++){
    const tile=document.createElement('div'),isPlayer=room.pos===i,isRival=room.rival===i;
    if(isPlayer||isRival){
      const cv=document.createElement('canvas');cv.width=cv.height=128;battlePortraits.push({canvas:cv,cell:isPlayer?actor:enemy});
      tile.append(cv);tile.className=isPlayer?'player':'rival';
    }
    if(room.pearls.includes(i)){const pearl=document.createElement('span');pearl.textContent='●';pearl.title='Edible pearl';tile.append(pearl)}
    tile.setAttribute('aria-label','Space '+(i+1)+(isPlayer?', '+actor.name:isRival?', '+enemy.name:'')+(room.pearls.includes(i)?', pearl':''));$('trialBoard').append(tile);
  }
  animateBattle(0);
  const actions=$('trialActions');actions.replaceChildren();
  const add=(title,fn,disabled=false)=>actions.append(button(title,fn,false,disabled));
  const end=()=>{s.trial=null;save();$('trial').close();refresh()};
  const turn=id=>{playTurn(run,actor,id);save();renderTrial()};
  $('trialMessage').textContent=room.message;
  if(run.phase==='fight'){
    const d=Math.abs(room.pos-room.rival);
    add('← Step',()=>turn('left'),room.pos===0||room.pos-1===room.rival);
    add('Step →',()=>turn('right'),room.pos===6||room.pos+1===room.rival);
    add('Bite',()=>turn('bite'),d!==1);add('Eat pearl',()=>turn('eat'),!room.pearls.includes(room.pos));
    const range={ram:1,lance:3,siphon:2,hook:6};
    for(const {id} of actor.proteins.filter(p=>PROTEINS[p.id].kind==='Active'))add(PROTEINS[id].name,()=>turn(id),d>range[id]);
    $('trialHint').textContent='Take one action per turn. '+(d===1?'The rival is close enough to bite.':room.foe==='hook'&&room.turn%2===0?'The hookworm is winding up its hook.':'The rival will approach or feed.');
  }else if(run.phase==='fork'){
    $('trialHint').textContent='Carry your health forward. Defeat a wild cell to bring its strand home.';
    for(const id of ['hook','spill'])add(WILD[id].name+' · '+PROTEINS[id].name,()=>{run.room=chamber(id,Math.min(9,room.hp+2));run.phase='fight';save();renderTrial()});
  }else{
    $('trialHint').textContent=run.phase==='lost'?'Your cell escaped back to the culture.':s.notes[0];
    add('Return to culture',end);
  }
  $('trialExit').textContent=['fight','fork'].includes(run.phase)?'Retreat':'Close';
  $('trialExit').onclick=end;
}
