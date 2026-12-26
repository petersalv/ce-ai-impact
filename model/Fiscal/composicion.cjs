'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const D=require('../Composicion/datos.json'),{engine,EU,sum}=require('../Composicion/motor');
const scenario=require('../Perfiles2027/escenarios.json').runs[1];
const threshold=60, included=v=>Number.isFinite(v)&&v>threshold/100;
assert(!included(null)&&!included(.6)&&included(.600000001));
const scores=scenario.by, profiles={},countries={};
for(const [i,id] of D.jobs.entries()){
 assert.equal(D.score[id][0],scores[id].risk);
 if(included(scores[id].risk))profiles[id]={name:D.names[i],pts:100*scores[id].risk,kind:scores[id].kind};
}
assert.equal(Object.keys(profiles).length,32);
const sections=Object.fromEntries(Object.entries(D.years[0].names).filter(([c])=>c.length===1));
for(const [g,name] of Object.entries(D.countries)){
 if(g===EU)continue;
 const m=engine(D,0,g,true),z={};
 for(const c of Object.keys(sections)){
  const a=m.query(c,0);
  assert(!a.empty&&Math.abs(sum(a.p)-1)<1e-8);
  const weights={};
  m.jobs.forEach((id,j)=>{if(profiles[id])weights[id]=a.p[j]});
  const known=sum(a.p.slice(0,D.jobs.length));
  assert(sum(Object.values(weights))<=known+1e-9);
  z[c]={known,weights};
 }
 countries[g]={name,z};
}
fs.writeFileSync('cuotas.json',JSON.stringify({threshold,profiles,countries,sections,scenario:scenario.supuestos}));
console.log(Object.keys(countries).length,Object.keys(profiles).length,Object.keys(sections).length);

