// Objects have one location. Moving one between a tile and a stomach preserves
// its ID, lineage and remaining hatch time in both the room and the save file.
const nurseryWidth=5, nurserySize=20, pore=15;
const objectNames={egg:'egg',young:'hatchling',pearl:'pearl',skin:'shed skin',shell:'spined shell',strand:'Spit strand'};
const wildNames=['Mica','Pip','Fenn','Iris','Cleo','Nix','Rill','Echo'];
function startNursery(cell,practice=false){
  const seed=practice?381:Math.floor(Math.random()*99999);
  const gene=seed%2?'cilia':'lobe';
  const genome={name:wildNames[seed%wildNames.length],seed,genes:[gene],wildParents:['Egg thief','Maw scavenger'],proteins:[
    {id:'steal',locus:'body',source:'Egg thief parent'},
    {id:'reflex',locus:'head',source:'Maw scavenger parent'}
  ]};
  const player={...cell,id:'you',pos:11,hp:10,max:10,proteins:cell.proteins.map(p=>({...p}))};
  const creature=(id,name,pos,hp,genes,seed,proteins)=>({id,name,pos,hp,max:hp,genes,seed,proteins:proteins.map(id=>({id}))});
  return {cellId:cell.id,practice,turn:1,phase:'play',serial:5,history:[],actors:[
    player,creature('thief','Egg thief',8,5,['cilia'],244,['steal']),
    creature('scav','Maw scavenger',4,6,['lobe'],110,['reflex'])
  ],objects:[
    {uid:1,type:'egg',pos:12,timer:5,genome},{uid:2,type:'pearl',pos:9},
    {uid:3,type:'shell',pos:6},{uid:4,type:'skin',pos:17,scent:'Egg thief'},
    {uid:5,type:'strand',pos:10,protein:'spit',locus:'body'}
  ]};
}
function distance(a,b){return Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))}
function nearby(pos){return [pos-1,pos+1,pos-5,pos+5].filter(n=>n>=0&&n<nurserySize&&distance(pos,n)===1)}
function living(g){return g.actors.filter(a=>a.hp>0)}
function resident(g,pos){return living(g).find(a=>a.pos===pos)}
function held(g,a){return g.objects.filter(o=>o.owner===a.id).sort((a,b)=>a.order-b.order)}
function hasProtein(a,id){return a.proteins.some(p=>p.id===id)}
function stomachSize(a){return a.genes[0]==='pearl'?2:1}
function putDown(o,pos){delete o.owner;delete o.order;o.pos=pos}
function carry(g,o,a){delete o.pos;o.owner=a.id;o.order=++g.serial}
function nearestStep(g,a,target){
  const queue=[{pos:a.pos,step:null}],seen=new Set([a.pos]);
  for(const current of queue){
    if(current.pos===target)return current.step;
    for(const pos of nearby(current.pos)){
      if(seen.has(pos)||(pos!==target&&resident(g,pos)))continue;
      seen.add(pos);queue.push({pos,step:current.step??pos});
    }
  }
  return null;
}
function objectPos(g,o){return o.owner?g.actors.find(a=>a.id===o.owner).pos:o.pos}
function entry(g,msg){g.history.unshift(msg);g.history.length=Math.min(12,g.history.length)}
function wound(g,a,damage){
  if(a.hp<=0)return;
  a.hp=Math.max(0,a.hp-damage);
  if(!a.hp){
    for(const o of held(g,a))putDown(o,a.pos);
    entry(g,a.name+' burst. Its stomach emptied onto the tile.');
  }
}
function releaseYoung(g,o,pos){
  const free=[pos,...nearby(pos)].find(n=>!resident(g,n));
  if(free===undefined){putDown(o,pos);return}
  g.objects=g.objects.filter(i=>i!==o);
  g.actors.push({...o.genome,id:'young',name:o.genome.name,pos:free,hp:3,max:3});
  entry(g,o.genome.name+' emerged. It bites the nearest wild adult.');
}
function throwObject(g,o,pos,source){
  putDown(o,pos);
  const victim=resident(g,pos);
  if(victim&&victim!==source){
    if(o.type==='shell'){wound(g,victim,3);entry(g,'The shell struck '+victim.name+' for 3.')}
    else if(o.type==='egg'&&held(g,victim).length<stomachSize(victim)){
      carry(g,o,victim);entry(g,victim.name+' caught the live egg.');
    }
  }
  if(o.type==='young')releaseYoung(g,o,pos);
}
function pearl(g,pos){g.objects.push({uid:++g.serial,type:'pearl',pos})}
function bite(g,a,b){
  entry(g,a.name+' bit '+b.name+' for 2.');
  const cargo=held(g,b)[0];
  if(cargo&&hasProtein(b,'reflex')){
    entry(g,b.name+' triggered Gag Reflex.');throwObject(g,cargo,a.pos,b);
  }
  if(hasProtein(b,'spines'))wound(g,a,1);
  if(hasProtein(b,'spill')&&!b.leaked){pearl(g,b.pos);b.leaked=true}
  wound(g,b,2);
}
function eatPearl(g,a,o){
  g.objects=g.objects.filter(item=>item!==o);
  const n=hasProtein(a,'reserve')?4:2;a.hp=Math.min(a.max,a.hp+n);
  entry(g,a.name+' ate the pearl.');
}
function enemyPlan(g,a){
  const you=g.actors[0],egg=g.objects.find(o=>o.type==='egg'||o.type==='young');
  if(a.id==='young'){
    const target=living(g).filter(b=>b.id==='thief'||b.id==='scav').sort((b,c)=>distance(a.pos,b.pos)-distance(a.pos,c.pos))[0];
    return target?approach(g,a,target.pos,'bite',target):{action:'wait',label:'settle'};
  }
  if(a.id==='thief'&&egg){
    if(egg.owner===a.id)return approach(g,a,3,'guard');
    const carrier=g.actors.find(b=>b.id===egg.owner);
    if(!held(g,a).length)return approach(g,a,objectPos(g,egg),carrier?'steal':'take',carrier,egg);
  }
  if(a.id==='scav'){
    const food=g.objects.filter(o=>o.type==='pearl'&&o.pos!==undefined).sort((b,c)=>distance(a.pos,b.pos)-distance(a.pos,c.pos))[0];
    if(food)return approach(g,a,food.pos,'eat',null,food);
    const skin=g.objects.find(o=>o.type==='skin');
    if(skin&&skin.owner!==a.id){
      const carrier=g.actors.find(b=>b.id===skin.owner);
      return approach(g,a,objectPos(g,skin),carrier?'bite':'take',carrier,skin);
    }
  }
  return approach(g,a,you.pos,'bite',you);
}
function approach(g,a,pos,action,target=null,obj=null){
  if(target&&distance(a.pos,pos)===1)return {action,target,obj,label:action+' '+target.name};
  if(!target&&distance(a.pos,pos)<=(action==='guard'?0:1))return {action,obj,label:action+' '+(obj?objectNames[obj.type]:'the nest')};
  const next=nearestStep(g,a,pos);
  if(next===null||resident(g,next))return {action:'wait',label:'wait'};
  return {action:'move',next,label:'move to '+tileName(next)};
}
function actEnemy(g,a){
  const plan=enemyPlan(g,a);
  switch(plan.action){
    case 'move':a.pos=plan.next;break;
    case 'bite':bite(g,a,plan.target);break;
    case 'eat':eatPearl(g,a,plan.obj);break;
    case 'steal':case 'take':{
      const o=plan.action==='steal'?held(g,plan.target)[0]:plan.obj;
      if(o&&held(g,a).length<stomachSize(a)){
        carry(g,o,a);entry(g,a.name+' took the '+objectNames[o.type]+'.');
        if(o.type==='shell'&&a.genes[0]!=='lobe')wound(g,a,1);
      }
      break;
    }
  }
}
function tickEgg(g){
  const o=g.objects.find(o=>o.type==='egg'||o.type==='young');
  if(!o)return;
  if(o.type==='egg'){
    if(--o.timer>0)return;
    o.type='young';entry(g,o.genome.name+' hatched'+(o.owner?' inside '+g.actors.find(a=>a.id===o.owner).name:' on the floor')+'.');
  }
  if(o.owner){
    const carrier=g.actors.find(a=>a.id===o.owner);
    wound(g,carrier,1);entry(g,'The hatchling nipped its carrier for 1.');
  }
  if(!o.owner)releaseYoung(g,o,o.pos);
}
function tileName(pos){return 'ABCDE'[pos%5]+(Math.floor(pos/5)+1)}
function straight(a,b){return a%5===b%5||Math.floor(a/5)===Math.floor(b/5)}
function clearShot(g,a,b){
  if(a===b||!straight(a,b)||distance(a,b)>3)return false;
  const step=(b-a)/distance(a,b);
  for(let pos=a+step;pos!==b;pos+=step)if(resident(g,pos))return false;
  return true;
}
function nurseryOptions(g,pos){
  if(g.phase!=='play')return [];
  const a=g.actors[0],b=resident(g,pos),d=distance(a.pos,pos),bag=held(g,a);
  const opts=[],add=(id,label,item)=>opts.push({id,label,pos,uid:item?.uid});
  if(d===1&&!b)add('move','Swim here');
  if(a.genes[0]==='cilia'&&d===2&&straight(a.pos,pos)&&!resident(g,(a.pos+pos)/2)&&!b)add('move','Skim here');
  for(const o of g.objects.filter(o=>o.pos===pos&&d<=1)){
    if(o.type==='strand'){
      if(!hasProtein(a,o.protein))add('learn','Absorb '+PROTEINS[o.protein].name,o);
      continue;
    }
    if(bag.length<stomachSize(a))add('take','Swallow '+objectNames[o.type],o);
    if(o.type==='pearl')add('eat','Eat pearl',o);
  }
  if(b&&b!==a){
    if(d===1)add('bite','Bite · 2');
    if(d===1&&held(g,b).length&&bag.length<stomachSize(a)&&hasProtein(a,'steal'))add('steal','Pickpocket');
    for(const [id,range] of Object.entries({ram:1,siphon:2,lance:3,hook:8})){
      if(hasProtein(a,id)&&d<=range)add(id,PROTEINS[id].name);
    }
  }
  for(const o of bag){
    if(pos===a.pos){add('drop','Drop '+objectNames[o.type],o);if(o.type==='pearl')add('eat','Eat held pearl',o)}
    if(hasProtein(a,'spit')&&clearShot(g,a.pos,pos))add('spit','Spit '+objectNames[o.type],o);
  }
  if(a.pos===pore&&pos===pore)add('exit','Leave through pore');
  if(a.pos===pos)add('wait','Wait');
  return opts;
}
function finishNurseryTurn(g,action){
  const opt=nurseryOptions(g,action.pos).find(v=>v.id===action.id&&v.uid===action.uid);
  if(!opt)return false;
  const a=g.actors[0],b=resident(g,opt.pos),o=g.objects.find(o=>o.uid===opt.uid);
  const label=o?objectNames[o.type]:'';
  switch(opt.id){
    case 'exit':g.phase='reward';return true;
    case 'wait':entry(g,a.name+' waited.');break;
    case 'move':
      if(hasProtein(a,'trail')&&!a.moult){pearl(g,a.pos);a.moult=true;entry(g,'Moult shed a pearl.')}
      a.pos=opt.pos;break;
    case 'take':carry(g,o,a);entry(g,a.name+' swallowed the '+label+'.');if(o.type==='shell'&&a.genes[0]!=='lobe')wound(g,a,1);break;
    case 'steal':{const item=held(g,b)[0];carry(g,item,a);entry(g,'Stole the '+objectNames[item.type]+'.');if(item.type==='shell'&&a.genes[0]!=='lobe')wound(g,a,1);break}
    case 'drop':throwObject(g,o,a.pos,a);entry(g,'Released the '+label+'.');break;
    case 'spit':entry(g,'Spat the '+label+' to '+tileName(opt.pos)+'.');throwObject(g,o,opt.pos,a);break;
    case 'eat':eatPearl(g,a,o);break;
    case 'learn':a.proteins.push({id:o.protein,locus:o.locus,source:'Loose nursery strand'});g.objects=g.objects.filter(v=>v!==o);entry(g,'Spit absorbed. Aim a carried object along a row or column.');break;
    case 'bite':bite(g,a,b);break;
    case 'siphon':wound(g,b,1);a.hp=Math.min(a.max,a.hp+1);entry(g,'Siphon drained 1 health.');break;
    case 'lance':wound(g,b,2);entry(g,'Lance struck for 2.');break;
    case 'ram':case 'hook':{
      if(opt.id==='ram'){
        const next=b.pos+(b.pos-a.pos);
        const canMove=nearby(b.pos).includes(next)&&!resident(g,next);
        if(canMove)b.pos=next;
        wound(g,b,canMove?2:4);
      }else{if(distance(a.pos,b.pos)>1){const next=nearestStep(g,b,a.pos);if(next!==null&&!resident(g,next))b.pos=next}wound(g,b,2)}
      entry(g,PROTEINS[opt.id].name+' struck '+b.name+'.');break;
    }
  }
  for(const other of g.actors.slice(1)){if(a.hp>0&&other.hp>0)actEnemy(g,other)}
  if(a.hp>0)tickEgg(g);
  g.turn++;
  if(!a.hp)g.phase='lost';
  else if(g.actors.slice(1,3).every(other=>other.hp<=0))g.phase='cleared';
  return true;
}
function incubate(s){
  for(const egg of s.clutch||[]){
    egg.timer=Math.max(0,egg.timer-1);
    if(egg.timer||s.cells.length>=capacity)continue;
    const genome=egg.genome,id=s.cells.length+1;
    const name=s.cells.some(c=>c.name===genome.name)?genome.name+' '+id:genome.name;
    s.cells.push({...genome,name,id,...broodPosition(s,0,0,genome.seed),gen:1,born:s.cycle,paired:0,parents:[],harvest:{}});
    note(s,name+' hatched from the rescued wild lineage.');egg.hatched=true;
  }
  s.clutch=(s.clutch||[]).filter(egg=>!egg.hatched);
}
