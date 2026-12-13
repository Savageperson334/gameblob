// Seeded illustrations keep membranes, inclusions and silhouettes stable between visits.
function rng(seed){let x=seed|0;return ()=>{x=(Math.imul(x,1664525)+1013904223)|0;return (x>>>0)/4294967296}}
function blobPath(ctx,points,r=1){
  ctx.beginPath();const last=points.at(-1),first=points[0];
  ctx.moveTo((last[0]+first[0])*r/2,(last[1]+first[1])*r/2);
  points.forEach(([x,y],i)=>{const [nx,ny]=points[(i+1)%points.length];ctx.quadraticCurveTo(x*r,y*r,(x+nx)*r/2,(y+ny)*r/2)});ctx.closePath();
}
function oval(ctx,x,y,rx,ry,angle,color,stroke){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  if(color){ctx.fillStyle=color;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
}
const sprites=new Map();
function anatomy(c){
  const type=c.genes[0];
  return {
    head:{x:type==='cilia'?5:-2,y:-24,rx:type==='lobe'?27:type==='pearl'?24:18,ry:type==='cilia'?18:21},
    body:{x:0,y:18,rx:type==='lobe'?30:type==='pearl'?26:21,ry:type==='cilia'?31:27}
  };
}
function specimen(c){
  const key=c.seed+'-'+c.genes;
  if(sprites.has(key))return sprites.get(key);
  const cv=document.createElement('canvas');cv.width=cv.height=300;
  const p=cv.getContext('2d'),random=rng(c.seed),tone=TYPES[c.genes[0]].color;
  p.translate(150,150);p.scale(2.5,2.5);p.lineCap='round';
  const {head,body}=anatomy(c);
  function membrane(part,face){
    const {x,y,rx,ry}=part,points=[],phase=random()*6.28;
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48, ripple=1+.035*Math.sin(3*a+phase)+.023*Math.sin(7*a+phase);
      points.push([rx*ripple*Math.cos(a),ry*ripple*Math.sin(a)]);
    }
    p.save();p.translate(x,y);
    const gradient=p.createRadialGradient(-rx*.26,-ry*.32,0,0,0,Math.max(rx,ry)*1.15);
    gradient.addColorStop(0,'#384339');gradient.addColorStop(.67,'#242f2b');gradient.addColorStop(.88,tone+'ac');gradient.addColorStop(1,'#26352e');
    blobPath(p,points);p.fillStyle=gradient;p.fill();p.strokeStyle=tone;p.lineWidth=1.3;p.stroke();
    p.save();p.clip();for(let i=0;i<220;i++){const r=random()*.65+.16;oval(p,(random()-.5)*rx*2,(random()-.5)*ry*2,r,r,0,tone+'55')}
    p.restore();blobPath(p,points,.91);p.lineWidth=.6;p.strokeStyle=tone+'a8';p.stroke();
    if(face){
      // Two offset light-sensitive vacuoles and a feeding slit suggest a face.
      for(const side of [-1,1]){
        const ex=side*rx*.40,ey=-ry*.35+side*1.5;
        oval(p,ex,ey,4,3.4,side*.15,'#101814',tone+'bd');
        oval(p,ex+.8,ey-1.1,1.2,1.2,0,'#eaf0d4');
      }
      p.beginPath();p.moveTo(-4,ry*.52);p.quadraticCurveTo(0,ry*.66,5,ry*.48);p.strokeStyle=tone;p.lineWidth=1.1;p.stroke();
    }
    p.restore();
  }
  // Paired membrane folds read as shoulders, fins and little trailing feet.
  for(const side of [-1,1]){
    oval(p,side*(body.rx-1),12,5,14,-side*.58,tone+'75',tone+'a0');
    oval(p,side*10,41,4.5,9,-side*.25,tone+'75',tone+'99');
    if(c.genes.includes('cilia'))for(let i=0;i<12;i++){
      const y=1+i*2.6,x=side*(body.rx-2);
      p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x+side*9,y+1,x+side*(14-i*.45),y+6);p.lineWidth=.65;p.strokeStyle=tone+'ba';p.stroke();
    }
    if(c.genes.includes('lobe'))oval(p,side*20,-31,8,10,side*.55,'#694c46',tone);
  }
  membrane(body,false);
  if(c.genes.includes('pearl'))for(const side of [-1,1]){
    oval(p,side*body.rx*.77,18,2.3,3,0,'#d9b274','#fbe0a9');
    oval(p,side*body.rx*.64,27,1.6,2.1,0,'#c99f69');
  }
  membrane(head,true);sprites.set(key,cv);return cv;
}
// A reflected trajectory makes each learned strand bounce within its compartment.
function rebound(t){const phase=((t%2)+2)%2;return 1-2*Math.abs(phase-1)}
function paintStrands(ctx,c,time,highlight){
  const {head,body}=anatomy(c);
  c.proteins.forEach((record,index)=>{
    const id=record.id;
    const protein=PROTEINS[id],active=protein.kind==='Active',inHead=compartment(c,record)==='head',part=inHead?head:body;
    const k=Object.keys(PROTEINS).indexOf(id)+1,phase=(c.seed%59)+k*1.73;
    const x=part.x+rebound(time*(.00016+k*.000007)+phase)*part.rx*.47;
    const y=part.y+(inHead?2:0)+rebound(time*.00021+phase*.77)*part.ry*(inHead?.25:.57);
    ctx.save();ctx.translate(x,y);ctx.rotate(.6*Math.sin(phase+time*.00065));
    ctx.globalAlpha=highlight&&highlight!==id?.30:1;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    for(let j=0;j<=16;j++){
      const a=j/16,px=(a-.5)*12,py=active?2.4*Math.sin(a*Math.PI*3+time*.0015+index):Math.cos(a*Math.PI*2)*2.2;
      if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.strokeStyle='#18201a';ctx.lineWidth=3.2;ctx.stroke();ctx.strokeStyle=protein.color;ctx.lineWidth=1.65;ctx.stroke();
    if(!active)oval(ctx,0,-2.2,2,2,0,protein.color);
    ctx.restore();
  });
}
function drawSpec(ctx,c,x,y,size,time=0,highlight=null){
  ctx.drawImage(specimen(c),x-size/2,y-size/2,size,size);
  ctx.save();ctx.translate(x,y);ctx.scale(size/120,size/120);paintStrands(ctx,c,time,highlight);ctx.restore();
}
function prepareCanvas(cv){
  const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
  const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const ctx=cv.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,r.width,r.height);return [ctx,r.width,r.height];
}
const grit=document.createElement('canvas');grit.width=grit.height=256;
{
  const p=grit.getContext('2d'),r=rng(127);
  for(let i=0;i<7200;i++){p.fillStyle=i%4?'rgba(178,193,143,.055)':'rgba(5,8,5,.19)';p.fillRect(r()*256,r()*256,1+r(),1)}
  for(let i=0;i<200;i++){const a=r()*6,d=r()**3*1.2+.17;oval(p,r()*256,r()*256,d*1.8,d,a,'rgba(186,205,151,.22)')}
}
