'use strict';
const $=id=>document.getElementById(id), dish=$('dish'), saveKey='gameblob.culture.v1';
let s=newCulture(), storageOK=true;
try{const saved=JSON.parse(localStorage.getItem(saveKey));if(saved?.cells?.some(c=>c.id===saved.focus))s=saved}catch{}
s.cells.forEach(giveStarterProteins);
let inspectedProtein=null,portraitCanvas=null;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const cell=()=>s.cells.find(c=>c.id===s.focus);
let mode='map', pairing=null, cam={x:0,y:0,z:1},swim={x:0,y:0},target=null,roomNodes=[],last=0;
function save(){try{localStorage.setItem(saveKey,JSON.stringify(s))}catch{storageOK=false}}
function portrait(cv,c,large=false,time=0){
  const [p,w,h]=prepareCanvas(cv);drawSpec(p,c,w/2,h/2,large?Math.min(h*1.1,w*1.14):h*1.1,time,large?inspectedProtein:null);
}
function button(label,fn,primary=false,disabled=false){
  const el=document.createElement('button');el.textContent=label;el.disabled=disabled;if(primary)el.className='primary';el.onclick=fn;return el;
}
function refresh(){
  const c=cell(),isRoom=mode==='room';
  $('cycle').textContent=String(s.cycle).padStart(3,'0');
  $('scopeInfo').textContent=isRoom?'INTERIOR':'TOP VIEW';
  $('viewname').textContent=isRoom?c.name+' · Feeding room':'Brood chamber';
  $('hint').textContent=isRoom?'Tap an organelle to swim and harvest':pairing?'Select a second mature cell':'Drag to pan · Tap a cell to inspect';
  $('legend').hidden=isRoom;$('back').hidden=!isRoom;document.querySelector('.tools').hidden=isRoom;
  $('scale').textContent=isRoom?'ROOM VIEW':Math.round(cam.z*100)+'%';
  $('count').textContent=s.cells.length+' / '+capacity+' CELLS'+(s.clutch?.length?' · '+s.clutch.map(o=>o.genome.name+' hatches in '+o.timer+' cycles').join(', '):'');
  const ins=$('inspector');ins.replaceChildren();
  // Names and traits come from the local culture, so insert their text through DOM APIs.
  ins.innerHTML='<div class="portrait"><canvas></canvas></div><div class="kicker"></div><div class="namebar"><h2></h2></div><div class="sub"></div><div class="traits"></div><div class="proteins"><div class="strandList"></div><p class="strandDetail" aria-live="polite"></p></div><div class="metrics"><small>CULTURE NUTRIENTS</small><strong></strong></div><div class="buttons"></div>';
  ins.querySelector('.kicker').textContent='SPECIMEN '+String(c.id).padStart(3,'0')+'   /   GEN '+String(c.gen).padStart(2,'0');
  ins.querySelector('h2').textContent=c.name;
  const lineage=c.wildParents?.join(' × ')||c.parents.map(id=>s.cells.find(v=>v.id===id).name).join(' × ');
  ins.querySelector('.sub').textContent=CELL_CLASSES[c.genes[0]].name+' · '+(lineage||'Founder lineage')+' · '+(mature(s,c)?'Mature':'Juvenile');
  for(const g of c.genes){const tag=document.createElement('span');tag.className='gene';tag.textContent=TYPES[g].label;tag.style.color=TYPES[g].color;ins.querySelector('.traits').append(tag)}
  const strands=ins.querySelector('.strandList'),detail=ins.querySelector('.strandDetail');
  function inspect(id){
    inspectedProtein=id;
    for(const item of strands.children)item.setAttribute('aria-pressed',String(item.dataset.id===id));
    const protein=PROTEINS[id],record=c.proteins.find(p=>p.id===id);
    detail.textContent=protein?protein.description+' '+compartment(c,record)+' strand · '+record.source+'.':'Select a strand to inspect its ability.';
  }
  for(const {id} of c.proteins){
    const protein=PROTEINS[id],el=button(protein.name,()=>inspect(inspectedProtein===id?null:id));
    el.dataset.id=id;el.style.setProperty('--strand',protein.color);
    const kind=document.createElement('small');kind.textContent=protein.kind;el.prepend(kind);strands.append(el);
  }
  inspect(c.proteins.some(p=>p.id===inspectedProtein)?inspectedProtein:null);
  ins.querySelector('.metrics strong').textContent=s.food;
  const actions=ins.querySelector('.buttons'),msg=t=>{const p=document.createElement('p');p.textContent=t;actions.append(p)};
  if(isRoom){
    const nodes=organs(c),remaining=nodes.filter(n=>c.harvest[n.key]!==s.cycle);
    msg(remaining.length+' of '+nodes.length+' organelles ready.');actions.append(button('Leave room',leaveRoom,true));
  }else if(pairing){
    const a=s.cells.find(v=>v.id===pairing),ok=allowed(s,a,c)&&s.food>=3;
    msg(a.id===c.id?'Choose a mate for '+a.name+' from the dish or register.':!ready(s,c)?c.name+' can’t breed this cycle.':a.name+' × '+c.name);
    actions.append(button('Breed pair · 3 nutrients',()=>{
      if(s.food<3||!allowed(s,a,c))return;
      const child=breed(s,a,c);s.food-=3;pairing=null;select(child,true);
    },true,!ok),button('Cancel pairing',()=>{pairing=null;refresh()}));
  }else{
    actions.append(button(s.nursery?'Resume egg nursery':'Enter egg nursery',()=>openNursery(false),true),button('Practice room',()=>openNursery(true)));
    actions.append(button(s.trial?'Resume challenge route':'Take challenge route',openTrial));
    actions.append(button('Visit feeding room  ↗',()=>{mode='room';swim={x:0,y:0};target=null;refresh()}));
    const label=s.cells.length>=capacity?'Culture at capacity':!mature(s,c)?'Matures in '+(2-(s.cycle-c.born))+' cycles':c.paired===s.cycle?'Paired this cycle':s.food<3?'Pairing needs 3 nutrients':'Pair this cell · 3 nutrients';
    actions.append(button(label,()=>{pairing=c.id;refresh()},false,!ready(s,c)||s.food<3||s.cells.length>=capacity));
  }
  const reg=$('register'),offset=reg.scrollLeft;reg.replaceChildren();
  for(const v of s.cells){
    const el=button('',()=>select(v,true));el.className='spec';el.setAttribute('aria-pressed',v.id===c.id);
    const cv=document.createElement('canvas'),txt=document.createElement('span'),nm=document.createElement('strong'),gen=document.createElement('small');
    nm.textContent=v.name;gen.textContent='GEN '+String(v.gen).padStart(2,'0');txt.append(nm,gen);el.append(cv,txt);reg.append(el);portrait(cv,v);
  }
  reg.scrollLeft=offset;portraitCanvas=ins.querySelector('.portrait canvas');portrait(portraitCanvas,c,true);
  $('events').replaceChildren(...s.notes.slice(0,4).map(t=>{const li=document.createElement('li');li.textContent=t;return li}));
  if(!storageOK)$('hint').textContent+=' · Saving unavailable';
}
function select(v,center){if(s.focus!==v.id)inspectedProtein=null;s.focus=v.id;mode='map';target=null;if(center&&cam.z>1){cam.x=v.x;cam.y=v.y}save();refresh()}
function leaveRoom(){mode='map';target=null;cam.x=0;cam.y=0;cam.z=1;refresh()}
$('advance').onclick=()=>{cycle(s);pairing=null;target=null;save();refresh()};
$('back').onclick=leaveRoom;
$('help').onclick=()=>$('guide').showModal();$('closeGuide').onclick=()=>$('guide').close();
function zoom(mult){cam.z=Math.min(2.4,Math.max(.38,cam.z*mult));$('scale').textContent=Math.round(cam.z*100)+'%'}
$('plus').onclick=()=>zoom(1.25);$('minus').onclick=()=>zoom(.8);$('home').onclick=()=>{cam.x=0;cam.y=0;cam.z=1;zoom(1)};
function nursery(w,h){
  const rx=Math.max(440,...s.cells.map(c=>Math.abs(c.x)+92));
  const ry=Math.max(330,...s.cells.map(c=>Math.abs(c.y)+98));
  const extent=Math.max(1,...s.cells.map(c=>Math.hypot((Math.abs(c.x)+54)/rx,(Math.abs(c.y)+66)/ry)));
  const scale=Math.min((w-14)/(2*rx*extent),(h-18)/(2*ry*extent));
  return {rx:rx*extent,ry:ry*extent,scale:scale*cam.z};
}
const mapScale=w=>nursery(w,dish.clientHeight).scale;
function backdrop(p,w,h,time){
  const gradient=p.createRadialGradient(w*.48,h*.46,3,w*.46,h*.5,Math.max(w*.63,h*.75));gradient.addColorStop(0,'#2c362b');gradient.addColorStop(.71,'#18211c');gradient.addColorStop(1,'#111812');
  p.fillStyle=gradient;p.fillRect(0,0,w,h);
  p.save();const x=mode==='map'?(-cam.x*.18)%256:0,y=mode==='map'?(-cam.y*.18)%256:0;
  p.translate(x,y);p.fillStyle=p.createPattern(grit,'repeat');p.fillRect(-256,-256,w+512,h+512);p.restore();
  // Suspended specks move slowly in the culture medium.
  for(let i=0;i<35;i++){
    const x=((i*197.73+time*.003*(1+i%3)-cam.x*.23)%w+w)%w,y=((i*127.1+Math.sin(time*.00035+i)*5-cam.y*.23)%h+h)%h;
    oval(p,x,y,.65+i%2,.65,0,'#d5dfa74a');
  }
}
function map(p,w,h,t){
  const {rx,ry,scale:z}=nursery(w,h);
  const nx=w/2-cam.x*z,ny=h/2-cam.y*z;
  p.lineWidth=2;oval(p,nx,ny,rx*z,ry*z,0,'#506b481c','#a2b48a88');
  p.lineWidth=1;oval(p,nx,ny,(rx-5)*z,(ry-5)*z,0,null,'#c2cea950');
  for(const c of s.cells){
    const x=w/2+(c.x-cam.x)*z,y=h/2+(c.y-cam.y)*z;
    if(x< -90||y< -90||x>w+90||y>h+90)continue;
    const selected=c.id===s.focus, size=(mature(s,c)?133:103)*z;
    p.save();p.translate(x,y);p.rotate(Math.sin(t*.00035+c.seed)*.025);
    drawSpec(p,c,0,0,size*(1+.009*Math.sin(t*.001+c.seed)),reducedMotion.matches?0:t);p.restore();
    if(selected||c.id===pairing){
      const r=size*.43;p.strokeStyle='#dae999bb';p.lineWidth=1.25;
      for(let i=0;i<4;i++){const a=i*Math.PI/2+.22;p.beginPath();p.arc(x,y,r,a,a+.86);p.stroke()}
    }
    if(z>.53||selected){
      const ty=y+size*.44+9;p.font=(selected?'bold ':'')+'11px monospace';p.textAlign='center';
      const tw=p.measureText(c.name).width;p.fillStyle=selected?'#cfdfa0':'#18201bdf';p.fillRect(x-tw/2-5,ty-10,tw+10,15);
      p.fillStyle=selected?'#26301d':'#cad0bf';p.fillText(c.name,x,ty+1);
    }
  }
}
function room(p,w,h,t,dt){
  const c=cell(),r=Math.min(w*.46,h*.425),cx=w/2,cy=h/2;
  p.save();p.translate(cx,cy);p.scale(r,r);
  const shape=[];for(let i=0;i<90;i++){const a=i*Math.PI/45,k=.94+.045*Math.sin(a*4+c.seed)+.025*Math.sin(a*7+c.seed);shape.push([Math.cos(a)*k,Math.sin(a)*k*.93])}
  blobPath(p,shape);p.fillStyle='#293428';p.fill();p.lineWidth=.02;p.strokeStyle=TYPES[c.genes[0]].color;p.stroke();
  blobPath(p,shape,.95);p.lineWidth=.009;p.strokeStyle='#a2b19188';p.stroke();
  const rand=rng(c.seed);for(let i=0;i<210;i++){const a=rand()*6.283,d=Math.sqrt(rand())*.83,u=rand()*.012+.002;oval(p,d*Math.cos(a),d*Math.sin(a)*.93,u*1.4,u,a,'#b7c5a53d')}
  const nodes=organs(c);roomNodes=nodes.map((n,i)=>{const a=c.seed+i*Math.PI*2/nodes.length;return {...n,x:Math.cos(a)*.53,y:Math.sin(a)*.49}});
  if(target){
    const dest=target,dx=dest.x-swim.x,dy=dest.y-swim.y,d=Math.hypot(dx,dy),step=dt*.0012;
    if(d<=step){swim={x:dest.x,y:dest.y};target=null;
      if(dest.key&&c.harvest[dest.key]!==s.cycle){c.harvest[dest.key]=s.cycle;s.food+=TYPES[dest.gene].yield;note(s,c.name+' · harvested '+TYPES[dest.gene].yield+' nutrients from '+TYPES[dest.gene].label.toLowerCase()+'.');save();refresh()}
    }else{swim.x+=dx/d*step;swim.y+=dy/d*step}
  }
  for(const n of roomNodes){
    const active=c.harvest[n.key]!==s.cycle,col=active?TYPES[n.gene].color:'#758074';
    p.lineWidth=.012;oval(p,n.x,n.y,.115,.105,n.angle,col+'28',col);
    const dots=n.gene==='pearl'?1:n.gene==='cilia'?6:3;
    for(let j=0;j<dots;j++){const a=j*2*Math.PI/dots+n.angle,d=dots===1?0:.056;oval(p,n.x+Math.cos(a)*d,n.y+Math.sin(a)*d,dots===1?.048:.024,.024,a,col)}
    p.font=(Math.max(9,r*.068)/r)+'px monospace';p.textAlign='center';p.fillStyle=active?'#f0f1de':'#b1b8a6';
    p.fillText(active?'+'+TYPES[n.gene].yield:'spent',n.x,n.y+.19);
  }
  if(target){p.strokeStyle='#d6e89288';p.lineWidth=.008;p.setLineDash([.02,.03]);p.beginPath();p.moveTo(swim.x,swim.y);p.lineTo(target.x,target.y);p.stroke();p.setLineDash([])}
  drawSpec(p,c,swim.x,swim.y,.21,reducedMotion.matches?0:t);p.restore();
}
function frame(t){if($('nurseryDialog').open){drawNurseryPortraits(reducedMotion.matches?0:t);last=t;requestAnimationFrame(frame);return}if($('trial').open){animateBattle(reducedMotion.matches?0:t);last=t;requestAnimationFrame(frame);return}if(portraitCanvas)portrait(portraitCanvas,cell(),true,reducedMotion.matches?0:t);const [p,w,h]=prepareCanvas(dish);backdrop(p,w,h,t);if(mode==='map')map(p,w,h,t);else room(p,w,h,t,Math.min(80,t-last));last=t;requestAnimationFrame(frame)}
let drag=null;
dish.onpointerdown=e=>{if(drag)return;dish.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false}};
dish.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;
  if(mode==='map'&&drag.moved){const z=mapScale(dish.clientWidth);cam.x=drag.cx-dx/z;cam.y=drag.cy-dy/z}};
