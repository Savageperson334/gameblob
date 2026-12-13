const TYPES = {
  pearl: {label:'Pearl sacs', color:'#f2bd78', yield:2},
  cilia: {label:'Cilia fans', color:'#90ddd0', yield:1},
  lobe: {label:'Split lobes', color:'#eba7a2', yield:1}
};
const founders = [
  ['Aurelia',0,0,'pearl',39], ['Vesper',-148,-98,'lobe',155],
  ['Cirrus',149,-80,'cilia',272], ['Morrow',-152,95,'cilia',307],
  ['Oriel',135,108,'lobe',484], ['Solum',334,40,'pearl',632],
  ['Nacre',-340,25,'pearl',769], ['Viridia',25,-212,'cilia',834]
];
const capacity = 48;
function newCulture(){
  const culture = {cycle:1,food:4,focus:1,goal:false,notes:['001 · Eight founder cells introduced into the dish.'],cells:founders.map(([name,x,y,gene,seed],i)=>({
    id:i+1,name,x,y,genes:[gene],seed,gen:0,born:-2,paired:0,parents:[],harvest:{}
  }))};
  culture.cells.forEach(giveStarterProteins);
  return culture;
}
function note(s,msg){s.notes.unshift(String(s.cycle).padStart(3,'0')+' · '+msg);s.notes.length=Math.min(8,s.notes.length)}
function mature(s,c){return s.cycle-c.born>=2}
function ready(s,c){return mature(s,c)&&c.paired!==s.cycle}
function allowed(s,a,b){return a.id!==b.id&&ready(s,a)&&ready(s,b)&&s.cells.length<capacity}
function organs(c){
  return c.genes.flatMap((g,i)=>Array.from({length:g==='lobe'?3:g==='cilia'?2:1},(_,j)=>({gene:g,key:g+j,angle:i*2.399+j*2.15+c.seed*.41})));
}
function broodPosition(s,mx,my,seed){
  let x,y;
  for(let i=0;;i++){
    const angle=seed+i*2.39996, radius=55+12*Math.sqrt(i)*3;
    x=mx+Math.cos(angle)*radius;y=my+Math.sin(angle)*radius;
    if(s.cells.every(c=>Math.hypot(c.x-x,c.y-y)>101))return {x,y};
  }
}
function breed(s,a,b){
  if(!allowed(s,a,b))return;
  const pick=c=>c.genes[Math.floor(Math.random()*c.genes.length)];
  const genes=[...new Set([pick(a),pick(b)])];
  for(const g of [...a.genes,...b.genes])if(!genes.includes(g)&&Math.random()<.32)genes.push(g);
  let mutation='';
  if(Math.random()<.38){
    const extra=Object.keys(TYPES).filter(g=>!genes.includes(g));
    if(extra.length){const g=extra[Math.floor(Math.random()*extra.length)];genes.push(g);mutation=' gained '+TYPES[g].label.toLowerCase()}
    else if(genes.length>1){mutation=' lost '+TYPES[genes.pop()].label.toLowerCase()}
  }
  const id=s.cells.length+1, seed=Math.floor(Math.random()*99999), gen=Math.max(a.gen,b.gen)+1;
  const starts=['Vel','Ori','Myr','Nac','Ast','Ves','Sil','Lun','Cer','Pha'];
  const ends=['ara','elle','ium','ula','ith','essa','ora','eus','ea','ion'];
  let name=starts[seed%10]+ends[Math.floor(seed/10)%10];
  if(s.cells.some(c=>c.name===name))name+=' '+id;
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  const {x,y}=broodPosition(s,mx,my,seed);
  a.paired=b.paired=s.cycle;
  const child={id,name,x,y,genes,seed,gen,born:s.cycle,paired:0,parents:[a.id,b.id],proteins:inheritProteins(a,b),harvest:{}};
  s.cells.push(child);note(s,a.name+' × '+b.name+' produced '+name+(mutation?', which'+mutation:'')+'.');
  if(genes.length===3&&!s.goal){s.goal=true;note(s,'Culture milestone · '+name+' carries all three organelle types.')}
  return child;
}
function cycle(s){
  s.cycle++;note(s,'Organelles replenished for cycle '+s.cycle+'.');
  incubate(s);
  const pairs=[];
  for(const a of s.cells)for(const b of s.cells)if(a.id<b.id&&allowed(s,a,b)&&Math.hypot(a.x-b.x,a.y-b.y)<250)pairs.push([a,b]);
  if(pairs.length&&Math.random()<.55)breed(s,...pairs[Math.floor(Math.random()*pairs.length)]);
}
