const PROTEINS = {
  spit:{name:'Spit',kind:'Active',color:'#ffce72',description:'In the egg nursery, throw a carried object up to three tiles in a straight line.'},
  steal:{name:'Pickpocket',kind:'Active',color:'#a4ecac',description:'In the egg nursery, steal the first object in an adjacent stomach.'},
  reflex:{name:'Gag Reflex',kind:'Passive',color:'#e9a1eb',description:'In the egg nursery, a bite makes you spit your first carried object at the biter.'},
  siphon: {name:'Siphon', kind:'Active', color:'#ffe28a', description:'Drain 1 health from a rival within two spaces and heal 1.'},
  lance: {name:'Lance', kind:'Active', color:'#89e9ec', description:'Strike a rival up to three spaces away for 2 damage.'},
  ram: {name:'Ram', kind:'Active', color:'#ffad89', description:'Hit an adjacent rival for 2 and push it back. A wall collision deals 2 more.'},
  reserve: {name:'Second Stomach', kind:'Passive', color:'#bde888', description:'Eating a loose pearl restores 2 extra health.'},
  spines: {name:'Bristles', kind:'Passive', color:'#ffa1b9', description:'A rival that bites you takes 1 damage.'},
  trail: {name:'Moult', kind:'Passive', color:'#bdadff', description:'Your first step in each room leaves an edible pearl behind.'},
  hook: {name:'Hook', kind:'Active', color:'#7ab4ff', description:'Pull a rival one space closer from any distance and deal 2 damage.'},
  spill: {name:'Pearl Leak', kind:'Passive', color:'#ffd1ec', description:'The first time you are bitten in a room, shed an edible pearl at your feet.'}
};
const CELL_CLASSES = {
  pearl:{name:'Grazer', active:'siphon', passive:'reserve'},
  cilia:{name:'Skimmer', active:'lance', passive:'trail'},
  lobe:{name:'Bulwark', active:'ram', passive:'spines'}
};
function compartment(cell,record){
  if(record.locus)return record.locus;
  return PROTEINS[record.id].kind==='Active'?'head':'body';
}
function giveStarterProteins(c){
  if(c.proteins)return;
  const type=CELL_CLASSES[c.genes[0]];
  c.proteins=[type.active,type.passive].map(id=>({id,source:c.gen?'Lineage trait':'Founder trait'}));
}
function inheritProteins(a,b){
  const strands=[];
  for(const kind of ['Active','Passive']){
    const parents=Math.random()<.5?[a,b]:[b,a];
    for(const [index,parent] of parents.entries()){
      const pool=parent.proteins.filter(p=>PROTEINS[p.id].kind===kind&&!strands.some(v=>v.id===p.id));
      if(pool.length && (index===0 || Math.random()<.5)){
        const protein=pool[Math.floor(Math.random()*pool.length)];
        strands.push({id:protein.id,locus:compartment(parent,protein),source:'Inherited from '+parent.name});
      }
    }
  }
  return strands;
}
