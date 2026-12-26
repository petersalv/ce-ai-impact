function makeCSV(D,shown,runs,pars,ops){
 const out=[],pt=x=>x==null?'':100*x;
 for(const x of shown)runs.forEach((state,i)=>{
  const r=state.special[x.code]??state.by[x.c],special=D.specialLabs[x.code],p=special?{...D.profs[x.c],lab:special}:D.profs[x.c],cfg=pars[i],est=r.kind!=='sin estimación';
  const record={
   codigo:x.code,nombre:x.name,ciuo:x.c,perfil:p.name,escenario:cfg.name,amenaza_2027_100:pt(r.risk),
   grado:r.level,referencia_actual_100:pt(r.risk0),cambio_puntos:pt(r.change),
   capacidad_100:pt(r.cap),cobertura_tareas_pct:pt(r.cover),autonomia_100:pt(r.autonomy),
   tareas_expuestas:r.hit,tareas_totales:p.tasks?.length,gradiente_OIT:p.grad,
   nivel:D.esco[x.code]?'ESCO':'CIUO',tipo_ciuo:r.kind,evidencia:r.evidence,
   heredada:!est?'sin estimación':(special?'solo tareas CIUO':D.esco[x.code]||p.refs?'sí':'no'),origen:p.refs?.join(' ')??x.c,
   onet:special?.onet,titulo_onet:special?.title,referencia_ciuo_100:pt(state.by[x.c].risk),cruce:p.lab?.grade,soc:p.lab?.soc.join(' '),
   nota:x.code==='2514.4'?'Control numérico. Tareas generales de aplicaciones':x.c==='2514'?'Aproximación informática manual':p.lab?.soc.length>1?'Combina varias ocupaciones SOC':'',
   peso_media_OIT_pct:pt(r.iw),peso_Microsoft_pct:pt(r.mw),peso_cobertura_OIT_pct:r.kind==='directa'?35:'',peso_autonomia_pct:pt(r.aw),
   media_OIT_escenario_100:pt(r.advancedILO),microsoft_escenario_100:pt(r.advancedMS),
   microsoft_original:p.lab?.ms,anthropic_exposicion_contraste:p.lab?.claudeDec,anthropic_exposicion_marzo_2026:p.lab?.claude,
   autonomia_chat_oct:r.obs?.[2][0],autonomia_api_oct:r.obs?.[2][1],
   umbral_tarea_100:ops.cut,avance_relativo_pct:cfg.advance,laboratorios:ops.labs,cruces_cercanos:ops.close,
   minimo_sensibilidad_100:pt(r.lo),maximo_sensibilidad_100:pt(r.hi),grado_estable:r.stable,version:'4.1'
  };
  if(!out.length)out.push(Object.keys(record));
  out.push(Object.values(record));
 });
 const csv=out.map(row=>row.map(x=>'"'+(typeof x==='number'?String(+x.toFixed(10)).replace('.',','):String(x??'')).replaceAll('"','""')+'"').join(';')).join('\r\n');
 return '\ufeff'+csv;
}
if(typeof module!=='undefined')module.exports=makeCSV;
