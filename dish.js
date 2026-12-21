'use strict';
const canvas=document.getElementById('pond'),ctx=canvas.getContext('2d');
const guide=document.getElementById('manual'),pad=document.getElementById('stick');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let viewScale=1,baseZoom=1,width=1,height=1,zoom=1,pointer=null,stickId=null,frameTime=null;
const random=rng(7243),tau=Math.PI*2;
const motes=Array.from({length:230},()=>({x:(random()-.5)*1750,y:(random()-.5)*1500,r:.5+random()**2*3.4,a:random()*tau}));
const fibres=Array.from({length:75},()=>({x:(random()-.5)*1600,y:(random()-.5)*1450,r:random()*tau,len:5+random()*19}));
const pattern=ctx.createPattern(grit,'repeat');
function resize(){
  const bounds=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  width=bounds.width;height=bounds.height;baseZoom=Math.max(.82,Math.min(1.6,Math.min(width/465,height/330)));
  zoom=baseZoom*viewScale;
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(resize).observe(canvas);resize();
function adjustZoom(factor){
  viewScale=Math.min(2.75,Math.max(.3,viewScale*factor));
  zoom=baseZoom*viewScale;
  document.getElementById('magnification').value=Math.round(viewScale*100)+'%';
}
canvas.addEventListener('wheel',e=>{
  if(paused)return;
  e.preventDefault();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  adjustZoom(Math.exp(-Math.max(-320,Math.min(320,delta))*.0016));
},{passive:false});
document.getElementById('zoomIn').onclick=()=>adjustZoom(1.25);
document.getElementById('zoomOut').onclick=()=>adjustZoom(.8);
document.getElementById('linkAction').onclick=()=>{useLink();canvas.focus({preventScroll:true})};
function toWorld(x,y){return {x:camera.x+(x-width/2)/zoom,y:camera.y+(y-height/2)/zoom}}
function fromEvent(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function liquid(p,t){
  p.fillStyle='#091411';p.fillRect(0,0,width,height);
  p.translate(width/2-camera.x*zoom,height/2-camera.y*zoom);p.scale(zoom,zoom);
  const outer=p.createRadialGradient(100,0,380,0,0,outerRadius);
  outer.addColorStop(0,'#16232c');outer.addColorStop(.68,'#233241');outer.addColorStop(1,'#17222e');
  p.beginPath();p.arc(0,0,outerRadius,0,tau);p.fillStyle=outer;p.fill();
  p.lineWidth=2;p.strokeStyle='#647889';p.stroke();
  p.save();p.clip();p.fillStyle=pattern;p.fillRect(-outerRadius,-outerRadius,outerRadius*2,outerRadius*2);
  for(let i=0;i<96;i++){
    const angle=i*2.39996,r=radius+30+(i*251.6)%(outerRadius-radius-50);
    const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
    oval(p,x,y,3+i%13,2+i%5,angle,'#91aac313','#bfd6df36');
  }
  p.restore();
  const liquid=p.createRadialGradient(-95,-125,15,0,0,radius);
  liquid.addColorStop(0,'#2a4036');liquid.addColorStop(.48,'#1c332d');liquid.addColorStop(.88,'#132824');liquid.addColorStop(1,'#334536');
  p.beginPath();p.arc(0,0,radius,0,tau);p.fillStyle=liquid;p.fill();p.clip();
  p.beginPath();p.arc(0,0,radius-1,poreAngle,tau-poreAngle);p.lineWidth=4;p.strokeStyle='#92a77eaa';p.stroke();
  p.beginPath();p.arc(0,0,radius-6,poreAngle,tau-poreAngle);p.lineWidth=1;p.strokeStyle='#bac4a158';p.stroke();
  p.fillStyle=pattern;p.fillRect(-radius,-radius,2*radius,2*radius);
  for(const f of fibres){
    p.save();p.translate(f.x,f.y);p.rotate(f.r);p.strokeStyle='#a5b99c22';p.lineWidth=.8;
    p.beginPath();p.moveTo(-f.len/2,0);p.bezierCurveTo(-f.len*.24,5,f.len*.21,-4,f.len*.5,1);p.stroke();p.restore();
  }
  for(const m of motes){
    const x=m.x+Math.sin(t*.19+m.a)*6,y=m.y+Math.cos(t*.14+m.a)*4;
    oval(p,x,y,m.r,m.r*.71,m.a,m.r>2?'#a7b29511':'#d4d9ad4a',m.r>2?'#b5c6a22e':null);
  }
}
function cellSprite(p,c,isYou,t){
  const angle=c.angle+(reduced.matches?0:.025*Math.sin(clock*2.2+c.seed));
  const size=isYou?94:84;
  p.save();p.translate(c.x,c.y);p.rotate(angle);drawSpec(p,c,0,0,size,t);p.restore();
  p.textAlign='center';p.font='bold 9px monospace';p.fillStyle=isYou?'#e4edba':'#d7ddce';
  if(isYou){p.fillText('YOU',c.x,c.y+size*.50);return}
  p.font='13px Georgia';p.fillText(c.name,c.x,c.y+50);
  p.font='9px monospace';p.fillStyle=acquired.has(c.id)?'#b4c2ad':PROTEINS[c.id].color;
  p.fillText((acquired.has(c.id)?'✓ ':'')+PROTEINS[c.id].name,c.x,c.y+62);
}
function tether(p){
  if(!hook)return;
  const d=hook.donor,end=d||hook,mx=player.x+(end.x-player.x)*.5,my=player.y+(end.y-player.y)*.5;
  const slack=d?Math.min(14,Math.max(1,17-Math.hypot(end.x-player.x,end.y-player.y)*.05)):0;
  const hue=d?PROTEINS[d.id].color:'#d7e89c';
  p.lineCap='round';p.lineWidth=2.4;p.strokeStyle=hue;
  p.beginPath();p.moveTo(player.x,player.y);p.quadraticCurveTo(mx,my+slack,end.x,end.y);p.stroke();
  if(d){
    const k=1-Math.min(1,hook.progress),x=player.x+(end.x-player.x)*k,y=player.y+(end.y-player.y)*k+2*(1-k)*k*slack;
    p.beginPath();for(let j=0;j<15;j++){const xx=x+j-7,yy=y+Math.sin(j*.63+clock*5)*2.7;if(j===0)p.moveTo(xx,yy);else p.lineTo(xx,yy)}p.lineWidth=3.8;p.stroke();
    p.beginPath();p.arc(d.x,d.y,38,-Math.PI/2,-Math.PI/2+tau*(1-k));p.lineWidth=1.8;p.stroke();
  }else{
    p.save();p.translate(end.x,end.y);p.rotate(Math.atan2(hook.uy,hook.ux));p.fillStyle=hue;p.beginPath();p.moveTo(5,0);p.lineTo(-6,-4);p.lineTo(-3,0);p.lineTo(-6,4);p.fill();p.restore();
  }
}
function landmarks(p){
  p.textAlign='center';
  for(const side of [-1,1]){
    const x=radius*Math.cos(poreAngle),y=side*radius*Math.sin(poreAngle);
    oval(p,x,y,9,5,side*.75,'#b8d7a4','#eef3c6');
  }
  p.font='11px monospace';p.fillStyle='#d5e6bd';p.fillText('MEMBRANE PORE',radius,-44);
  p.fillText('›  ›  ›',radius,4);
  const e=warden;
  if(e.phase==='windup'||e.phase==='charge'){
    p.save();p.translate(e.x,e.y);p.rotate(Math.atan2(e.dy,e.dx));
    p.fillStyle='#f3726940';p.fillRect(0,-18,215,36);
    p.strokeStyle='#ffc7a8';p.setLineDash([9,6]);p.beginPath();p.moveTo(16,0);p.lineTo(215,0);p.stroke();p.restore();
  }
  p.save();p.translate(e.x,e.y);p.rotate(e.angle);
  for(let i=0;i<9;i++){
    const a=i*tau/9,r=32;
    p.beginPath();p.moveTo(Math.cos(a-.16)*r,Math.sin(a-.16)*r);
    p.lineTo(Math.cos(a)*(r+14),Math.sin(a)*(r+14));
    p.lineTo(Math.cos(a+.16)*r,Math.sin(a+.16)*r);p.fillStyle='#d69384';p.fill();
  }
  drawSpec(p,e,0,0,e.size,clock*1000);p.restore();
  p.font='16px Georgia';p.fillStyle='#f3c5b0';p.fillText(e.name,e.x,e.y+65);
  p.font='10px monospace';p.fillText(fighting?e.phase.toUpperCase():'HOOK TO CHALLENGE',e.x,e.y+80);
}
function guidance(p){
  const out=outside(),goal=out?warden:{x:radius,y:0},label=out?'Spinejaw':'Membrane pore';
  const dx=(goal.x-camera.x)*zoom,dy=(goal.y-camera.y)*zoom;
  if(Math.abs(dx)<width/2-42&&Math.abs(dy)<height/2-60)return;
  const scale=Math.min((width/2-24)/Math.max(1,Math.abs(dx)),(height/2-62)/Math.max(1,Math.abs(dy)));
  const x=width/2+dx*scale,y=height/2+dy*scale;
  p.save();p.translate(x,y);p.rotate(Math.atan2(dy,dx));p.strokeStyle=out?'#e8a19f':'#c4d9a4';
  p.lineWidth=2;p.beginPath();p.moveTo(-5,-5);p.lineTo(2,0);p.lineTo(-5,5);p.stroke();p.restore();
  p.fillStyle=out?'#e8a19f':'#c4d9a4';p.textAlign=x>width/2?'right':'left';p.font='11px monospace';p.fillText(label,x+(x>width/2?-10:10),y+4);
}
const region=document.getElementById('region'),fightHud=document.getElementById('fightHud'),linkAction=document.getElementById('linkAction');
function statusHUD(){
  const location=outside()?'OUTER FLUID':'HOST CELL';
  if(region.textContent!==location)region.textContent=location;
  fightHud.hidden=!fighting;
  const health='YOU '+integrity+'/3  ·  SPINEJAW '+warden.hp+'/4';
  if(fighting&&fightHud.textContent!==health)fightHud.textContent=health;
  linkAction.hidden=!hook?.donor;
  if(!linkAction.hidden){
    const enemy=hook.donor===warden;
    const label=enemy?(hook.progress>=.5?'Pulse':'Charging…'):'Reel in';
    linkAction.disabled=enemy&&hook.progress<.5;
    if(linkAction.textContent!==label)linkAction.textContent=label;
  }
}
function draw(){
  const t=reduced.matches?0:clock;
  ctx.save();liquid(ctx,t);ctx.restore();
  ctx.save();ctx.translate(width/2-camera.x*zoom,height/2-camera.y*zoom);ctx.scale(zoom,zoom);landmarks(ctx);
  if(pointer&&!hook&&!paused){
    const aim=toWorld(pointer.x,pointer.y),dx=aim.x-player.x,dy=aim.y-player.y,length=Math.hypot(dx,dy);
    if(length>1){
      const reach=Math.min(range(),length);
      ctx.beginPath();ctx.setLineDash([2,6]);ctx.moveTo(player.x,player.y);ctx.lineTo(player.x+dx/length*reach,player.y+dy/length*reach);ctx.strokeStyle='#d6dea04a';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);
    }
  }
  for(const donor of donors)cellSprite(ctx,donor,false,t*1000);
  tether(ctx);cellSprite(ctx,player,true,t*1000);
  ctx.restore();guidance(ctx);statusHUD();
}
function frame(time){
  const dt=frameTime===null?0:Math.min((time-frameTime)/1000,.05);frameTime=time;
  if(!paused&&!document.hidden)update(dt);draw();requestAnimationFrame(frame);
}
const movement=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
function releaseStick(){stickId=null;stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
function clearInput(){keys.clear();releaseStick();pointer=null;frameTime=null}
function openGuide(){clearInput();paused=true;guide.showModal()}
document.getElementById('guide').onclick=openGuide;
document.getElementById('resume').onclick=()=>guide.close();
guide.onclose=()=>{paused=false;clearInput();canvas.focus({preventScroll:true})};
for(const id of geneIDs){
  const text=document.createElement('p'),name=document.createElement('b');
  name.textContent=PROTEINS[id].name+' · ';name.style.color=PROTEINS[id].color;text.append(name,PROTEINS[id].effect);document.getElementById('geneGuide').append(text);
}
window.addEventListener('keydown',e=>{
  if(paused||e.ctrlKey||e.altKey||e.metaKey)return;
  if(movement.includes(e.code)){e.preventDefault();keys.add(e.code)}
  else if(e.code==='KeyE'&&!e.repeat){e.preventDefault();useLink()}
  else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();
    if(!e.repeat){
      const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const y=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      fire(x||y?x:Math.sin(player.heading),x||y?y:-Math.cos(player.heading));
    }
  }else if(e.key==='?'||e.key==='Escape'){e.preventDefault();openGuide()}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);
canvas.onpointermove=e=>{if(e.pointerType==='mouse')pointer=fromEvent(e)};
canvas.onpointerleave=()=>{pointer=null};
canvas.onpointerdown=e=>{
  if(e.button!==0||paused)return;
  canvas.focus({preventScroll:true});const pos=fromEvent(e),aim=toWorld(pos.x,pos.y);
  fire(aim.x-player.x,aim.y-player.y);
};
function steer(e){
  const r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
  const scale=1/Math.max(29,Math.hypot(dx,dy));stick.x=dx*scale;stick.y=dy*scale;
  pad.firstElementChild.style.transform='translate('+stick.x*26+'px,'+stick.y*26+'px)';
}
pad.onpointerdown=e=>{if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;pad.setPointerCapture(stickId);steer(e)};
pad.onpointermove=e=>{if(e.pointerId===stickId)steer(e)};
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stickId)releaseStick()};
geneHUD();message(acquired.size===5?'All five genes expressed':'Copy donor genes or swim east to the membrane pore.',5);
requestAnimationFrame(frame);
