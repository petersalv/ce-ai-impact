'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
// Results published in the edition of 18 December 2026, before the match with Eurostat's national totals.
const before=require('./ejemplos_previos.json');
const D=require('./datos.json'),{engine,impact,sizeFor}=require('./motor.js');
const m=engine(D,0,'ES');
const query=(c,n)=>{
 const z=m.query(c,sizeFor(n)),a=impact(D,m.jobs,z);
 assert(!z.empty&&a.covered>0);
 const x=z.p.map((p,i)=>[m.jobs[i],p,D.score[m.jobs[i]]?.[0]]).filter(r=>r[2]!=null);
 const denom=x.reduce((s,[id,p])=>s+n*p,0);
 assert(Math.abs(denom-n*a.covered)<1e-8);
 assert(Math.abs(x.reduce((s,[id,p,v])=>s+n*p*v/denom,0)-a.mean)<1e-10);
 return a;
};
const cases=[['M7430',8,'Agencia de traducción'],['N8220',300,'Centro de atención telefónica'],['M6920',15,'Asesoría contable y fiscal'],['J6201',25,'Desarrollo de software'],['M7410',3,'Estudio con tres diseñadores gráficos'],['M7311',20,'Agencia de publicidad'],['M6910',12,'Despacho de abogados'],['H4941',50,'Transporte de mercancías'],['I5510',80,'Hotel'],['I5610',10,'Restaurante']];
const risk=require('../Perfiles2027/escenarios.json').runs[1].special['2166.9'].risk;
const rows=cases.map(([code,n,name])=>{
 const now=query(code,n);
 const design=code==='M7410';
 const basis=design?'3 × ESCO 2166.9':code==='M7430'||code==='N8220'?'Sector · muestra limitada':'Sector y tamaño';
 return {name,code,n,basis,before:before[code],mean:design?risk:now.mean,covered:design?1:now.covered,sector:now.mean};
}).sort((a,b)=>b.mean-a.mean);
const format=v=>(v*100).toFixed(2).replace('.',',');
fs.writeFileSync('Ejemplos_ES.csv','\ufeffempresa;nace_2024;ocupados;composición;media_previa_puntos;media_actual_puntos;cobertura_pct;referencia_sectorial_actual_puntos\r\n'+rows.map(a=>[a.name,a.code,a.n,a.basis,...[a.before,a.mean,a.covered,a.sector].map(format)].join(';')).join('\r\n'));
console.log('Diez casos calculados.');

