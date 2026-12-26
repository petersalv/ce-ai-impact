'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const D=require('./datos.json'),{engine,sizes,sum,impact}=require('./motor');
const csv=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const val=x=>x==null?'':x.toFixed(5).replace('.',',');
const rows=['año;geo;territorio;tamaño;secciones_incluidas;secciones_posibles;secciones_sin_base;ocupados_totales_SBS;ocupados_secciones_utilizadas;diferencia_suma_menos_total;ocupados_identificados_estimados;cobertura_perfiles_pct_sobre_secciones;amenaza_media_puntos;alta_critica_pct_sobre_secciones;personas_en_perfiles_altos_estimadas;referencias_heredadas_pct;alcance'];
for(const y of [0,1]){
 const annual=require('../Datos y metodología Eurostat/fuentes/sbs'+(24+y)+'oc.json');
 assert.equal(Object.keys(annual.dimension[annual.id[1]].category.index)[0],y?'B-T_X_T94':'B-S_X_O_S94');
 assert.deepEqual(annual.id.slice(2),['indic_sbs','geo','time']);
 for(const [g,name] of Object.entries(D.countries)){
  const m=engine(D,y,g),sections=m.codes.filter(c=>c.length===1);
  for(let s=0;s<5;s++){
   const total=s?m.geo.econ[s-1]:annual.value[annual.dimension.geo.category.index[g]];
   const omitted=[],a=m.jobs.map(()=>0);
   let N=0,expected=0;
   for(const c of sections){
    const z=m.query(c,s),n=z.facts[1][0];
    if(n===0)continue;
    if(z.empty||n==null){omitted.push(c);continue}
    N+=n;z.p.forEach((v,i)=>a[i]+=v*n);
    expected+=n*(impact(D,m.jobs,z).high??0);
   }
   assert(Math.abs(sum(a)-N)<.001);
   const k=impact(D,m.jobs,{p:a.map(v=>N?v/N:0)});
   assert(Math.abs(expected-N*(k.high??0))<.001);
   const status=!N?'sin base':omitted.length?'parcial':!total?'sin total de contraste':total===N?'reconciliado':'diferencia con total publicado';
   const pct=v=>v==null||!N?'':val(v*100);
   rows.push([2024+y,g,csv(name),csv(sizes[s]),sections.length-omitted.length,sections.length,csv(omitted.join(', ')),total,N,total!=null?N-total:'',N?val(k.covered*N):'',pct(k.covered),pct(k.mean),pct(k.high),k.high!=null?val(k.high*N):'',pct(k.inherited),status].join(';'));
  }
 }
}
assert.equal(rows.length,281);
fs.writeFileSync('Resumen_paises.csv','\ufeff'+rows.join('\r\n'));
console.log(rows.filter(r=>r.includes(';ES;')).slice(0,5).join('\n'));

