'use strict';
// Re-run the archived task engine and the employee-weighted occupation mix.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {engine,sum}=require('../Composicion/motor'),D=require('../Composicion/datos.json');
const {makeModel,options}=require('../Perfiles2027/motor');
const model=makeModel(require('../Perfiles2027/datos.json'));
const fiscal=require('../Fiscal/datos.json');
const runs=[],scores=[],risks=[];
let autonomy;
for(const advance of [0,7.5,15]) for(const cut of [45,50,55]){
 const {by}=model.run({advance},{...options,cut});
 risks.push(D.jobs.map(id=>by[id].risk));
 const ids=D.jobs.filter(id=>by[id].risk>.60);
 runs.push({advance,cut,ids});
 scores.push(...ids.map(id=>[advance,cut,id,100*by[id].risk]));
 if(advance===7.5&&cut===50){
  assert.deepEqual(ids.slice().sort(),Object.keys(fiscal.profiles).sort());
  const shifts=Object.values(by).filter(r=>r.autonomy!=null).map(r=>20*(r.advancedILO-r.autonomy));
  autonomy={sample:shifts.length,mean:sum(shifts)/shifts.length,positive:shifts.filter(x=>x>0).length};
 }
}
const counts={},means={},all=[...new Set(runs.flatMap(r=>r.ids))];
for(const g of Object.keys(D.countries)){
 const c=fiscal.countries[g];
 const m=engine(D,0,g,true),weights=Object.fromEntries(all.map(id=>[id,0]));
 const employed=D.jobs.map(()=>0);
 for(const section of m.codes.filter(k=>k.length===1)){
  const q=m.query(section,0);
  const n=q.facts[1][0];
  if(!q.empty&&n)employed.forEach((v,i)=>employed[i]+=n*q.p[i]);
  if(!c?.sectors[section])continue;
  const {emp}=c.sectors[section];
  assert(!q.empty && Math.abs(sum(q.p)-1)<1e-8);
  for(const id of all) weights[id]+=emp*q.p[m.jobs.indexOf(id)];
 }
 // Same population and EU series as the workforce mean, independent of payroll coverage.
 means[g]=risks.map(row=>{
  let base=0,points=0;
  row.forEach((v,i)=>{if(Number.isFinite(v)){base+=employed[i];points+=v*employed[i]}});
  assert(base>0);
  return 100*points/base;
 });
 if(!c)continue;
 for(const [id,r] of Object.entries(c.by))assert(Math.abs(weights[id]-r.n)<1e-5);
 counts[g]=weights;
}
process.stdout.write(JSON.stringify({runs,scores,counts,autonomy,means}));
