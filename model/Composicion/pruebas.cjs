'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const D=require('./datos.json'),{engine,EU,sum,sizes,bands,sizeFor,impact}=require('./motor');
let total=0,maxErr=0;
function near(a,b,t=2e-8){
 const err=Math.abs(a-b);
 if(err>maxErr)maxErr=err;
 assert(err<t,JSON.stringify([a,b]));
}
assert.equal(D.jobs.length,433);
assert.equal(Object.keys(D.countries).length,28);
const stats=[];
for(let y of [0,1]){
 const keys=Object.keys(D.years[y].names).filter(c=>c.length===5-y);
 assert.equal(keys.length,y?251:547);
 for(let g of Object.keys(D.countries))for(let on of [true,false]){
  const m=engine(D,y,g,on);
  let n=0,est=0,shared=0,published=0,missing=0;
  for(let c of m.codes){
   const r=m.query(c);
   near(sum(r.p),1);near(sum(r.info.weights),1);
   if(c.length===1)r.major.forEach((v,f)=>near(v,r.anchor.p[f]));
   if(c.length===5-y){
    if(r.r.origin.own)n++;
    if(r.facts[1][0]!=null){published+=r.facts[1][0];if(r.r.origin.own)est+=r.facts[1][0]}
    if(on&&sum(r.p.slice(433))>.999)missing++;
    if(r.r.origin.visible>=5)shared++;
   }
   const mix=r.p.map(()=>0);
   for(let size=1;size<=4;size++){
    const z=m.query(c,size);
    near(sum(z.p),1);
    z.p.forEach((x,i)=>{assert(x>=0&&x<=1.00001);mix[i]+=x*r.info.weights[size-1]});
    if(c.length===5)assert.equal(z.facts[0][0],null);
   }
   r.p.forEach((x,j)=>near(x,mix[j]));
   for(const [id,ids] of Object.entries(bands)){
    const p=m.query(c,+id).p,all=ids.map(i=>m.query(c,i));
    for(const z of all){
     near(sum(z.p),1);assert(z.p.every(x=>x>=0&&Number.isFinite(x)));
     const a=impact(D,m.jobs,z);
     if(!on||z.empty)assert.equal(a.mean,null);
     else assert((a.high??0)<=a.covered+1e-10);
    }
    if(all[0].part===null)for(const z of all)z.p.forEach((v,j)=>near(v,p[j]));
    else {near(sum(all.map(z=>z.part)),1);p.forEach((v,j)=>near(v,sum(all.map(z=>z.p[j]*z.part))))}
   }
   near(sum(m.query(c,13).p),1);
   total+=sizes.length;
  }
  if(on)stats.push({year:2024+y,g,n,shared,missing,published,est});
 }
}
assert.deepEqual([1,2,4,5,9,10,19,20,49,50,249,250,499,500,999,1000].map(sizeFor),[5,6,6,7,7,8,8,9,9,3,3,10,10,11,11,12]);
assert.throws(()=>sizeFor(0));
const flat=engine(D,0,'ES',true,false);
assert.deepEqual(flat.query('I5610',8).p,flat.query('I5610',2).p);
const noUK=engine(D,0,'ES',false).query('I5510');
const noData=engine({...D,uk:[{},{}]},0,'ES',false).query('I5510');
assert.deepEqual(noUK,noData);assert.equal(noUK.p.length,40);
assert.deepEqual(engine(D,1,'PT',false).query('K621'),engine({...D,uk:[{},{}]},1,'PT',false).query('K621'));
fs.writeFileSync('validacion.json',JSON.stringify({total,maxErr,stats},null,2));
console.log(total,'combinaciones revisadas. Error máximo',maxErr,stats.filter(s=>s.g===EU));
