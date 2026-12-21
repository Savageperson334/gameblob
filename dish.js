'use strict';
const canvas=document.getElementById('pond'),ctx=canvas.getContext('2d');
const guide=document.getElementById('manual'),pad=document.getElementById('stick');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let width=1,height=1,zoom=1,pointer=null,stickId=null,frameTime=null;
const random=rng(7243),tau=Math.PI*2;
const motes=Array.from({length:230},()=>({x:(random()-.5)*1750,y:(random()-.5)*1500,r:.5+random()**2*3.4,a:random()*tau}));
const fibres=Array.from({length:75},()=>({x:(random()-.5)*1600,y:(random()-.5)*1450,r:random()*tau,len:5+random()*19}));
const pattern=ctx.createPattern(grit,'repeat');
function resize(){
  const bounds=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  width=bounds.width;height=bounds.height;zoom=Math.max(.82,Math.min(1.6,Math.min(width/465,height/330)));
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
}
new ResizeObserver(resize).observe(canvas);resize();
function toWorld(x,y){return {x:camera.x+(x-width/2)/zoom,y:camera.y+(y-height/2)/zoom}}
function fromEvent(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function liquid(p,t){
  p.fillStyle='#091411';p.fillRect(0,0,width,height);
  p.translate(width/2-camera.x*zoom,height/2-camera.y*zoom);p.scale(zoom,zoom);
  const liquid=p.createRadialGradient(-95,-125,15,0,0,radius);
  liquid.addColorStop(0,'#2a4036');liquid.addColorStop(.48,'#1c332d');liquid.addColorStop(.88,'#132824');liquid.addColorStop(1,'#334536');
  p.beginPath();p.arc(0,0,radius,0,tau);p.fillStyle=liquid;p.fill();p.lineWidth=3;p.strokeStyle='#92a77eaa';p.stroke();p.clip();
  p.beginPath();p.arc(0,0,radius-6,0,tau);p.lineWidth=1;p.strokeStyle='#bac4a158';p.stroke();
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
function guidance(p){
  const missing=donors.filter(d=>!acquired.has(d.id));
  if(!missing.length)return;
  const near=missing.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)<Math.hypot(b.x-player.x,b.y-player.y)?a:b);
  const dx=(near.x-camera.x)*zoom,dy=(near.y-camera.y)*zoom;
  if(Math.abs(dx)<width/2-34&&Math.abs(dy)<height/2-45)return;
  const scale=Math.min((width/2-28)/Math.max(1,Math.abs(dx)),(height/2-42)/Math.max(1,Math.abs(dy)));
  p.save();p.translate(width/2+dx*scale,height/2+dy*scale);p.rotate(Math.atan2(dy,dx));
  p.strokeStyle=PROTEINS[near.id].color;p.lineWidth=2;p.beginPath();p.moveTo(-5,-5);p.lineTo(2,0);p.lineTo(-5,5);p.stroke();p.restore();
}
function draw(){
  const t=reduced.matches?0:clock;
  ctx.save();liquid(ctx,t);
  if(pointer&&!hook&&!paused){
    const aim=toWorld(pointer.x,pointer.y),dx=aim.x-player.x,dy=aim.y-player.y,length=Math.hypot(dx,dy);
    if(length>1){
      const reach=Math.min(range(),length);
      ctx.beginPath();ctx.setLineDash([2,6]);ctx.moveTo(player.x,player.y);ctx.lineTo(player.x+dx/length*reach,player.y+dy/length*reach);ctx.strokeStyle='#d6dea04a';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);
    }
  }
  for(const donor of donors)cellSprite(ctx,donor,false,t*1000);
  tether(ctx);cellSprite(ctx,player,true,t*1000);
  ctx.restore();guidance(ctx);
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
geneHUD();message(acquired.size===4?'All four donor genes expressed':'Hook a donor and stay close to copy its gene.',5);
requestAnimationFrame(frame);
