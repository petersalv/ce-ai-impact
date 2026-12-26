'use strict';
const fs=require('node:fs');process.chdir(__dirname);
const read=p=>fs.readFileSync(p,'utf8');
const method=read('metodo.md').split(/\r?\n/).filter(Boolean).map(s=>{
 const tag=s.startsWith('# ')?'h1':s.startsWith('## ')?'h2':'p';
 return '<'+tag+'>'+s.replace(/^##? /,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replace(/\[([^\]]+)\]\((https:[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')+'</'+tag+'>';
}).join('\n');
const D=require('./datos.json'),esco=require('../Perfiles2027/datos.json').esco;
const run=require('../Perfiles2027/escenarios.json').runs[1];
D.examples=read('Ejemplos_ES.csv').trim().split(/\r?\n/).slice(1).map(row=>row.split(';'));
D.exact={};
for(const [code,item] of Object.entries(esco)){
 const k=code.slice(0,4);
 if(!D.score[k])continue;
 D.exact[code]=item.es;
 D.score[code]=run.special[code]?[run.special[code].risk,'ESCO propia']:[D.score[k][0],'heredada de '+k];
}
const html=read('panel.html').replace('__DATA__',()=>JSON.stringify(D).replaceAll('<','\\u003c')).replace('__METHOD__',()=>method).replace('__MODEL__',()=>read('motor.js')).replace('__APP__',()=>read('interfaz.js'));
fs.writeFileSync('../Tools/reference/Composición profesional de las empresas.html.source',html);
console.log('Publicada la matriz',html.length);
