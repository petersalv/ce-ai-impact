'use strict';
process.chdir(__dirname);
const fs=require('node:fs'),D=require('./datos.json'),{engine,sizes,sum,impact}=require('./motor');
const csv=s=>'"'+String(s??'').replaceAll('"','""')+'"';
const pct=x=>x?(x*100).toFixed(7).replace('.',','):'';
const desc=(c,i)=>c.endsWith('xx')?'Sin desglose · '+D.fam[+c[0]-1]:D.names[i];
fs.mkdirSync('tablas',{recursive:true});
for(let y of [0,1]){
 const year=2024+y;
 for(let g of Object.keys(D.countries)){
  const m=engine(D,y,g,true);
  const a=['geo','territorio','año','nace','actividad','tamaño','empresas','marca_empresas','ocupados','marca_ocupados','base_tamaño','nivel_uk','celdas_uk','celdas_uk_muestra_pequeña','familias_lfs_ausentes','pesos_actividad','estado','fuente_ajuste','peso_en_tramo_pct','amenaza_2027_puntos','alta_critica_pct_total','cobertura_pct','heredada_pct_total',...m.jobs.map(c=>'pct_'+c)];
  let rows=['\ufeff'+a.join(';')];
  for(let c of m.codes.sort())for(let s=0;s<sizes.length;s++){
   const z=m.query(c,s),o=z.r.origin,k=impact(D,m.jobs,z),value=x=>x==null?'':(x*100).toFixed(7).replace('.',',');
   rows.push([g,csv(D.countries[g]),year,c,csv(D.years[y].names[c]),csv(sizes[s]),...z.facts.flat(),s&&s!==13?csv(z.info.reference):'',o.aggregate?'agregado':o.own?y?'correspondencia':'clase':o.tier,o.visible,o.low,z.anchor.missing,z.r.approx?'aproximados':'locales',z.empty?'sin base':'simulación',csv(z.source),value(z.part),value(k.mean),value(k.high),value(z.empty?null:k.covered),value(z.empty?null:k.inherited),z.empty?';'.repeat(m.jobs.length-1):z.p.map(pct).join(';')].join(';'));
  }
  fs.writeFileSync('tablas/'+year+'_'+g+'.csv',rows.join('\r\n'));
  if(g==='EU27_2020')fs.writeFileSync('tablas/columnas.csv','\ufeffcolumna;CIUO;nombre\r\n'+m.jobs.map((c,i)=>['pct_'+c,c,csv(desc(c,i))].join(';')).join('\r\n'));
 }
 console.log(year,'exportado');
}
