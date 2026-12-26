'use strict';
const fs=require('node:fs');process.chdir(__dirname);
const D=require('./datos.json'),{engine,sum}=require('./motor');
const rows=[];
for(const [g,[year,divs]] of Object.entries(D.ilo[0])){
 const holdout={...D.ilo[0]};delete holdout[g];
 const hidden={...D,ilo:[holdout]};
 // Se contrasta el reparto previo al ajuste nacional, que usa las mismas encuestas.
 const local=engine(hidden,0,g,true,true,false),eu=engine(hidden,0,g,false);
 for(const c of local.codes.filter(c=>c.length===3)){
  const r=divs[c.slice(1)];if(!r)continue;
  const raw=Array.from({length:9},(_,i)=>r[i+1]?.[0]||0);
  const N=sum(raw);
  if(N<10||raw.filter(x=>x>0).length<4||sum(raw.map((x,i)=>r[i+1]?.[1]?x:0))>.2*N)continue;
  const target=raw.map(x=>x/N);
  const dist=p=>sum(p.map((x,i)=>Math.abs(x-target[i])))/2;
  const z=local.query(c);
  rows.push({g,year,c,N,section:dist(z.anchor.p),eu:dist(eu.query(c).major),uk:dist(z.major)});
 }
}
const stats={};
for(const g of ['Total',...Object.keys(D.ilo[0])]){
 let set=rows.filter(x=>g==='Total'||g===x.g);
 const mean=key=>sum(set.map(x=>x[key]))/set.length;
 stats[g]={n:set.length,sector:mean('section'),eu:mean('eu'),uk:mean('uk')};
}
console.table(stats);
fs.writeFileSync('contraste_paises.json',JSON.stringify({stats,rows},null,2));
