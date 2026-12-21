'use strict';
const TYPES={pearl:{color:'#efc382'},cilia:{color:'#83d7cd'},lobe:{color:'#e8a19f'}};
const PROTEINS={
  recoil:{name:'Recoil',color:'#ff9b91',locus:'body',effect:'Release a tether to kick away from its anchor.'},
  hook:{name:'Harpoon',color:'#eaf1ad',kind:'Active'},
  cilia:{name:'Ciliary drive',color:'#86e9d6',locus:'body',effect:'Swim 30% faster.'},
  reach:{name:'Long filament',color:'#f5ba87',locus:'head',effect:'Fire 90 units farther.'},
  splice:{name:'Fast splice',color:'#ddaaff',locus:'head',effect:'Copy a strand in half the time.'},
  flex:{name:'Elastic sheath',color:'#f1a7af',locus:'body',effect:'Keep the tether attached 85 units farther out.'}
};
const geneIDs=['cilia','reach','splice','flex','recoil'];
const compartment=(c,record)=>record.locus||PROTEINS[record.id].locus||'head';
const swimSave='gameblob.free-swim.v1';
const radius=610;
const player={x:0,y:0,vx:0,vy:0,heading:0,angle:0,seed:39,genes:['pearl'],proteins:[{id:'hook'}]};
const donors=[
  {name:'Cirrus',id:'cilia',type:'cilia',cx:128,cy:-68,seed:272},
  {name:'Solum',id:'reach',type:'pearl',cx:-208,cy:105,seed:632},
  {name:'Vesper',id:'flex',type:'lobe',cx:240,cy:180,seed:155},
  {name:'Morrow',id:'splice',type:'cilia',cx:-145,cy:-206,seed:307}
].map(d=>({...d,x:d.cx,y:d.cy,angle:0,genes:[d.type],proteins:[{id:d.id}]}));
const acquired=new Set();
function express(id){
  if(!geneIDs.includes(id)||acquired.has(id))return;
  acquired.add(id);player.proteins.push({id});
  if(id==='cilia')player.genes.push('cilia');
  if(id==='flex')player.genes.push('lobe');
}
try{
  const stored=JSON.parse(localStorage.getItem(swimSave));
  if(Array.isArray(stored))stored.forEach(express);
}catch{}
function range(){return acquired.has('reach')?325:235}
const keys=new Set(),stick={x:0,y:0},camera={x:0,y:0};
let hook=null,clock=0,noticeUntil=0,paused=false;
function message(text,duration=2.2){document.getElementById('readout').textContent=text;noticeUntil=clock+duration}
function geneHUD(){
  const group=document.getElementById('genes');group.replaceChildren();
  document.getElementById('geneCount').textContent=acquired.size+' OF 5 GENES';
  for(const id of geneIDs){
    const el=document.createElement('span');el.className=acquired.has(id)?'gene on':'gene';
    el.textContent=PROTEINS[id].name;el.style.setProperty('--hue',PROTEINS[id].color);el.title=PROTEINS[id].effect;group.append(el);
  }
}
function awardGene(id){
  express(id);geneHUD();
  try{localStorage.setItem(swimSave,JSON.stringify([...acquired]));return true}catch{return false}
}
function fire(dx,dy){
  if(paused)return;
  if(hook){releaseHarpoon();return}
  const length=Math.hypot(dx,dy);if(length<1e-5)return;
  const ux=dx/length,uy=dy/length;
  hook={x:player.x,y:player.y,ux,uy,travel:0,progress:0,donor:null};
  message('Harpoon away',.5);
}
function hitTime(ax,ay,bx,by,target){
  // Sweep the shot through both ellipses of the rendered head and body.
  const cs=Math.cos(target.angle),sn=Math.sin(target.angle),scale=(target.size||84)/120;
  const dx=bx-ax,dy=by-ay,tx=ax-target.x,ty=ay-target.y;
  let first=Infinity;
  for(const part of Object.values(anatomy(target))){
    const rx=part.rx*scale+3,ry=part.ry*scale+3;
    const ox=(cs*tx+sn*ty-part.x*scale)/rx,oy=(-sn*tx+cs*ty-part.y*scale)/ry;
    const vx=(cs*dx+sn*dy)/rx,vy=(-sn*dx+cs*dy)/ry;
    const aa=vx*vx+vy*vy,bb=ox*vx+oy*vy,cc=ox*ox+oy*oy-1;
    if(cc<=0)return 0;
    const disc=bb*bb-aa*cc;
    if(disc<0||aa===0)continue;
    const time=(-bb-Math.sqrt(disc))/aa;
    if(time>=0&&time<=1)first=Math.min(first,time);
  }
  return first;
}
function stepHook(dt){
  if(!hook)return;
  if(!hook.donor){
    const step=Math.min(440*dt,range()-hook.travel);
    const bx=hook.x+step*hook.ux,by=hook.y+step*hook.uy;
    let hit=null,first=Infinity;
    for(const d of (outside()?[warden]:donors)){const t=hitTime(hook.x,hook.y,bx,by,d);if(t<first){first=t;hit=d}}
    hook.x=bx;hook.y=by;hook.travel+=step;
    if(hit){
      hook.donor=hit;
      if(hit===warden){
        if(!fighting)beginFight();
        else message('Enemy linked · hold to strip or pulse at half charge',2);
      }else message(acquired.has(hit.id)?'Anchor linked · reel toward '+hit.name:'Linked to '+hit.name+' · stay close',3);
    }else if(hook.travel>=range()){hook=null;message('Missed · swim closer and try again')}
    return;
  }
  const d=hook.donor,limit=range()+40+(acquired.has('flex')?85:0);
  if(Math.hypot(player.x-d.x,player.y-d.y)>limit){hook=null;message('Tether snapped');return}
  if(d!==warden&&acquired.has(d.id))return;
  hook.progress+=dt/(acquired.has('splice')?1.15:2.3);
  if(hook.progress>=1){
    if(d===warden){hook.progress=0;drainEnemy();return}
    const saved=awardGene(d.id);hook=null;
    message(PROTEINS[d.id].name+' acquired · '+PROTEINS[d.id].effect+(saved?'':' (session only)'),3.5);
  }
}
function update(dt){
  clock+=dt;
  let dx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+stick.x;
  let dy=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+stick.y;
  const magnitude=Math.hypot(dx,dy),speed=acquired.has('cilia')?158:122;
  if(magnitude>1){dx/=magnitude;dy/=magnitude}
  if(magnitude>.05)player.heading=Math.atan2(dy,dx)+Math.PI/2;
  const drag=1-Math.exp(-dt*7);
  player.vx+=(dx*speed-player.vx)*drag;player.vy+=(dy*speed-player.vy)*drag;
  const oldX=player.x,oldY=player.y;
  const burst=Math.min(dt,reelTime);reelTime-=burst;
  player.x+=player.vx*dt+reelX*burst;player.y+=player.vy*dt+reelY*burst;
  constrainSwim(oldX,oldY);
  player.angle+=Math.atan2(Math.sin(player.heading-player.angle),Math.cos(player.heading-player.angle))*drag;
  for(const d of donors){
    const t=clock*.32+d.seed;
    d.x=d.cx+Math.sin(t)*29+Math.sin(t*.44)*11;d.y=d.cy+Math.cos(t*.79)*24;
    d.angle=.42*Math.sin(t*.68)+.20*Math.cos(t*.31);
  }
  stepOuter(dt);stepHook(dt);
  camera.x+=(player.x-camera.x)*(1-Math.exp(-5*dt));camera.y+=(player.y-camera.y)*(1-Math.exp(-5*dt));
  if(clock>=noticeUntil&&document.getElementById('readout').textContent)document.getElementById('readout').textContent='';
}
