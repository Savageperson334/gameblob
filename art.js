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
function specimen(c){
  if(sprites.has(c.seed+'-'+c.genes))return sprites.get(c.seed+'-'+c.genes);
  const cv=document.createElement('canvas');cv.width=cv.height=420;
  const p=cv.getContext('2d'),rand=rng(c.seed+17),tau=Math.PI*2;
  p.translate(210,210);p.scale(2.8,2.8);
  const color=TYPES[c.genes[0]].color, lobe=c.genes.includes('lobe'), cilia=c.genes.includes('cilia');
  const phase=rand()*tau, tilt=rand()*tau,pts=[];
  for(let i=0;i<120;i++){
    const a=i*tau/120;
    const r=43+Math.sin(a*3+phase)*(lobe?9:4)+Math.cos(a*5+tilt)*2.8+Math.sin(a*9+phase)*1.3;
    pts.push([Math.cos(a)*r*1.03,Math.sin(a)*r*(cilia?.77:.9)]);
  }
  p.rotate(tilt);p.lineCap='round';
  for(let i=0;i<pts.length;i+=cilia?1:3){
    const [x,y]=pts[i], a=Math.atan2(y,x), len=(cilia?6:2)+rand()*(cilia?11:4);
    p.strokeStyle=color+(cilia?'88':'69');p.lineWidth=.45+rand()*.4;p.beginPath();p.moveTo(x*.99,y*.99);
    p.quadraticCurveTo(x+Math.cos(a)*len,y+Math.sin(a)*len,x+Math.cos(a+.38)*len,y+Math.sin(a+.38)*len);p.stroke();
  }
  blobPath(p,pts);p.fillStyle='#19221b';p.fill();
  const grad=p.createRadialGradient(-9,-10,2,1,2,52);grad.addColorStop(0,color+'a0');grad.addColorStop(.64,color+'55');grad.addColorStop(.88,color+'9a');grad.addColorStop(1,color+'22');p.fillStyle=grad;p.fill();p.strokeStyle=color;p.lineWidth=1.1;p.stroke();
  p.save();p.clip();
  for(let i=0;i<720;i++){const x=rand()*112-56,y=rand()*110-55,r=.13+rand()*.65;oval(p,x,y,r,r,0,rand()>.5?color+'65':'#12150f70')}
  for(let i=0;i<27;i++){
    const x=rand()*84-42,y=rand()*78-39,r=1+rand()*3.9;
    p.lineWidth=.5;oval(p,x,y,r,r*.72,rand()*tau,'#171c173a',color+'75');
  }
  for(let i=0;i<(lobe?3:2);i++){
    const a=phase+i*tau/3,x=Math.cos(a)*(lobe?14:11),y=Math.sin(a)*11;
    const rad=lobe?8:6;p.lineWidth=1.2;
    oval(p,x,y,rad,rad*.85,a,'#161b18c9',color+'ac');
    for(let j=0;j<7;j++){const b=rand()*tau,d=rand()*rad*.75;oval(p,x+Math.cos(b)*d,y+Math.sin(b)*d,1.65,1.25,b,color+'bb')}
  }
  if(c.genes.includes('pearl'))for(let i=0;i<9;i++){
    const a=i*2.399+phase,r=11+rand()*16,x=Math.cos(a)*r,y=Math.sin(a)*r*.77,d=1.5+rand()*3.7;
    oval(p,x,y,d,d*.9,0,'#443222','#ecc898aa');oval(p,x-.25*d,y-.3*d,d*.42,d*.33,0,'#ffe0ab');
  }
  p.restore();
  for(const k of [.91,.96,1.025]){blobPath(p,pts,k);p.strokeStyle=color+(k===.96?'a0':'65');p.lineWidth=.6;p.stroke()}
  sprites.set(c.seed+'-'+c.genes,cv);return cv;
}
function drawSpec(ctx,c,x,y,size){ctx.drawImage(specimen(c),x-size/2,y-size/2,size,size)}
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
