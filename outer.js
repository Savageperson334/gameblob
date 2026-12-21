'use strict';
// The east pore is a physical opening in the circular host membrane.
const poreAngle=.145,outerRadius=1270;
const warden={id:'recoil',name:'Spinejaw',x:940,y:0,angle:Math.PI/2,seed:921,genes:['lobe','cilia'],
  proteins:[{id:'recoil'}],size:116,hp:4,phase:'idle',timer:0,dx:0,dy:0};
let fighting=false,integrity=3,reelTime=0,reelX=0,reelY=0,wasOutside=false;
function atPore(x,y){return Math.abs(Math.atan2(y,x))<poreAngle}
function constrainSwim(oldX,oldY){
  const before=Math.hypot(oldX,oldY),d=Math.hypot(player.x,player.y);
  let bound=d;
  if(!atPore(player.x,player.y)){
    if(before<=radius&&d>radius-24)bound=radius-24;
    if(before>radius&&d<radius+24)bound=radius+24;
  }
  bound=Math.min(bound,outerRadius-32);
  if(d&&bound!==d){player.x*=bound/d;player.y*=bound/d}
}
function outside(){return Math.hypot(player.x,player.y)>radius}
function beginFight(){
  fighting=true;integrity=3;warden.hp=4;warden.phase='stalk';warden.timer=1.35;
  message('Spinejaw awakened · dodge its marked charge',2.5);
}
function endFight(result){
  fighting=false;hook=null;reelTime=0;warden.phase='idle';warden.hp=4;
  if(result==='lost'){
    player.x=radius-100;player.y=0;player.vx=player.vy=0;
    camera.x=player.x;camera.y=player.y;wasOutside=false;
    message('Membrane ruptured · recovered inside the host',3);
  }else if(result==='retreat'){message('Escaped into the host',2.5)}
  else{
    const fresh=!acquired.has('recoil');awardGene('recoil');
    message(fresh?'Spinejaw defeated · Recoil strand acquired':'Spinejaw defeated',3);
  }
}
function drainEnemy(){
  if(!fighting)return;
  if(--warden.hp===0){endFight('won');return}
  warden.phase='stunned';warden.timer=.85;
  message('Strand stripped · Spinejaw stunned',1.1);
}
function releaseHarpoon(){
  if(hook?.donor&&acquired.has('recoil')){
    const dx=player.x-hook.donor.x,dy=player.y-hook.donor.y,length=Math.hypot(dx,dy)||1;
    reelTime=.17;reelX=350*dx/length;reelY=350*dy/length;
  }
  hook=null;message('Harpoon released');
}
function useLink(){
  if(paused||!hook?.donor)return;
  const d=hook.donor;
  if(d===warden){
    if(hook.progress<.5){message('Pulse charging · hold the link',.8);return}
    hook=null;drainEnemy();return;
  }
  const dx=d.x-player.x,dy=d.y-player.y,dist=Math.hypot(dx,dy)||1;
  reelTime=Math.min(.23,Math.max(0,dist-42)/500);reelX=dx/dist*500;reelY=dy/dist*500;
  message('Reeling toward '+d.name,.9);
}
function stepOuter(dt){
  const out=outside();
  if(out!==wasOutside){
    wasOutside=out;
    if(fighting&&!out){endFight('retreat');return}
    message(out?'Outer fluid · hook Spinejaw to challenge it':'Back inside the host',2.5);
  }
  if(!fighting){
    warden.x=940+24*Math.sin(clock*.38);warden.y=42*Math.sin(clock*.3);warden.angle=-Math.PI/2+.22*Math.sin(clock*.5);
    return;
  }
  const dx=player.x-warden.x,dy=player.y-warden.y,dist=Math.hypot(dx,dy)||1;
  warden.timer-=dt;
  switch(warden.phase){
    case 'stalk':
      warden.angle=Math.atan2(dy,dx)+Math.PI/2;
      if(dist>104){warden.x+=dx/dist*69*dt;warden.y+=dy/dist*69*dt}
      if(warden.timer<=0&&dist<330){
        warden.dx=dx/dist;warden.dy=dy/dist;warden.phase='windup';warden.timer=.82;
      }
      break;
    case 'windup':
      if(warden.timer<=0){warden.phase='charge';warden.timer=.53;warden.hit=false}
      break;
    case 'charge':
      warden.x+=warden.dx*400*dt;warden.y+=warden.dy*400*dt;
      if(!warden.hit&&Math.hypot(player.x-warden.x,player.y-warden.y)<42){
        warden.hit=true;integrity--;message('Charge hit · '+integrity+' membrane left',1.6);
        if(!integrity){endFight('lost');return}
      }
      if(warden.timer<=0){warden.phase='recover';warden.timer=.8}
      break;
    default:
      if(warden.timer<=0){warden.phase='stalk';warden.timer=.65}
  }
  const r=Math.hypot(warden.x,warden.y)||1;
  const limited=Math.max(radius+58,Math.min(outerRadius-58,r));warden.x*=limited/r;warden.y*=limited/r;
}
