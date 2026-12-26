'use strict';
// Cuotas por sección antes de aplicar los totales nacionales. Las lee ajustar.py.
const fs=require('node:fs');process.chdir(__dirname);
const D=require('./datos.json'),{engine,EU}=require('./motor');
const years=[0,1].map(y=>Object.fromEntries(Object.keys(D.countries).filter(g=>g!==EU).map(g=>{
 const m=engine(D,y,g,true,true,false);
 return [g,Object.fromEntries(m.codes.filter(c=>c.length===1).map(c=>[c,m.query(c).p]))];
})));
fs.writeFileSync('semilla.json',JSON.stringify(years));