dish.onpointercancel=()=>{drag=null};
dish.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;const moved=drag.moved;drag=null;if(moved)return;
  const box=dish.getBoundingClientRect(),w=box.width,h=box.height,x=e.clientX-box.left-w/2,y=e.clientY-box.top-h/2;
  if(mode==='map'){const z=mapScale(w);const match=s.cells.find(c=>Math.hypot(c.x-cam.x-x/z,c.y-cam.y-y/z)<60);if(match)select(match,false)}
  else{const r=Math.min(w*.46,h*.425);const pt={x:x/r,y:y/r};const hit=roomNodes.find(n=>Math.hypot(n.x-pt.x,n.y-pt.y)<.17);
    if(hit)target=hit;else if(Math.hypot(pt.x,pt.y/.93)<.84)target=pt}
};
dish.onwheel=e=>{if(mode!=='map')return;e.preventDefault();zoom(e.deltaY<0?1.1:1/1.1)};
dish.onkeydown=e=>{
  if(mode==='room'){const i=Number(e.key)-1;if(roomNodes[i])target=roomNodes[i];if(e.key==='Escape')leaveRoom();return}
  const step=50/cam.z,delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];if(delta){e.preventDefault();cam.x+=delta[0];cam.y+=delta[1]}
};
window.addEventListener('resize',()=>{const cv=document.querySelector('.portrait canvas');if(cv)portrait(cv,cell(),true)});
$('trial').addEventListener('close',refresh);
$('nurseryDialog').addEventListener('close',()=>{rehearsing=null;refresh()});
refresh();requestAnimationFrame(frame);
