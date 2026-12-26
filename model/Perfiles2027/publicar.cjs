'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const {makeModel,defaults,options,applyEvidence}=require('./motor.js');
const D=applyEvidence(JSON.parse(read('datos.json')),JSON.parse(read('evidencia.json')));
const model=makeModel(D);
D.benchmarks=JSON.parse(read('contrastes_2026.json'));
for(const test of D.benchmarks)for(const code of test.codes){
 if(!D.profs[code]&&!D.esco[code])throw Error('Código de contraste desconocido '+code);
}
// The first of the two runs comes before the composition exists. Only the example needs it.
if(fs.existsSync('../Composicion/datos.json')){
const composition=require('../Composicion/datos.json');
const engine=require('../Composicion/motor.js').engine(composition,0,'ES',true);
D.restaurant=engine.query('I5610',8).p.map((w,j)=>[engine.jobs[j],w]).filter(([c,w])=>w>0).sort((a,b)=>b[1]-a[1]);
}
let method='',list=false;
for(const line of read('metodo.md').split(/\r?\n/).filter(Boolean)){
 const tag=line.startsWith('## ')?'h2':line.startsWith('# ')?'h1':line.startsWith('- ')?'li':'p';
 if((tag==='li')!==list){list=!list;method+=list?'<ul>':'</ul>'}
 const t=line.replace(/^(##? |- )/,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https:[^)]+)\)/g,'<a href="$2" rel="noopener" target="_blank">$1</a>');
 method+='<'+tag+'>'+t+'</'+tag+'>\n';
}
if(list)method+='</ul>';
const txt=read('panel.html').replace('__METHOD__',()=>method).replace('__MODEL__',()=>read('motor.js')).replace('__APP__',()=>read('csv.js')+'\n'+read('interfaz.js')).replace('__DATA__',()=>JSON.stringify(D).replaceAll('<','\\u003c'));
const out='../Tools/reference/Perfiles e IA 2027.html.source';
fs.writeFileSync(out,txt);
const runs=defaults.map(p=>({supuestos:p,...model.run(p,options)}));
fs.writeFileSync('escenarios.json',JSON.stringify({version:'4.1',nota:'Amenaza tecnológica. Índices normalizados de 0 a 1. Avance y umbral expresados sobre 100. Las observaciones de autonomía bruta van de 1 a 5. Solo agregar perfiles directos.',options,runs}));
const makeCSV=require('./csv.js');
for(const [type,src] of Object.entries({CIUO:D.profs,ESCO:D.esco})){
 const items=Object.keys(src).sort().map(code=>({code,c:code.slice(0,4),name:src[code].name||src[code].es}));
 fs.writeFileSync(type+'_2027.csv',makeCSV(D,items,runs,defaults,options));
}
const top=Object.values(runs[1].by).filter(r=>r.kind==='directa'&&r.risk>=.6)
 .sort((a,b)=>b.risk-a.risk).map(({c})=>({code:c,c,name:D.profs[c].name}));
fs.writeFileSync('Amenaza_alta_2027.csv',makeCSV(D,top,[runs[1]],[defaults[1]],options));
console.table(runs.map(r=>({escenario:r.supuestos.name,...r.summary})));
