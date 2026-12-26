'use strict';
// Ejemplo de una consultora inmobiliaria española con 1.000 ocupados. Euros de 2025.
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
const D=require('../Composicion/datos.json'),{engine,impact,sizeFor}=require('../Composicion/motor');
const pay=require('./datos.json').countries.ES.families,score=require('../Perfiles2027/escenarios.json').runs[1].by;
const [g,c,N]=['ES','L6831',1000],m=engine(D,0,g),z=m.query(c,sizeFor(N)),k=impact(D,m.jobs,z);
const num=x=>x.toFixed(7).replace('.',','),text=x=>'"'+x+'"';
const header='pais;actividad_NACE_2024;plantilla;CIUO;perfil;personas_estimadas;amenaza_central_2027;aporte_media_puntos;despidos_simulados_mas_de_60;bruto_persona_grupo_2025_eur_solo_afectados;masa_afectada_eur;impuesto_renta_eur;cotizacion_personal_eur;aportacion_empresa_eur;perdida_recaudacion_12_meses_eur;referencia';
const people=m.jobs.map((id,i)=>[id,i,N*z.p[i]]).filter(r=>r[2]>0).sort((a,b)=>b[2]-a[2]);
const rows=people.map(([id,i,n])=>{
 const start=[g,c,String(N),id].map(text),known=i<D.jobs.length;
 if(!known)return [...start,text('Sin identificar en '+D.fam[+id[0]-1]),num(n),...Array(9).fill(text('')),text('Sin perfil')].join(';');
 const risk=score[id].risk,lost=risk>.6?n:0,f=pay[id[0]];
 const taxes=lost?[f.pay,lost*f.pay,lost*f.tax,lost*f.worker,lost*f.firm,lost*f.unit]:[null,0,0,0,0,0];
 return [...start,text(D.names[i]),num(n),num(100*risk),num(n*risk*100/(N*k.covered)),num(lost),...taxes.map(v=>v===null?text(''):num(v)),text(z.r.deep[i]?'Clase británica':'División británica')].join(';');
});
assert(Math.abs(people.reduce((s,r)=>s+r[2],0)-N)<1e-6);
fs.writeFileSync('Consultora_inmobiliaria_ES_1000.csv','\ufeff'+[header.split(';').map(text).join(';'),...rows].join('\r\n'));
console.log(rows.length,'perfiles');
